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

    // 3. All CheckIns & Specific Pass Sales
    const checkIns = await prisma.checkIn.count({ where: { venueId }});
    const skipPasses = await prisma.lineSkipPass.findMany({
       where: { event: { venueId }, status: { in: ['ACTIVE', 'USED'] } }
    });

    // Calculations
    const totalOrderRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const fastLaneRevenue = skipPasses.reduce((sum, pass) => sum + pass.price, 0);
    const grossRevenue = totalOrderRevenue + fastLaneRevenue;
    
    const ticketsSold = orders.reduce((sum, order) => sum + order.tickets.length, 0);
    const fastLaneSold = skipPasses.length;
    
    // Avg Wait Time (from active events)
    const activeEvents = await prisma.event.findMany({
       where: { venueId, date: { gte: new Date(new Date().setHours(0,0,0,0)) } },
       select: { waitTimeMinutes: true }
    });
    const avgWaitTime = activeEvents.length > 0 
       ? Math.round(activeEvents.reduce((sum, e) => sum + e.waitTimeMinutes, 0) / activeEvents.length)
       : 30;

    const promoterSalesAmount = orders.reduce((sum, order) => sum + (order.promoterSale?.commissionAmount || 0), 0);

    // Platform Fee Simulation (15%)
    const platformFee = grossRevenue * 0.15;
    const venueNetRevenue = grossRevenue - platformFee - promoterSalesAmount;

    res.json({
       metrics: {
          eventsCount,
          ticketsSold: ticketsSold + fastLaneSold,
          fastLaneSold,
          checkIns,
          avgWaitTime,
          conversionRate: (ticketsSold + fastLaneSold) > 0 ? ((checkIns / (ticketsSold + fastLaneSold)) * 100).toFixed(1) + '%' : '0%',
       },
       finances: {
          grossRevenue,
          fastLaneRevenue,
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
