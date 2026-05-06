import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import {
  authenticateRequest,
  isLocalDevelopment,
  RouteError,
  scanQrCode,
} from '../lib/betaAccess';

const router = Router();
const prisma = new PrismaClient();

// ============================================
// DYNAMIC PRICING ENGINE
// ============================================
function calculateLineSkipPrice(waitTimeMinutes: number): number {
  if (waitTimeMinutes < 10) return 5;
  if (waitTimeMinutes < 20) return 10;
  if (waitTimeMinutes < 40) return 20;
  return 30;
}

async function getLineStats(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { venue: true },
  });

  if (!event) return null;

  // Count recent check-ins (last 30 minutes)
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);

  const recentCheckIns = await prisma.checkIn.count({
    where: { venue: { events: { some: { id: eventId } } }, scannedAt: { gte: thirtyMinAgo } },
  });

  const checkInsLast10 = await prisma.checkIn.count({
    where: { venue: { events: { some: { id: eventId } } }, scannedAt: { gte: tenMinAgo } },
  });

  const totalTicketsSold = await prisma.ticket.count({
    where: { tier: { eventId } },
  });

  const totalCheckIns = await prisma.checkIn.count({
    where: { venue: { events: { some: { id: eventId } } } },
  });

  const activeLineSkips = await prisma.lineSkipPass.count({
    where: { eventId, status: 'ACTIVE' },
  });

  const usedLineSkips = await prisma.lineSkipPass.count({
    where: { eventId, status: 'USED' },
  });

  // Calculate check-ins per minute
  const checkInsPerMinute = recentCheckIns > 0 ? recentCheckIns / 30 : 1;

  // Estimate line length: people with tickets who haven't checked in yet
  const lineLength = Math.max(0, totalTicketsSold - totalCheckIns);

  // Wait time estimate
  const waitTime = checkInsPerMinute > 0 ? Math.round(lineLength / checkInsPerMinute) : lineLength;

  // Dynamic pricing
  const lineSkipPrice = event.venue.dynamicPricingEnabled
    ? calculateLineSkipPrice(waitTime)
    : 10; // default $10 if dynamic pricing is off

  return {
    eventId,
    eventName: event.name,
    venueName: event.venue.name,
    waitTime,
    lineLength,
    lineSkipPrice,
    checkInsPerMinute: Math.round(checkInsPerMinute * 10) / 10,
    checkInsLast10Minutes: checkInsLast10,
    totalCheckIns,
    totalTicketsSold,
    activeLineSkips,
    usedLineSkips,
    capacity: event.capacity,
    venue: {
      maxLineSkipPerHour: event.venue.maxLineSkipPerHour,
      maxFastLanePercent: event.venue.maxFastLanePercent,
      dynamicPricingEnabled: event.venue.dynamicPricingEnabled,
    },
  };
}

// ============================================
// LINE STATUS (public — no auth needed)
// ============================================
router.get('/status/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const stats = await getLineStats(eventId as string);
    if (!stats) return res.status(404).json({ error: 'Event not found' });
    res.json(stats);
  } catch (error) {
    console.error('Line status error:', error);
    res.status(500).json({ error: 'Failed to get line status' });
  }
});

// ============================================
// PURCHASE LINE SKIP PASS
// ============================================
router.post('/purchase', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.body;
    const auth = await authenticateRequest(prisma, req, {
      allowLocalUserFallback: isLocalDevelopment,
      fallbackUserId: req.body.userId,
    });

    if (!eventId) {
      return res.status(400).json({ error: 'eventId is required' });
    }

    // Verify event exists
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { venue: true },
    });

    if (!event) return res.status(404).json({ error: 'Event not found' });

    // Check if event is today or in the future
    const eventDate = new Date(event.date);
    const now = new Date();
    if (eventDate < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
      return res.status(400).json({ error: 'Event has already passed' });
    }

    // Check max line skip capacity per hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentPasses = await prisma.lineSkipPass.count({
      where: { eventId, createdAt: { gte: oneHourAgo } },
    });

    if (recentPasses >= event.venue.maxLineSkipPerHour) {
      return res.status(429).json({ error: 'Fast lane capacity reached. Try again later.' });
    }

    // Check fast lane percentage cap
    const totalTicketsSold = await prisma.ticket.count({
      where: { tier: { eventId } },
    });
    const totalLineSkips = await prisma.lineSkipPass.count({
      where: { eventId },
    });

    if (totalTicketsSold > 0 && totalLineSkips / totalTicketsSold >= event.venue.maxFastLanePercent) {
      return res.status(429).json({ error: 'Fast lane percentage cap reached.' });
    }

    // Calculate price
    const stats = await getLineStats(eventId);
    const price = stats?.lineSkipPrice || 10;

    // Generate unique QR code
    const qrCode = `LINESKIP-${crypto.randomBytes(16).toString('hex').toUpperCase()}`;

    // Create line skip pass
    const pass = await prisma.lineSkipPass.create({
      data: {
        userId: auth.userId,
        eventId,
        venueId: event.venueId,
        price,
        qrCode,
        status: 'ACTIVE',
      },
    });

    res.status(201).json({
      passId: pass.id,
      qrCode: pass.qrCode,
      price: pass.price,
      status: pass.status,
      eventName: event.name,
      venueName: event.venue.name,
      eventDate: event.date,
      message: `Skip-the-line pass purchased for $${price}! Show your QR code at the fast lane.`,
    });
  } catch (error) {
    console.error('Line skip purchase error:', error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Failed to purchase line skip pass' });
  }
});

// ============================================
// GET USER'S PASSES
// ============================================
router.get('/my-passes/:userId', async (req: Request, res: Response) => {
  try {
    const requestedUserId = Array.isArray(req.params.userId)
      ? req.params.userId[0]
      : req.params.userId;
    const auth = await authenticateRequest(prisma, req, {
      allowLocalUserFallback: isLocalDevelopment,
      fallbackUserId: requestedUserId,
    });
    const scopedUserId =
      auth.role === 'ADMIN' && requestedUserId && requestedUserId !== auth.userId
        ? requestedUserId
        : auth.userId;

    const passes = await prisma.lineSkipPass.findMany({
      where: { userId: scopedUserId as string },
      include: {
        event: { include: { venue: true } },
        venue: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(passes);
  } catch (error) {
    console.error('My passes error:', error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Failed to get user passes' });
  }
});

// ============================================
// CHECK-IN — DOOR SCANNER VALIDATION
// ============================================
router.post('/checkin', async (req: Request, res: Response) => {
  try {
    const scanner =
      isLocalDevelopment && !req.headers.authorization
        ? null
        : await authenticateRequest(prisma, req, {
            requiredRoles: ['ADMIN', 'VENUE_OWNER'],
          });

    const result = await prisma.$transaction(async (tx) => {
      return scanQrCode(tx, {
        qrCode: req.body.qrCode || '',
        venueId: typeof req.body.venueId === 'string' ? req.body.venueId : undefined,
        scanner,
      });
    });

    const passType = (result as any).passType;
    const legacyResult = {
      ...result,
      passType:
        passType === 'FAST_LANE'
          ? 'line-skip'
          : passType === 'STANDARD'
            ? 'ticket'
            : passType,
    };

    const statusCode = result.success
      ? 200
      : result.status === 'INVALID'
        ? 404
        : 400;

    res.status(statusCode).json(legacyResult);
  } catch (error) {
    console.error('Line skip checkin error:', error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Failed to process check-in' });
  }
});

export default router;
