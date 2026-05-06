import type { Request } from 'express';
import { Prisma, PrismaClient, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import Stripe from 'stripe';
import { randomUUID } from 'crypto';
import {
  getAppBaseUrl as getConfiguredAppBaseUrl,
  getDashboardBaseUrl as getConfiguredDashboardBaseUrl,
} from './env';

const DEFAULT_JWT_SECRET = 'super-secret-nightflow-key';
const DEFAULT_STRIPE_SECRET = 'sk_test_placeholder';

const runtimeEnvironment = (process.env.NODE_ENV || 'development').toLowerCase();

export const isLocalDevelopment =
  runtimeEnvironment === 'development' || runtimeEnvironment === 'test';
export const stripeSecretKey = process.env.STRIPE_SECRET_KEY || DEFAULT_STRIPE_SECRET;
export const isMockStripe = stripeSecretKey === DEFAULT_STRIPE_SECRET;
export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2026-02-25.clover' as any,
});

const placeholderUserIds = new Set([
  'placeholder-user-id',
  'customer-placeholder-id',
  'dev-user-123',
  'demo-user-id',
  'anonymous',
]);

export class RouteError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type AuthenticatedContext = {
  userId: string;
  role: Role;
  source: 'jwt' | 'local-dev';
};

type PrismaLike = PrismaClient | Prisma.TransactionClient;

type AuthOptions = {
  allowLocalUserFallback?: boolean;
  fallbackUserId?: string | null;
  requiredRoles?: Role[];
};

type FastLaneFulfillmentInput = {
  orderId: string;
  paymentIntentId?: string | null;
  stripeSessionId?: string | null;
  userIdOverride?: string | null;
};

type TicketFulfillmentInput = {
  orderId: string;
  tierId: string;
  quantity: number;
  userIdOverride?: string | null;
};

type ScanInput = {
  qrCode: string;
  scanner?: AuthenticatedContext | null;
  venueId?: string | null;
};

function getJwtSecret() {
  return process.env.JWT_SECRET || DEFAULT_JWT_SECRET;
}

function getBearerToken(req: Request) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

async function resolveLocalFallbackUser(
  prisma: PrismaLike,
  fallbackUserId?: string | null
) {
  if (fallbackUserId && !placeholderUserIds.has(fallbackUserId)) {
    const exactUser = await prisma.user.findUnique({ where: { id: fallbackUserId } });
    if (exactUser) return exactUser;
  }

  const demoUser = await prisma.user.findUnique({
    where: { email: 'demo-user@nightflow.app' },
  });
  if (demoUser) return demoUser;

  return prisma.user.findFirst({
    where: { role: 'CUSTOMER' },
    orderBy: { createdAt: 'asc' },
  });
}

export async function authenticateRequest(
  prisma: PrismaLike,
  req: Request,
  options: AuthOptions = {}
): Promise<AuthenticatedContext> {
  const token = getBearerToken(req);

  if (token) {
    try {
      const payload = jwt.verify(token, getJwtSecret()) as {
        userId?: string;
        role?: Role;
      };

      if (!payload.userId) {
        throw new RouteError(401, 'INVALID_TOKEN', 'Authentication token is invalid');
      }

      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (!user) {
        throw new RouteError(401, 'USER_NOT_FOUND', 'Authenticated user was not found');
      }

      if (options.requiredRoles?.length && !options.requiredRoles.includes(user.role)) {
        throw new RouteError(403, 'FORBIDDEN', 'You do not have access to this resource');
      }

      return {
        userId: user.id,
        role: user.role,
        source: 'jwt',
      };
    } catch (error) {
      if (error instanceof RouteError) throw error;
      throw new RouteError(401, 'INVALID_TOKEN', 'Authentication token is invalid');
    }
  }

  if (isLocalDevelopment && options.allowLocalUserFallback) {
    const fallbackUser = await resolveLocalFallbackUser(prisma, options.fallbackUserId);
    if (!fallbackUser) {
      throw new RouteError(401, 'NO_LOCAL_USER', 'No local user is available for this request');
    }

    if (options.requiredRoles?.length && !options.requiredRoles.includes(fallbackUser.role)) {
      throw new RouteError(403, 'FORBIDDEN', 'You do not have access to this resource');
    }

    return {
      userId: fallbackUser.id,
      role: fallbackUser.role,
      source: 'local-dev',
    };
  }

  throw new RouteError(401, 'AUTH_REQUIRED', 'Authentication is required');
}

