import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
const prisma = new PrismaClient();

const BETA_PASSWORD = 'nightflow123';

async function hashPassword() {
  return bcrypt.hash(BETA_PASSWORD, 10);
}

async function ensureVenue(ownerId: string, venue: {
  name: string;
  location: string;
  city: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  maxLineSkipPerHour?: number;
  maxFastLanePercent?: number;
}) {
  const existing = await prisma.venue.findFirst({
    where: { name: venue.name },
  });

  if (existing) {
    await prisma.venue.update({
      where: { id: existing.id },
      data: {
        location: venue.location,
        city: venue.city,
        state: venue.state ?? existing.state,
        latitude: venue.latitude ?? existing.latitude,
        longitude: venue.longitude ?? existing.longitude,
        approved: true,
        maxLineSkipPerHour: venue.maxLineSkipPerHour ?? existing.maxLineSkipPerHour,
        maxFastLanePercent: venue.maxFastLanePercent ?? existing.maxFastLanePercent,
      },
    });

    return existing.id;
  }

  const created = await prisma.venue.create({
    data: {
      ...venue,
      ownerId,
      approved: true,
    },
  });

  return created.id;
}

async function main() {
  console.log('🌱 Seeding Nightflow Mock Data...');
  const passwordHash = await hashPassword();

  // 1. Create core users
  const owner = await prisma.user.upsert({
    where: { email: 'owner@thegrandsf.com' },
    update: {
      passwordHash,
      name: 'SF Nightlife Group',
      role: 'VENUE_OWNER',
    },
    create: {
      email: 'owner@thegrandsf.com',
      passwordHash,
      name: 'SF Nightlife Group',
      role: 'VENUE_OWNER',
    },
  });

  const demoCustomer = await prisma.user.upsert({
    where: { email: 'demo-user@nightflow.app' },
    update: {
      passwordHash,
      name: 'Alex Rivera',
      role: 'CUSTOMER',
    },
    create: {
      email: 'demo-user@nightflow.app',
      passwordHash,
      name: 'Alex Rivera',
      role: 'CUSTOMER',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@nightflow.app' },
    update: {
      passwordHash,
      name: 'Nightflow Ops',
      role: 'ADMIN',
    },
    create: {
      email: 'admin@nightflow.app',
      passwordHash,
      name: 'Nightflow Ops',
      role: 'ADMIN',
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

  // 4. Create ticket tiers so mobile checkout has real purchasable inventory
  const ticketTiers = [
    {
      id: 'tier-neon-ga',
      eventId: 'event-neon-nights',
      name: 'General Admission',
      price: 35,
      quantity: 120,
    },
    {
      id: 'tier-neon-vip',
      eventId: 'event-neon-nights',
      name: 'VIP',
      price: 65,
      quantity: 40,
    },
    {
      id: 'tier-cyber-ga',
      eventId: 'event-cyberrave',
      name: 'General Admission',
      price: 45,
      quantity: 200,
    },
    {
      id: 'tier-cyber-fast-entry',
      eventId: 'event-cyberrave',
      name: 'Express Entry',
      price: 75,
      quantity: 60,
    },
    {
      id: 'tier-deep-house-ga',
      eventId: 'event-deep-house',
      name: 'General Admission',
      price: 25,
      quantity: 90,
    },
    {
      id: 'tier-techno-ga',
      eventId: 'event-techno',
      name: 'General Admission',
      price: 30,
      quantity: 80,
    },
  ];

  for (const tier of ticketTiers) {
    await prisma.ticketTier.upsert({
      where: { id: tier.id },
      update: tier,
      create: tier,
    });
  }

  // 4b. Verified May 2026 event drops sourced from current venue/ticket pages.
  const verifiedVenues = [
    {
      name: 'The Great Northern',
      location: '119 Utah St, San Francisco, CA 94103',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 55,
      maxFastLanePercent: 0.22,
    },
    {
      name: '1015 Folsom',
      location: '1015 Folsom Street, San Francisco, CA 94103',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 70,
      maxFastLanePercent: 0.24,
    },
    {
      name: 'Audio SF',
      location: '316 11th St, San Francisco, CA 94103',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 45,
      maxFastLanePercent: 0.2,
    },
    {
      name: 'Public Works',
      location: '161 Erie Street, San Francisco, CA 94103',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 45,
      maxFastLanePercent: 0.2,
    },
    {
      name: 'Halcyon SF',
      location: '314 11th St, San Francisco, CA 94103',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 45,
      maxFastLanePercent: 0.2,
    },
    {
      name: 'The Midway',
      location: '900 Marin Street, San Francisco, CA 94124',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 80,
      maxFastLanePercent: 0.25,
    },
    {
      name: 'Pier 48',
      location: 'Pier 48, San Francisco, CA 94158',
      city: 'San Francisco',
      state: 'CA',
      maxLineSkipPerHour: 85,
      maxFastLanePercent: 0.25,
    },
  ];

  const venueIds: Record<string, string> = {};
  for (const venue of verifiedVenues) {
    venueIds[venue.name] = await ensureVenue(owner.id, venue);
  }

  const verifiedMayEvents = [
    {
      slug: 'verified-may-2026-tsha-great-northern',
      venueName: 'The Great Northern',
      name: 'TSHA',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vODEyMDJlNGQxYjU2M2UxYTY2ODRjMDUxZjY2YzA0YWQwODg1NzVjYS5qcGc%3D',
      date: '2026-05-01T22:00:00-07:00',
      description: 'A no-phone, dance-first opener for May with TSHA steering The Great Northern into warm house and Afro-house territory.',
      neighborhood: 'SoMa',
      capacity: 550,
      waitTimeMinutes: 35,
      fastLanePrice: 24,
      fastLaneCapacity: 90,
      ticketPrice: 20,
      premiumPrice: 42,
    },
    {
      slug: 'verified-may-2026-shiba-san-1015',
      venueName: '1015 Folsom',
      name: 'Shiba San',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vZTkxMzAwMTY4NTAxOTFjMWY5ZTVjY2VlMTQ3NmJmOGI1NmQwYjRiMS5qcGc%3D',
      date: '2026-05-08T22:00:00-07:00',
      description: 'A sharp tech-house night at 1015 with Shiba San headlining one of the strongest early-May club slots.',
      neighborhood: 'SoMa',
      capacity: 1200,
      waitTimeMinutes: 45,
      fastLanePrice: 28,
      fastLaneCapacity: 110,
      ticketPrice: 22,
      premiumPrice: 48,
    },
    {
      slug: 'verified-may-2026-kungs-audio',
      venueName: 'Audio SF',
      name: 'KUNGS',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vNWY3MTQzZmJhYWY3ODc3NzBiNWJjODljNGYyMmQxYjc3OGJjNzc1Zi5qcGc%3D',
      date: '2026-05-08T21:30:00-07:00',
      description: 'French groove-house energy lands at Audio for a polished Friday built around KUNGS and a club-focused support bill.',
      neighborhood: 'SoMa',
      capacity: 650,
      waitTimeMinutes: 40,
      fastLanePrice: 26,
      fastLaneCapacity: 80,
      ticketPrice: 24,
      premiumPrice: 46,
    },
    {
      slug: 'verified-may-2026-om-records-great-northern',
      venueName: 'The Great Northern',
      name: 'Om Records: 30 Years Anniversary (Night Party)',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vZjhjODIwYjM0ODI5MjI3MmFmNGNiMTRjMDRiNzI3MmUzMjZiYTVlZS5qcGc%3D',
      date: '2026-05-09T21:00:00-07:00',
      description: 'A deep-house-heavy anniversary session with Derrick Carter, Mark Farina, Colette, DJ Heather, J Boogie and more at The Great Northern.',
      neighborhood: 'SoMa',
      capacity: 650,
      waitTimeMinutes: 50,
      fastLanePrice: 30,
      fastLaneCapacity: 90,
      ticketPrice: 28,
      premiumPrice: 55,
    },
    {
      slug: 'verified-may-2026-fabrizio-mammarella-public-works',
      venueName: 'Public Works',
      name: 'Roam x Sirens: Fabrizio Mammarella',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vMDA0NGNmNjA5MjI1NTQ5MmZjYjkyZWU5ZDkzZGQ0ZDU4NWRlYTcxNC5wbmc%3D',
      date: '2026-05-09T21:00:00-07:00',
      description: 'Public Works leans indie dance and Italian wave with Fabrizio Mammarella for one of the month’s most style-forward warehouse picks.',
      neighborhood: 'Mission',
      capacity: 500,
      waitTimeMinutes: 32,
      fastLanePrice: 20,
      fastLaneCapacity: 60,
      ticketPrice: 25,
      premiumPrice: 45,
    },
    {
      slug: 'verified-may-2026-disco-dom-pier-48',
      venueName: 'Pier 48',
      name: 'Disco Dom',
      imageUrl: 'https://images.discovery-prod.axs.com/2026/02/disco-dom-tickets_05-09-26_17_6995fe365ffcf.jpg',
      date: '2026-05-09T20:00:00-07:00',
      description: 'A huge 21+ disco gathering at Pier 48 with DJ Harvey and e’Lish, built more like a special destination night than a standard club stop.',
      neighborhood: 'Mission Bay',
      capacity: 1800,
      waitTimeMinutes: 55,
      fastLanePrice: 34,
      fastLaneCapacity: 160,
      ticketPrice: 38,
      premiumPrice: 75,
    },
    {
      slug: 'verified-may-2026-kasia-halcyon',
      venueName: 'Halcyon SF',
      name: 'Kasia',
      imageUrl: 'https://dice-media.imgix.net/attachments/2026-04-03/9fab9a36-0b4e-49df-bbfa-1385c6f47a98.jpg?rect=0%2C420%2C1080%2C1080&auto=format%2Ccompress&q=40&w=328&h=328&fit=crop&crop=faces%2Ccenter&dpr=2',
      date: '2026-05-15T22:00:00-07:00',
      description: 'A late-night Halcyon booking with Kasia for dancers who want a sleek techno and tech-house run into the morning.',
      neighborhood: 'SoMa',
      capacity: 420,
      waitTimeMinutes: 34,
      fastLanePrice: 22,
      fastLaneCapacity: 55,
      ticketPrice: 20,
      premiumPrice: 38,
    },
    {
      slug: 'verified-may-2026-the-hellp-1015',
      venueName: '1015 Folsom',
      name: 'The Hellp (DJ Set)',
      date: '2026-05-15T22:00:00-07:00',
      description: '1015 pivots into a more left-field lane with The Hellp on deck for a buzzy, fashion-forward Friday crowd.',
      neighborhood: 'SoMa',
      capacity: 1000,
      waitTimeMinutes: 36,
      fastLanePrice: 24,
      fastLaneCapacity: 90,
      ticketPrice: 27,
      premiumPrice: 49,
    },
    {
      slug: 'verified-may-2026-mousse-t-audio',
      venueName: 'Audio SF',
      name: 'MOUSSE T',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vN2UzNjY1ZDE2YzNlOTQwYmY0NTI0ZGQzYWMyYTQyOTc5Mjg0NDdiMi5qcGc%3D',
      date: '2026-05-16T21:30:00-07:00',
      description: 'Audio’s Magic Room concept gets a disco-house anchor with Mousse T leading a boogie-rich Saturday.',
      neighborhood: 'SoMa',
      capacity: 650,
      waitTimeMinutes: 42,
      fastLanePrice: 26,
      fastLaneCapacity: 80,
      ticketPrice: 30,
      premiumPrice: 52,
    },
    {
      slug: 'verified-may-2026-underworld-pier-48',
      venueName: 'Pier 48',
      name: 'Underworld',
      imageUrl: 'https://images.discovery-prod.axs.com/2025/02/underworld_02-03-25_19_67a12fbd01b82.png',
      date: '2026-05-16T19:00:00-07:00',
      description: 'A major-scale warehouse bill with Underworld, plus Mall Grab b2b Effy, makes this one of May’s biggest electronic nights.',
      neighborhood: 'Mission Bay',
      capacity: 2200,
      waitTimeMinutes: 60,
      fastLanePrice: 38,
      fastLaneCapacity: 180,
      ticketPrice: 45,
      premiumPrice: 85,
    },
    {
      slug: 'verified-may-2026-r3wire-halcyon',
      venueName: 'Halcyon SF',
      name: 'R3WIRE',
      imageUrl: 'https://dice-media.imgix.net/attachments/2026-03-25/9a7fca94-143b-41a4-a488-adda499fbfee.jpg?rect=0%2C0%2C1080%2C1080&auto=format%2Ccompress&q=40&w=328&h=328&fit=crop&crop=faces%2Ccenter&dpr=2',
      date: '2026-05-22T22:00:00-07:00',
      description: 'A direct tech-house booking at Halcyon for Memorial Day weekend pregame traffic.',
      neighborhood: 'SoMa',
      capacity: 420,
      waitTimeMinutes: 34,
      fastLanePrice: 22,
      fastLaneCapacity: 55,
      ticketPrice: 20,
      premiumPrice: 38,
    },
    {
      slug: 'verified-may-2026-iglesias-detlef-audio',
      venueName: 'Audio SF',
      name: 'Iglesias B2B Detlef',
      date: '2026-05-22T21:30:00-07:00',
      description: 'An open-to-close Audio booking pairing Iglesias and Detlef for a proper all-night club marathon.',
      neighborhood: 'SoMa',
      capacity: 650,
      waitTimeMinutes: 44,
      fastLanePrice: 28,
      fastLaneCapacity: 85,
      ticketPrice: 32,
      premiumPrice: 56,
    },
    {
      slug: 'verified-may-2026-lipphead-public-works',
      venueName: 'Public Works',
      name: 'Lipphead (Eliot Lipp + Blockhead)',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vOTYwNzUxOGM2MGE4NmU1OWVkM2IzZmM3MmQ0NDFhZmQwNWI5YzZhNi5qcGc%3D',
      date: '2026-05-23T21:30:00-07:00',
      description: 'A left-field Loft pick at Public Works, blending instrumental hip-hop, downtempo, and electronic funk.',
      neighborhood: 'Mission',
      capacity: 500,
      waitTimeMinutes: 28,
      fastLanePrice: 18,
      fastLaneCapacity: 50,
      ticketPrice: 25,
      premiumPrice: 42,
    },
    {
      slug: 'verified-may-2026-jay-de-lys-halcyon',
      venueName: 'Halcyon SF',
      name: 'Jay de Lys',
      date: '2026-05-23T22:00:00-07:00',
      description: 'House and tech-house momentum lands at Halcyon with Jay de Lys during the thick of holiday-weekend club traffic.',
      neighborhood: 'SoMa',
      capacity: 420,
      waitTimeMinutes: 38,
      fastLanePrice: 24,
      fastLaneCapacity: 55,
      ticketPrice: 22,
      premiumPrice: 40,
    },
    {
      slug: 'verified-may-2026-kshmr-midway',
      venueName: 'The Midway',
      name: 'KSHMR',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vMTZjMDI2OWQ5MGRjNDQ1N2Q4OWI1NzBiNDcyOGZlY2Q1NzlmMjMyZC5qcGc%3D',
      date: '2026-05-24T21:00:00-07:00',
      description: 'A full-scale Midway Sunday with KSHMR gives the month a festival-energy closeout over Memorial Day weekend.',
      neighborhood: 'Dogpatch',
      capacity: 2500,
      waitTimeMinutes: 62,
      fastLanePrice: 40,
      fastLaneCapacity: 220,
      ticketPrice: 49,
      premiumPrice: 92,
    },
    {
      slug: 'verified-may-2026-netsky-1015',
      venueName: '1015 Folsom',
      name: 'Netsky',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vNDMyOGRiOGRkOGI5NDdiNzY2YTI1OGE4ZWEyZWMyYjdmZDFiOGZiNS5wbmc%3D',
      date: '2026-05-24T21:00:00-07:00',
      description: '1015 turns Memorial Day Sunday into a drum-and-bass-heavy rush with Netsky on a prime late-weekend slot.',
      neighborhood: 'SoMa',
      capacity: 1200,
      waitTimeMinutes: 48,
      fastLanePrice: 30,
      fastLaneCapacity: 110,
      ticketPrice: 25,
      premiumPrice: 48,
    },
    {
      slug: 'verified-may-2026-lp-giobbi-1015',
      venueName: '1015 Folsom',
      name: 'LP Giobbi',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vZWNmM2EwNGMzYzRhN2MxY2ExNzdhYTM5MjgxNDZjMWY3ZWE2NTY5My5wbmc%3D',
      date: '2026-05-29T22:00:00-07:00',
      description: 'One of the month’s easiest recommendations: LP Giobbi closing May at 1015 with piano-house lift and big-room feel.',
      neighborhood: 'SoMa',
      capacity: 1200,
      waitTimeMinutes: 50,
      fastLanePrice: 32,
      fastLaneCapacity: 110,
      ticketPrice: 30,
      premiumPrice: 58,
    },
    {
      slug: 'verified-may-2026-ankhoi-audio',
      venueName: 'Audio SF',
      name: 'ANKHOÏ',
      imageUrl: 'https://imgproxy.ra.co/_/quality%3A66/aHR0cHM6Ly9pbWFnZXMucmEuY28vZmUxODJkNTViYzYzNTMxNTY4NjczZWI0ZjZlYmFlNjNiNWM2MTJmYi5qcGc%3D',
      date: '2026-05-30T21:30:00-07:00',
      description: 'Audio closes the month with a melodic, club-forward ANKHOÏ booking that feels like a proper finale pick.',
      neighborhood: 'SoMa',
      capacity: 650,
      waitTimeMinutes: 42,
      fastLanePrice: 28,
      fastLaneCapacity: 85,
      ticketPrice: 28,
      premiumPrice: 52,
    },
  ];

  for (const verifiedEvent of verifiedMayEvents) {
    const venueId = venueIds[verifiedEvent.venueName];

    const upsertedEvent = await prisma.event.upsert({
      where: { slug: verifiedEvent.slug },
      update: {
        venueId,
        name: verifiedEvent.name,
        date: new Date(verifiedEvent.date),
        description: verifiedEvent.description,
        imageUrl: verifiedEvent.imageUrl,
        capacity: verifiedEvent.capacity,
        city: 'San Francisco',
        neighborhood: verifiedEvent.neighborhood,
        waitTimeMinutes: verifiedEvent.waitTimeMinutes,
        fastLanePrice: verifiedEvent.fastLanePrice,
        fastLaneCapacity: verifiedEvent.fastLaneCapacity,
      },
      create: {
        venueId,
        name: verifiedEvent.name,
        date: new Date(verifiedEvent.date),
        description: verifiedEvent.description,
        imageUrl: verifiedEvent.imageUrl,
        capacity: verifiedEvent.capacity,
        city: 'San Francisco',
        neighborhood: verifiedEvent.neighborhood,
        slug: verifiedEvent.slug,
        waitTimeMinutes: verifiedEvent.waitTimeMinutes,
        fastLanePrice: verifiedEvent.fastLanePrice,
        fastLaneCapacity: verifiedEvent.fastLaneCapacity,
      },
    });

    await prisma.ticketTier.upsert({
      where: { id: `tier-${verifiedEvent.slug}-ga` },
      update: {
        name: 'General Admission',
        price: verifiedEvent.ticketPrice,
        quantity: Math.max(80, Math.round(verifiedEvent.capacity * 0.22)),
      },
      create: {
        id: `tier-${verifiedEvent.slug}-ga`,
        eventId: upsertedEvent.id,
        name: 'General Admission',
        price: verifiedEvent.ticketPrice,
        quantity: Math.max(80, Math.round(verifiedEvent.capacity * 0.22)),
      },
    });

    await prisma.ticketTier.upsert({
      where: { id: `tier-${verifiedEvent.slug}-vip` },
      update: {
        name: 'VIP / Priority Entry',
        price: verifiedEvent.premiumPrice,
        quantity: Math.max(30, Math.round(verifiedEvent.capacity * 0.08)),
      },
      create: {
        id: `tier-${verifiedEvent.slug}-vip`,
        eventId: upsertedEvent.id,
        name: 'VIP / Priority Entry',
        price: verifiedEvent.premiumPrice,
        quantity: Math.max(30, Math.round(verifiedEvent.capacity * 0.08)),
      },
    });
  }

  // 5. Backfill a default ticket tier for any existing event that still has none.
  const eventsWithoutTiers = await prisma.event.findMany({
    include: {
      ticketTiers: true,
    },
  });

  for (const event of eventsWithoutTiers) {
    if (event.ticketTiers.length > 0) continue;

    await prisma.ticketTier.create({
      data: {
        eventId: event.id,
        name: 'General Admission',
        price: Math.max(20, Math.round((event.fastLanePrice || 20) * 1.5)),
        quantity: Math.max(50, Math.min(event.capacity || 200, 250)),
      },
    });
  }

  console.log(`✅ Seed successful! Demo customer: ${demoCustomer.email}`);
  console.log(`🔐 Beta login password for seeded accounts: ${BETA_PASSWORD}`);
  console.log('✅ Venues, tonight events, and ticket tiers are live.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
