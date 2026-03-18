import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /admin/seed?key=nightflow_seed_2026
router.get('/seed', async (req, res) => {
  const { key } = req.query;

  if (key !== 'nightflow_seed_2026') {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    console.log('🌱 Seeding Nightflow Mock Data...');

    // 1. Create a Default Admin/Owner
    const owner = await prisma.user.upsert({
      where: { email: 'owner@thegrandsf.com' },
      update: {},
      create: {
        email: 'owner@thegrandsf.com',
        passwordHash: '$2b$10$iMh.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O', // placeholder
        name: 'SF Nightlife Group',
        role: 'VENUE_OWNER',
      },
    });

    // 2. Nuclear Clean up of existing mock data
    const venueIds = ['seed-venue-sf', 'seed-venue-temple', 'seed-venue-audio', 'seed-venue-halcyon', 'seed-venue-1015'];
    
    console.log('🧹 Clearing dependent mock records...');
    
    // 1. Check-ins and Passes
    await prisma.lineSkipPass.deleteMany({ where: { venueId: { in: venueIds } } });
    await prisma.checkIn.deleteMany({ where: { venueId: { in: venueIds } } });
    
    // 2. Promoter Sales and Links (referencing events of these venues)
    await prisma.promoterSale.deleteMany({ where: { promoterLink: { event: { venueId: { in: venueIds } } } } });
    await prisma.promoterLink.deleteMany({ where: { event: { venueId: { in: venueIds } } } });

    // 3. Tickets (referencing tiers of events of these venues)
    await prisma.ticket.deleteMany({ where: { tier: { event: { venueId: { in: venueIds } } } } });
    
    // 4. Ticket Tiers and Orders
    await prisma.ticketTier.deleteMany({ where: { event: { venueId: { in: venueIds } } } });
    await prisma.order.deleteMany({ where: { event: { venueId: { in: venueIds } } } });

    // 5. Events
    await prisma.event.deleteMany({ where: { venueId: { in: venueIds } } });

    // 6. Finally Venues
    await prisma.venue.deleteMany({ where: { id: { in: venueIds } } });
    
    console.log('✨ Environment cleared. Re-seeding SF venues and tonight\'s events...');

    // 3. Create Venues
    const venues = [
      {
        id: 'seed-venue-sf',
        name: 'The Grand SF',
        location: '520 4th St, San Francisco, CA',
        city: 'San Francisco',
        ownerId: owner.id,
        maxLineSkipPerHour: 50,
      },
      {
        id: 'seed-venue-temple',
        name: 'Temple Nightclub',
        location: '540 Howard St, San Francisco, CA',
        city: 'San Francisco',
        ownerId: owner.id,
      },
      {
        id: 'seed-venue-audio',
        name: 'Audio SF',
        location: '316 11th St, San Francisco, CA',
        city: 'San Francisco',
        ownerId: owner.id,
      },
      {
        id: 'seed-venue-halcyon',
        name: 'Halcyon SF',
        location: '314 11th St, San Francisco, CA',
        city: 'San Francisco',
        ownerId: owner.id,
      },
      {
        id: 'seed-venue-1015',
        name: '1015 Folsom',
        location: '1015 Folsom St, San Francisco, CA',
        city: 'San Francisco',
        ownerId: owner.id,
      }
    ];

    for (const v of venues) {
      await prisma.venue.create({ data: v });
    }

    // 4. Create Events for Tonight
    const tonight = new Date();
    tonight.setHours(22, 0, 0, 0);

    const events = [
      {
        id: 'event-neon-nights',
        venueId: 'seed-venue-sf',
        name: 'Neon Nights SF',
        date: tonight,
        slug: 'neon-nights-sf',
        waitTimeMinutes: 45,
        fastLanePrice: 25,
        fastLaneCapacity: 150,
        fastLaneSold: 42,
        capacity: 1000,
      },
      {
        id: 'event-cyberrave',
        venueId: 'seed-venue-temple',
        name: 'Cyberrave 2026',
        date: tonight,
        slug: 'cyberrave-2026',
        waitTimeMinutes: 65,
        fastLanePrice: 40,
        fastLaneCapacity: 200,
        fastLaneSold: 124,
        capacity: 1200,
      },
      {
        id: 'event-deep-house',
        venueId: 'seed-venue-audio',
        name: 'Deep House Sessions',
        date: tonight,
        slug: 'deep-house-sessions',
        waitTimeMinutes: 15,
        fastLanePrice: 15,
        fastLaneCapacity: 80,
        fastLaneSold: 8,
        capacity: 400,
      },
      {
        id: 'event-techno-tuesday',
        venueId: 'seed-venue-halcyon',
        name: 'Techno Tuesdays',
        date: tonight,
        slug: 'techno-tuesdays',
        waitTimeMinutes: 30,
        fastLanePrice: 20,
        fastLaneCapacity: 100,
        fastLaneSold: 55,
        capacity: 500,
      },
      {
        id: 'event-bass-quake',
        venueId: 'seed-venue-1015',
        name: 'Bass Quake',
        date: tonight,
        slug: 'bass-quake',
        waitTimeMinutes: 50,
        fastLanePrice: 30,
        fastLaneCapacity: 300,
        fastLaneSold: 198,
        capacity: 1500,
      }
    ];

    for (const e of events) {
      await prisma.event.create({ data: e });
    }

    res.json({ message: 'Seeding successful!', venues: venues.length, events: events.length });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: 'Seeding failed', details: (error as any).message });
  }
});

export default router;