export function requireStripeForBeta() {
  if (!isLocalDevelopment && isMockStripe) {
    throw new RouteError(
      500,
      'STRIPE_NOT_CONFIGURED',
      'Stripe is not configured for this environment'
    );
  }
}

export function getPublicAppBaseUrl() {
  return getConfiguredAppBaseUrl();
}

export function getDashboardBaseUrl() {
  return getConfiguredDashboardBaseUrl();
}

export function generateFastLaneQrCode(eventId: string) {
  return `SKIP-${eventId}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export function generateTicketQrCode(eventId: string) {
  return `QR-${eventId}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function fulfillFastLaneOrder(
  prisma: PrismaLike,
  input: FastLaneFulfillmentInput
) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: {
      event: { include: { venue: true } },
      user: true,
    },
  });

  if (!order) {
    throw new RouteError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  const effectiveUserId = input.userIdOverride || order.userId;

  if (input.paymentIntentId) {
    const existingPass = await prisma.lineSkipPass.findUnique({
      where: { stripePaymentIntentId: input.paymentIntentId },
      include: {
        event: { include: { venue: true } },
        venue: true,
        user: true,
      },
    });

    if (existingPass) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'COMPLETED',
          userId: effectiveUserId,
          ...(input.stripeSessionId ? { stripeSessionId: input.stripeSessionId } : {}),
        },
      });

      return { pass: existingPass, created: false, orderId: order.id };
    }
  }

  if (order.event.fastLaneSold >= order.event.fastLaneCapacity) {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'FAILED' },
    });
    throw new RouteError(409, 'FAST_LANE_SOLD_OUT', 'Fast Lane is sold out');
  }

  const capacityUpdate = await prisma.event.updateMany({
    where: {
      id: order.event.id,
      fastLaneSold: order.event.fastLaneSold,
    },
    data: {
      fastLaneSold: { increment: 1 },
    },
  });

  if (capacityUpdate.count !== 1) {
    throw new RouteError(
      409,
      'FAST_LANE_CAPACITY_CHANGED',
      'Fast Lane capacity changed while confirming payment'
    );
  }

  const createdPass = await prisma.lineSkipPass.create({
    data: {
      userId: effectiveUserId,
      eventId: order.eventId,
      venueId: order.event.venueId,
      price: order.event.fastLanePrice,
      qrCode: generateFastLaneQrCode(order.eventId),
      ...(input.paymentIntentId ? { stripePaymentIntentId: input.paymentIntentId } : {}),
    },
    include: {
      event: { include: { venue: true } },
      venue: true,
      user: true,
    },
  });

  await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: 'COMPLETED',
      userId: effectiveUserId,
      ...(input.stripeSessionId ? { stripeSessionId: input.stripeSessionId } : {}),
    },
  });

  return { pass: createdPass, created: true, orderId: order.id };
}

export async function fulfillTicketOrder(
  prisma: PrismaLike,
  input: TicketFulfillmentInput
) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: {
      event: true,
      tickets: true,
    },
  });

  if (!order) {
    throw new RouteError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  const quantity = Math.max(1, input.quantity);
  const effectiveUserId = input.userIdOverride || order.userId;
  const existingTickets = order.tickets.length;
  const missingTickets = Math.max(0, quantity - existingTickets);

  if (missingTickets > 0) {
    const tier = await prisma.ticketTier.findUnique({
      where: { id: input.tierId },
    });

    if (!tier) {
      throw new RouteError(404, 'TIER_NOT_FOUND', 'Ticket tier not found');
    }

    if (tier.quantity < missingTickets) {
      throw new RouteError(409, 'INSUFFICIENT_TICKETS', 'Not enough tickets remaining');
    }

    const inventoryUpdate = await prisma.ticketTier.updateMany({
      where: {
        id: tier.id,
        quantity: tier.quantity,
      },
      data: {
        quantity: { decrement: missingTickets },
      },
    });

    if (inventoryUpdate.count !== 1) {
      throw new RouteError(
        409,
        'TICKET_INVENTORY_CHANGED',
        'Ticket inventory changed while confirming payment'
      );
    }

    await prisma.ticket.createMany({
      data: Array.from({ length: missingTickets }).map(() => ({
        tierId: tier.id,
        userId: effectiveUserId,
        orderId: order.id,
        qrCode: generateTicketQrCode(order.eventId),
      })),
    });
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: 'COMPLETED',
      userId: effectiveUserId,
    },
  });

  return prisma.ticket.findMany({
    where: { orderId: order.id },
    include: {
      tier: { include: { event: { include: { venue: true } } } },
      user: true,
    },
    orderBy: { createdAt: 'asc' },
  });
}

