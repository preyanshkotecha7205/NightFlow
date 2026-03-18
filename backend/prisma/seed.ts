import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Nightflow Mock Data...');

  // 1. Create a Default Admin/Owner if not exists
  const owner = await prisma.user.upsert({
    where: { email: 'owner@thegrandsf.com' },
    update: {},
    create: {
      email: 'owner@thegrandsf.com',
      passwordHash: '$2b$10$YourHashedPasswordHere', // placeholder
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
      maxFastLanePercent: 0.25,
    },
    {
      id: 'seed-venue-temple',
      name: 'Temple Nightclub',
      location: '540 Howard St, San Francisco, CA',
      city: 'San Francisco',
      ownerId: owner.id,
      maxLineSkipPerHour: 80,
    },
    {
      id: 'seed-venue-audio',
      name: 'Audio SF',
      location: '316 11th St, San Francisco, CA',
      city: 'San Francisco',
      ownerId: owner.id,
      maxLineSkipPerHour: 30,
    },
    {
      id: 'seed-venue-halcyon',
      name: 'Halcyon SF',
      location: '314 11th St, San Francisco, CA',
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
  tonight.setHours(22, 0, 0, 0); // 10 PM

  const events = [
    {
      id: 'event-neon-nights',
      venueId: 'seed-venue-sf',
      name: 'Neon Nights SF',
      date: tonight,
      slug: 'neon-nights-sf',
      description: 'The ultimate neon experience in the heart of SoMa.',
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
      description: 'Futuristic beats and immersive laser shows.',
      waitTimeMinutes: 60,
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
      description: 'Soulful rhythms and underground vibes.',
      waitTimeMinutes: 20,
      fastLanePrice: 15,
      fastLaneCapacity: 80,
      fastLaneSold: 12,
      capacity: 400,
    },
    {
      id: 'event-techno',
      venueId: 'seed-venue-halcyon',
      name: 'Techno Tuesdays',
      date: tonight,
      slug: 'techno-tuesdays',
      description: 'Heavy bass and dark melodies all night long.',
      waitTimeMinutes: 35,
      fastLanePrice: 20,
      fastLaneCapacity: 100,
      fastLaneSold: 28,
      capacity: 500,
    }
  ];

  for (const e of events) {
    await prisma.event.upsert({
      where: { id: e.id },
      update: e,
      create: e,
    });
  }

  console.log('✅ Seed successful! Venues and Tonight events are live.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
