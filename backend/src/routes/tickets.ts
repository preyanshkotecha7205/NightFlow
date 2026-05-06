import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import {
  authenticateRequest,
  isLocalDevelopment,
  RouteError,
  scanQrCode,
  serializePass,
  serializeTicket,
} from '../lib/betaAccess';

const router = Router();
const prisma = new PrismaClient();

// GET /tickets/:id - Unified fetch for tickets and skip-line passes
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const auth = await authenticateRequest(prisma, req, {
      allowLocalUserFallback: isLocalDevelopment,
    });

    // 1. Try to find a standard Ticket
    const ticket = await prisma.ticket.findFirst({
      where: { OR: [{ id }, { qrCode: id }] },
      include: { 
        tier: { include: { event: { include: { venue: true } } } }, 
        user: true 
      }
    });

    if (ticket) {
      if (auth.role === 'CUSTOMER' && ticket.userId !== auth.userId) {
        return res.status(403).json({ error: 'You can only view your own tickets' });
      }
      return res.json(serializeTicket(ticket));
    }

    // 2. Try to find a LineSkipPass directly
    const pass = await prisma.lineSkipPass.findFirst({
      where: { OR: [{ id }, { qrCode: id }, { stripePaymentIntentId: id }] },
      include: { event: { include: { venue: true } }, user: true }
    });

    if (pass) {
      if (auth.role === 'CUSTOMER' && pass.userId !== auth.userId) {
        return res.status(403).json({ error: 'You can only view your own passes' });
      }
      return res.json(serializePass(pass));
    }

    // 3. Fallback: Search by Stripe Session ID via Order
    if (id.startsWith('cs_') || id.includes('_test_')) {
      const order = await prisma.order.findFirst({
        where: { stripeSessionId: id },
        include: { event: { include: { venue: true } }, user: true },
      });

      if (order) {
        if (auth.role === 'CUSTOMER' && order.userId !== auth.userId) {
          return res.status(403).json({ error: 'You can only view your own passes' });
        }
        const orderPass = await prisma.lineSkipPass.findFirst({
          where: { userId: order.userId, eventId: order.eventId },
          orderBy: { createdAt: 'desc' },
          include: { event: { include: { venue: true } }, user: true },
        });

        if (orderPass) {
          return res.json(serializePass(orderPass));
        }

        return res.status(202).json({
          pending: true,
          type: 'FAST_LANE',
          passType: 'FAST_LANE',
          orderId: order.id,
          status: order.paymentStatus === 'FAILED' ? 'FAILED' : 'PENDING_FULFILLMENT',
          eventName: order.event.name,
          venueName: order.event.venue.name,
          message:
            order.paymentStatus === 'FAILED'
              ? 'Payment could not be fulfilled'
              : 'Payment succeeded but pass is still being fulfilled',
        });
      }
    }

    res.status(404).json({ error: 'Ticket or Pass not found' });
  } catch (error) {
    console.error(error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's tickets
router.get('/my-tickets/:userId', async (req, res) => {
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

    const tickets = await prisma.ticket.findMany({
      where: { userId: scopedUserId },
      include: {
        tier: {
          include: { event: { include: { venue: true } } }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(tickets);
  } catch (error) {
    console.error(error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Venue scans ticket QR code
router.post('/scan', async (req, res) => {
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
        venueId: req.body.venueId,
        scanner,
      });
    });

    const statusCode = result.success
      ? 200
      : result.status === 'INVALID'
        ? 404
        : 400;

    res.status(statusCode).json(result);
  } catch (error) {
    console.error(error);
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