export function serializePass(pass: {
  id: string;
  qrCode: string;
  status: string;
  createdAt: Date;
  usedAt: Date | null;
  price: number;
  eventId: string;
  venueId: string;
  event: { name: string; date: Date; venue: { name: string } };
  user: { name: string | null; email: string };
}) {
  return {
    id: pass.id,
    qrCode: pass.qrCode,
    status: pass.status,
    type: 'FAST_LANE',
    passType: 'FAST_LANE',
    eventId: pass.eventId,
    venueId: pass.venueId,
    venueName: pass.event.venue.name,
    eventName: pass.event.name,
    eventDate: pass.event.date,
    customerName: pass.user.name || pass.user.email,
    customerEmail: pass.user.email,
    price: pass.price,
    purchasedAt: pass.createdAt,
    usedAt: pass.usedAt,
  };
}

export function serializeTicket(ticket: {
  id: string;
  qrCode: string;
  status: string;
  createdAt: Date;
  tier: { name: string; event: { id: string; name: string; date: Date; venue: { id: string; name: string } } };
  user: { name: string | null; email: string };
}) {
  return {
    id: ticket.id,
    qrCode: ticket.qrCode,
    status: ticket.status,
    type: 'STANDARD',
    passType: 'STANDARD',
    ticketType: ticket.tier.name,
    eventId: ticket.tier.event.id,
    venueId: ticket.tier.event.venue.id,
    venueName: ticket.tier.event.venue.name,
    eventName: ticket.tier.event.name,
    eventDate: ticket.tier.event.date,
    customerName: ticket.user.name || ticket.user.email,
    customerEmail: ticket.user.email,
    purchasedAt: ticket.createdAt,
  };
}

function legacyScanColor(status: string, success: boolean) {
  if (success) return 'green';
  if (status === 'USED') return 'yellow';
  return 'red';
}

function buildScanFailure(status: string, message: string, extra: Record<string, unknown> = {}) {
  return {
    success: false,
    valid: false,
    status,
    color: legacyScanColor(status, false),
    message,
    ...extra,
  };
}

async function scannerCanAccessVenue(
  prisma: PrismaLike,
  scanner: AuthenticatedContext,
  venueId: string
) {
  if (scanner.role === 'ADMIN' || scanner.source === 'local-dev') {
    return true;
  }

  const ownedVenue = await prisma.venue.findFirst({
    where: { id: venueId, ownerId: scanner.userId },
    select: { id: true },
  });

  return Boolean(ownedVenue);
}

