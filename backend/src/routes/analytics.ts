import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Get aggregated analytics for a venue
router.get('/venue/:venueId', async (req, res) => {
  try {
    const { venueId } = req.params;

    // 1. Total Events
    const eventsCount = await prisma.event.count({ where: { venueId }});

    // 2. All completed Orders for this venue
    const orders = await prisma.order.findMany({
       where: { event: { venueId }, paymentStatus: 'COMPLETED' },
       include: { tickets: true, promoterSale: true }
    });

    // 3. All CheckIns
    const checkIns = await prisma.checkIn.count({ where: { venueId }});

    // Calculations
    const grossRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const ticketsSold = orders.reduce((sum, order) => sum + order.tickets.length, 0);
    const promoterSalesAmount = orders.reduce((sum, order) => sum + (order.promoterSale?.commissionAmount || 0), 0);

    // Platform Fee Simulation (15%)
    const platformFee = grossRevenue * 0.15;
    const venueNetRevenue = grossRevenue - platformFee - promoterSalesAmount;

    res.json({
       metrics: {
          eventsCount,
          ticketsSold,
          checkIns,
          conversionRate: ticketsSold > 0 ? ((checkIns / ticketsSold) * 100).toFixed(1) + '%' : '0%',
       },
       finances: {
          grossRevenue,
          platformFee,
          promoterPayouts: promoterSalesAmount,
          netRevenue: venueNetRevenue
       }
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
