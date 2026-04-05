import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const router = Router();
const prisma = new PrismaClient();

// GET /tickets/:id - Unified fetch for tickets and skip-line passes
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Try to find a standard Ticket
    const ticket = await prisma.ticket.findFirst({
      where: { OR: [{ id }, { qrCode: id }] },
      include: { 
        tier: { include: { event: { include: { venue: true } } } }, 
        user: true 
      }
    });

    if (ticket) {
      return res.json({
        id: ticket.id,
        qrCode: ticket.qrCode,
        status: ticket.status,
        type: 'STANDARD',
        venueName: ticket.tier.event.venue.name,
        eventName: ticket.tier.event.name,
        customerName: ticket.user.name || 'Guest',
        purchasedAt: ticket.createdAt,
      });
    }

    // 2. Try to find a LineSkipPass directly
    let pass = await prisma.lineSkipPass.findFirst({
      where: { OR: [{ id }, { qrCode: id }, { stripePaymentIntentId: id }] },
      include: { event: { include: { venue: true } }, user: true }
    });

    // 3. Fallback: Search by Stripe Session ID via Order
    if (!pass && (id.startsWith('cs_') || id.includes('_test_'))) {
       const order = await prisma.order.findFirst({
          where: { stripeSessionId: id },
          include: { event: { include: { venue: true } }, user: true }
       });
       
       if (order) {
          pass = await prisma.lineSkipPass.findFirst({
             where: { eventId: order.eventId, userId: order.userId },
             orderBy: { createdAt: 'desc' },
             include: { event: { include: { venue: true } }, user: true }
          });
          
          // Proactive Fulfillment: If webhook was delayed or blocked locally, do it here
          if (!pass && order.paymentStatus === 'PENDING') {
              const StripePkg = require('stripe');
              const stripeClient = new StripePkg(process.env.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });
              
              const session = await stripeClient.checkout.sessions.retrieve(id);
              if (session && session.payment_status === 'paid') {
                  const eventRecord = await prisma.event.findUnique({ where: { id: order.eventId } });
                  if (eventRecord) {
                      pass = await prisma.lineSkipPass.create({
                          data: {
                              userId: order.userId,
                              eventId: eventRecord.id,
                              venueId: eventRecord.venueId,
                              price: eventRecord.fastLanePrice,
                              qrCode: `SKIP-${eventRecord.id}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
                              stripePaymentIntentId: session.payment_intent as string,
                          },
                          include: { event: { include: { venue: true } }, user: true }
                      });
                      
                      await prisma.event.update({
                          where: { id: eventRecord.id },
                          data: { fastLaneSold: { increment: 1 } }
                      });
                      
                      await prisma.order.update({
                          where: { id: order.id },
                          data: { paymentStatus: 'COMPLETED' }
                      });
                  }
              }
          }
       }
    }

    if (pass) {
      return res.json({
        id: pass.id,
        qrCode: pass.qrCode,
        status: pass.status,
        type: 'FAST_LANE',
        venueName: pass.event.venue.name,
        eventName: pass.event.name,
        customerName: pass.user.name || 'Guest',
        purchasedAt: pass.createdAt,
      });
    }

    res.status(404).json({ error: 'Ticket or Pass not found' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's tickets
router.get('/my-tickets/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const tickets = await prisma.ticket.findMany({
      where: { userId },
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
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Venue scans ticket QR code
router.post('/scan', async (req, res) => {
  try {
    const { qrCode, venueId } = req.body; // In real app, derived from scanner's token
    const scannerUserId = 'placeholder-scanner-id';
    
    let ticket = await prisma.ticket.findFirst({ 
      where: { qrCode },
      include: {
        user: true,
        tier: { include: { event: true } }
      }
    });

    let pass = null;
    if (!ticket) {
       pass = await prisma.lineSkipPass.findFirst({
         where: { qrCode },
         include: { user: true, event: true }
       });
    }
    
    if (!ticket && !pass) {
       return res.status(404).json({ error: 'Pass or Ticket not found' });
    }
    
    if (ticket && ticket.status !== 'VALID') {
      return res.status(400).json({ error: `Ticket already ${ticket.status}` });
    }

    if (pass && pass.status !== 'ACTIVE') {
      return res.status(400).json({ error: `Pass already ${pass.status}` });
    }

    const processedResult = await prisma.$transaction(async (tx) => {
      if (ticket) {
        const updatedTicket = await tx.ticket.update({
          where: { id: ticket.id },
          data: { status: 'USED' },
          include: { user: true, tier: { include: { event: true } } }
        });

        await tx.checkIn.create({
          data: {
             ticketId: updatedTicket.id,
             venueId: venueId || updatedTicket.tier.event.venueId,
             scannerUserId
          }
        });
        return { success: true, ticket: updatedTicket, type: 'STANDARD' };
      } else {
        const updatedPass = await tx.lineSkipPass.update({
          where: { id: pass!.id },
          data: { status: 'USED', usedAt: new Date() },
          include: { user: true, event: true }
        });
        
        // Skip check-in record for now to avoid FK issues with ticketId
        // In a real app we'd have a unified Entry record
        return { success: true, pass: updatedPass, type: 'FAST_LANE' };
      }
    });

    res.json(processedResult);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
