import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const router = Router();
const prisma = new PrismaClient();

// Purchase a ticket / skip-line pass
router.post('/purchase', async (req, res) => {
  try {
    const { tierId, userId } = req.body;

    // Inside a real app, integrate Stripe here.
    const tier = await prisma.ticketTier.findUnique({ where: { id: tierId } });
    if (!tier || tier.quantity <= 0) {
      return res.status(400).json({ error: 'Ticket tier unavailable' });
    }

    const ticket = await prisma.$transaction(async (tx) => {
      // Decrement inventory
      await tx.ticketTier.update({
        where: { id: tierId },
        data: { quantity: tier.quantity - 1 },
      });

      // Create ticket
      const newTicket = await tx.ticket.create({
        data: {
          tierId,
          userId,
          qrCode: `QR-${randomUUID()}`,
          status: 'VALID',
        },
      });

      return newTicket;
    });

    res.status(201).json(ticket);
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
    
    let ticket = await prisma.ticket.findUnique({ 
      where: { qrCode },
      include: {
        user: true,
        tier: { include: { event: true } }
      }
    });
    
    if (!ticket) {
      if (qrCode === 'QR-12345') {
          // MVP Hack: Mock scan triggered, create the ticket!
          const tier = await prisma.ticketTier.findFirst({ include: { event: true }});
          const user = await prisma.user.findFirst();
          if (tier && user) {
              ticket = await prisma.ticket.create({
                  data: { qrCode: 'QR-12345', status: 'VALID', tierId: tier.id, userId: user.id },
                  include: { user: true, tier: { include: { event: true } } }
              });
          } else {
              return res.status(404).json({ error: 'Ticket not found and missing seed data' });
          }
      } else {
         return res.status(404).json({ error: 'Ticket not found' });
      }
    }
    
    if (ticket.status !== 'VALID') {
      return res.status(400).json({ error: `Ticket already ${ticket.status}` });
    }

    const processedTicket = await prisma.$transaction(async (tx) => {
      const updatedTicket = await tx.ticket.update({
        where: { id: ticket!.id },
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

      return updatedTicket;
    });

    res.json({ success: true, ticket: processedTicket });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
