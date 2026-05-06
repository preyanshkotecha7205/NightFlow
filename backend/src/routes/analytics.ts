import { Router } from 'express';
import { Role } from '@prisma/client';
import { type AuthedRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();

const getAccessibleVenue = async (req: AuthedRequest, venueId?: string) => {
  if (venueId) {
    return prisma.venue.findFirst({
      where: {
        id: venueId,
        ...(req.auth?.role === Role.ADMIN ? {} : { ownerId: req.auth?.userId }),
      },
    });
  }

  return prisma.venue.findFirst({
    where: req.auth?.role === Role.ADMIN ? {} : { ownerId: req.auth?.userId },
    orderBy: { createdAt: 'asc' },
  });
};

const buildVenueAnalytics = async (venueId: string) => {
  const currentEvent = await prisma.event.findFirst({
    where: { venueId, date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    orderBy: { date: 'asc' },
  });

  const eventsCount = await prisma.event.count({ where: { venueId } });

  const orders = await prisma.order.findMany({
    where: { event: { venueId }, paymentStatus: 'COMPLETED' },
    include: { tickets: true, promoterSale: true },
  });

  const checkIns = await prisma.checkIn.count({ where: { venueId } });
  const skipPasses = await prisma.lineSkipPass.findMany({
    where: { event: { venueId }, status: { in: ['ACTIVE', 'USED'] } },
  });

  const totalOrderRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const fastLaneRevenue = skipPasses.reduce((sum, pass) => sum + pass.price, 0);
  const grossRevenue = totalOrderRevenue + fastLaneRevenue;
  const ticketsSold = orders.reduce((sum, order) => sum + order.tickets.length, 0);
  const fastLaneSold = skipPasses.length;
  const avgWaitTime = currentEvent ? currentEvent.waitTimeMinutes : 30;
  const promoterSalesAmount = orders.reduce((sum, order) => sum + (order.promoterSale?.commissionAmount || 0), 0);
  const platformFee = grossRevenue * 0.15;
  const venueNetRevenue = grossRevenue - platformFee - promoterSalesAmount;

  return {
    currentEvent,
    metrics: {
      eventsCount,
      ticketsSold: ticketsSold + fastLaneSold,
      fastLaneSold,
      checkIns,
      avgWaitTime,
      conversionRate:
        ticketsSold + fastLaneSold > 0
          ? `${((checkIns / (ticketsSold + fastLaneSold)) * 100).toFixed(1)}%`
          : '0%',
    },
    finances: {
      grossRevenue,
      fastLaneRevenue,
      platformFee,
      promoterPayouts: promoterSalesAmount,
      netRevenue: venueNetRevenue,
    },
  };
};

// Get aggregated analytics for the authenticated user's venue (MVP workaround)
router.get('/my-venue', async (req: AuthedRequest, res) => {
  try {
    const requestedVenueId = typeof req.query.venueId === 'string' ? req.query.venueId : undefined;
    const venue = await getAccessibleVenue(req, requestedVenueId);

    if (!venue) {
        return res.status(404).json({ error: 'No venue found for this operator' });
    }
    const analytics = await buildVenueAnalytics(venue.id);

    res.json({
       venue: {
           id: venue.id,
           name: venue.name,
           currentEventName: analytics.currentEvent ? analytics.currentEvent.name : 'No Active Events',
           eventDate: analytics.currentEvent ? analytics.currentEvent.date : null
       },
       metrics: analytics.metrics,
       finances: analytics.finances,
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get aggregated analytics for a venue
router.get('/venue/:venueId', async (req: AuthedRequest, res) => {
  try {
    const venueId = Array.isArray(req.params.venueId) ? req.params.venueId[0] : req.params.venueId;
    const venue = await getAccessibleVenue(req, venueId);

    if (!venue) {
      return res.status(404).json({ error: 'Venue not found for this operator' });
    }

    const analytics = await buildVenueAnalytics(venue.id);

    res.json({
      venue: {
        id: venue.id,
        name: venue.name,
      },
      metrics: analytics.metrics,
      finances: analytics.finances,
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