export async function scanQrCode(prisma: PrismaLike, input: ScanInput) {
  const qrCode = input.qrCode.trim();
  const requestedVenueId = input.venueId?.trim();

  if (!qrCode) {
    throw new RouteError(400, 'QR_REQUIRED', 'qrCode is required');
  }

  const ticket = await prisma.ticket.findFirst({
    where: { qrCode },
    include: {
      user: true,
      tier: { include: { event: { include: { venue: true } } } },
    },
  });

  if (ticket) {
    const ticketVenueId = ticket.tier.event.venueId;

    if (requestedVenueId && requestedVenueId !== ticketVenueId) {
      return buildScanFailure('WRONG_VENUE', 'Ticket is not valid for this venue', {
        type: 'STANDARD',
        passType: 'STANDARD',
        customerName: ticket.user.name || ticket.user.email,
        eventName: ticket.tier.event.name,
        venueName: ticket.tier.event.venue.name,
      });
    }

    if (
      input.scanner &&
      !(await scannerCanAccessVenue(prisma, input.scanner, ticketVenueId))
    ) {
      return buildScanFailure('WRONG_VENUE', 'Ticket is not valid for this venue', {
        type: 'STANDARD',
        passType: 'STANDARD',
        customerName: ticket.user.name || ticket.user.email,
        eventName: ticket.tier.event.name,
        venueName: ticket.tier.event.venue.name,
      });
    }

    if (ticket.status !== 'VALID') {
      return buildScanFailure('USED', 'Ticket already used', {
        type: 'STANDARD',
        passType: 'STANDARD',
        customerName: ticket.user.name || ticket.user.email,
        eventName: ticket.tier.event.name,
        venueName: ticket.tier.event.venue.name,
        ticketType: ticket.tier.name,
      });
    }

    const scannerUserId = input.scanner?.userId || 'local-scanner';
    const updateResult = await prisma.ticket.updateMany({
      where: { id: ticket.id, status: 'VALID' },
      data: { status: 'USED' },
    });

    if (updateResult.count !== 1) {
      return buildScanFailure('USED', 'Ticket already used', {
        type: 'STANDARD',
        passType: 'STANDARD',
        customerName: ticket.user.name || ticket.user.email,
        eventName: ticket.tier.event.name,
        venueName: ticket.tier.event.venue.name,
        ticketType: ticket.tier.name,
      });
    }

    await prisma.checkIn.create({
      data: {
        ticketId: ticket.id,
        venueId: ticketVenueId,
        scannerUserId,
      },
    });

    const scannedTicket = await prisma.ticket.findUnique({
      where: { id: ticket.id },
      include: {
        user: true,
        tier: { include: { event: { include: { venue: true } } } },
      },
    });

    return {
      success: true,
      valid: true,
      status: 'USED',
      color: legacyScanColor('USED', true),
      type: 'STANDARD',
      passType: 'STANDARD',
      message: 'Valid ticket — entry approved',
      ticket: scannedTicket,
      customerName: scannedTicket?.user.name || scannedTicket?.user.email,
      eventName: scannedTicket?.tier.event.name,
      venueName: scannedTicket?.tier.event.venue.name,
      ticketType: scannedTicket?.tier.name,
    };
  }

  const pass = await prisma.lineSkipPass.findFirst({
    where: { qrCode },
    include: {
      user: true,
      event: { include: { venue: true } },
      venue: true,
    },
  });

  if (!pass) {
    return buildScanFailure('INVALID', 'Pass or Ticket not found');
  }

  if (requestedVenueId && requestedVenueId !== pass.venueId) {
    return buildScanFailure('WRONG_VENUE', 'Pass is not valid for this venue', {
      type: 'FAST_LANE',
      passType: 'FAST_LANE',
      customerName: pass.user.name || pass.user.email,
      eventName: pass.event.name,
      venueName: pass.event.venue.name,
      price: pass.price,
    });
  }

  if (input.scanner && !(await scannerCanAccessVenue(prisma, input.scanner, pass.venueId))) {
    return buildScanFailure('WRONG_VENUE', 'Pass is not valid for this venue', {
      type: 'FAST_LANE',
      passType: 'FAST_LANE',
      customerName: pass.user.name || pass.user.email,
      eventName: pass.event.name,
      venueName: pass.event.venue.name,
      price: pass.price,
    });
  }

  const eventHasPassed = pass.event.date.getTime() < Date.now();
  if (pass.status === 'EXPIRED' || eventHasPassed) {
    return buildScanFailure('EXPIRED', 'Line skip pass has expired', {
      type: 'FAST_LANE',
      passType: 'FAST_LANE',
      customerName: pass.user.name || pass.user.email,
      eventName: pass.event.name,
      venueName: pass.event.venue.name,
      price: pass.price,
    });
  }

  if (pass.status !== 'ACTIVE') {
    return buildScanFailure(
      'USED',
      `Line skip pass already used${pass.usedAt ? ` at ${pass.usedAt.toLocaleString()}` : ''}`,
      {
        type: 'FAST_LANE',
        passType: 'FAST_LANE',
        customerName: pass.user.name || pass.user.email,
        eventName: pass.event.name,
        venueName: pass.event.venue.name,
        price: pass.price,
      }
    );
  }

  const updateResult = await prisma.lineSkipPass.updateMany({
    where: { id: pass.id, status: 'ACTIVE' },
    data: { status: 'USED', usedAt: new Date() },
  });

  if (updateResult.count !== 1) {
    return buildScanFailure('USED', 'Line skip pass already used', {
      type: 'FAST_LANE',
      passType: 'FAST_LANE',
      customerName: pass.user.name || pass.user.email,
      eventName: pass.event.name,
      venueName: pass.event.venue.name,
      price: pass.price,
    });
  }

  const usedPass = await prisma.lineSkipPass.findUnique({
    where: { id: pass.id },
    include: {
      user: true,
      event: { include: { venue: true } },
      venue: true,
    },
  });

  return {
    success: true,
    valid: true,
    status: 'USED',
    color: legacyScanColor('USED', true),
    type: 'FAST_LANE',
    passType: 'FAST_LANE',
    message: 'FAST LANE — Skip the line!',
    pass: usedPass,
    customerName: usedPass?.user.name || usedPass?.user.email,
    eventName: usedPass?.event.name,
    venueName: usedPass?.event.venue.name,
    price: usedPass?.price,
  };
}
