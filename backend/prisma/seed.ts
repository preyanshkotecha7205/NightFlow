import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding Nightflow database...\n');

  // 1. Create test users
  const hashedPassword = await bcrypt.hash('nightflow123', 10);

  const venueOwner = await prisma.user.upsert({
    where: { email: 'venue@nightflow.app' },
    update: {},
    create: {
      email: 'venue@nightflow.app',
      name: 'SF Venue Owner',
      passwordHash: hashedPassword,
      role: 'VENUE_OWNER',
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'customer@nightflow.app' },
    update: {},
    create: {
      email: 'customer@nightflow.app',
      name: 'Test Customer',
      passwordHash: hashedPassword,
      role: 'CUSTOMER',
    },
  });

  console.log('✅ Users created:', venueOwner.email, customer.email);

  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@nightflow.app' },
    update: {},
    create: {
      email: 'admin@nightflow.app',
      name: 'Nightflow Admin',
      passwordHash: hashedPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // 2. Create test venue
  const venue = await prisma.venue.upsert({
    where: { id: 'seed-venue-sf' },
    update: {},
    create: {
      id: 'seed-venue-sf',
      name: 'The Grand SF',
      description: 'San Francisco\'s premier nightlife destination. Three floors, world-class DJs.',
      location: '520 4th Street, San Francisco',
      city: 'San Francisco',
      state: 'CA',
      ownerId: venueOwner.id,
    },
  });

  console.log('✅ Venue created:', venue.name);

  // 3. Create test events
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(22, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(21, 0, 0, 0);

  const event1 = await prisma.event.upsert({
    where: { slug: 'neon-nights-sf' },
    update: {},
    create: {
      name: 'Neon Nights SF',
      venueId: venue.id,
      date: tomorrow,
      description: 'The biggest electronic music event of the month. Featuring DJ Shadow and Diplo.',
      capacity: 500,
      city: 'San Francisco',
      slug: 'neon-nights-sf',
    },
  });

  const event2 = await prisma.event.upsert({
    where: { slug: 'sf-test-party' },
    update: {},
    create: {
      name: 'Bay Area Launch Party',
      venueId: venue.id,
      date: nextWeek,
      description: 'Nightflow official launch party! Free drinks for the first 50 attendees.',
      capacity: 300,
      city: 'San Francisco',
      slug: 'sf-test-party',
    },
  });

  console.log('✅ Events created:', event1.name, event2.name);

  // 4. Create ticket tiers
  const tiers = [
    { eventId: event1.id, name: 'General Admission', price: 25, quantity: 400 },
    { eventId: event1.id, name: 'Skip-the-Line', price: 50, quantity: 75 },
    { eventId: event1.id, name: 'VIP Table', price: 150, quantity: 25 },
    { eventId: event2.id, name: 'Early Bird', price: 15, quantity: 200 },
    { eventId: event2.id, name: 'General Admission', price: 30, quantity: 100 },
  ];

  for (const tier of tiers) {
    await prisma.ticketTier.upsert({
      where: { id: `seed-tier-${tier.eventId}-${tier.name.replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `seed-tier-${tier.eventId}-${tier.name.replace(/\s+/g, '-').toLowerCase()}`,
        ...tier,
      },
    });
  }

  console.log('✅ Ticket tiers created:', tiers.length, 'tiers');

  // 5. Create a promoter with a ref link
  const promoter = await prisma.promoter.upsert({
    where: { userId: customer.id },
    update: {},
    create: {
      userId: customer.id,
      commissionRate: 0.15,
    },
  });

  const refCode = 'PROMO-SF-2026';
  await prisma.promoterLink.upsert({
    where: { refCode },
    update: {},
    create: {
      promoterId: promoter.id,
      eventId: event2.id,
      refCode,
    },
  });

  console.log('✅ Promoter created with refCode:', refCode);
  console.log(`   Share URL: /events/sf-test-party?ref=${refCode}\n`);

  // Summary
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 Seeding complete!\n');
  console.log('Test Accounts:');
  console.log('  Venue Owner: venue@nightflow.app / nightflow123');
  console.log('  Customer:    customer@nightflow.app / nightflow123');
  console.log('\nTest Events:');
  console.log(`  ${event1.name} → /events/${event1.slug}`);
  console.log(`  ${event2.name} → /events/${event2.slug}`);
  console.log(`\nPromoter Link: /events/sf-test-party?ref=${refCode}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

seed()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
