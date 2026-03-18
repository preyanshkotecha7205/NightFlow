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

    // 2. Create Venues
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
      }
    ];

    for (const v of venues) {
      await prisma.venue.upsert({
        where: { id: v.id },
        update: v,
        create: v,
      });
    }

    // 3. Create Events for Tonight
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
        name: 'Temple Nightclub',
        date: tonight,
        slug: 'cyberrave-2026',
        waitTimeMinutes: 60,
        fastLanePrice: 40,
        fastLaneCapacity: 200,
        fastLaneSold: 124,
        capacity: 1200,
      },
      {
        id: 'event-deep-house',
        venueId: 'seed-venue-audio',
        name: 'Audio SF',
        date: tonight,
        slug: 'deep-house-sessions',
        waitTimeMinutes: 20,
        fastLanePrice: 15,
        fastLaneCapacity: 80,
        fastLaneSold: 12,
        capacity: 400,
      }
    ];

    for (const e of events) {
      await prisma.event.upsert({
        where: { id: e.id },
        update: e,
        create: e,
      });
    }

    res.json({ message: 'Seeding successful!', venues: venues.length, events: events.length });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: 'Seeding failed', details: (error as any).message });
  }
});

export default router;
