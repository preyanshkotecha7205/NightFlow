import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

function parsePrice(priceStr: string): number {
  if (!priceStr) return 20;
  const lower = priceStr.toLowerCase();
  
  if (lower.includes('free')) {
    return 0;
  }
  
  const matches = priceStr.match(/\$(\d+(\.\d{1,2})?)/g);
  if (matches && matches.length > 0) {
    // Get all prices, return the lowest
    const prices = matches.map(m => parseFloat(m.replace('$', '')));
    return Math.min(...prices);
  }
  
  return 20; // default
}

function parseDate(dateStr: string): Date {
  const defaultDate = new Date();
  defaultDate.setFullYear(2026);
  defaultDate.setHours(21, 0, 0, 0); // 9 PM

  try {
    const months: Record<string, number> = {
      Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
      Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
    };
    
    const match = dateStr.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d+)/i);
    if (!match) return defaultDate;
    
    const month = months[match[1].substring(0, 3).charAt(0).toUpperCase() + match[1].substring(1, 3).toLowerCase()];
    const day = parseInt(match[2]);
    
    if (month !== undefined && !isNaN(day)) {
      const d = new Date(2026, month, day, 21, 0, 0, 0);
      return d;
    }
  } catch (e) {
    // Ignore error
  }
  return defaultDate;
}

function parseCSV(content: string) {
  const lines = content.split('\n').filter(Boolean);
  const headers = lines[0].split(',');
  const result = [];
  
  for (let i = 1; i < lines.length; i++) {
    const rawCols = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
    
    if (rawCols.length === headers.length) {
      const obj: any = {};
      for (let j = 0; j < headers.length; j++) {
        let val = rawCols[j] || '';
        if (val.startsWith('"') && val.endsWith('"')) {
             val = val.substring(1, val.length - 1);
        }
        obj[headers[j].trim()] = val.trim();
      }
      result.push(obj);
    }
  }
  return result;
}

async function main() {
  console.log('🌱 Seeding scraped events from CSV...');
  const csvPath = '/Users/pk/Desktop/night flow/sf_top10_club_events.csv';
  const csvData = fs.readFileSync(csvPath, 'utf8');
  
  const events = parseCSV(csvData);
  console.log(`Read ${events.length} events from CSV`);

  const owner = await prisma.user.upsert({
    where: { email: 'owner@thegrandsf.com' },
    update: {},
    create: {
      email: 'owner@thegrandsf.com',
      passwordHash: '$2b$10$YourHashedPasswordHere',
      name: 'SF Nightlife Group',
      role: 'VENUE_OWNER',
    },
  });

  const venueMap = new Map();

  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (!e.Venue || !e.Title) continue;

    let venueId = venueMap.get(e.Venue);
    if (!venueId) {
      const slugFromName = e.Venue.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const testVenueId = `seed-venue-${slugFromName}`;
      
      let v = await prisma.venue.findFirst({ where: { name: e.Venue } });
      if (!v) {
        v = await prisma.venue.create({
          data: {
            id: testVenueId,
            name: e.Venue,
            location: 'San Francisco, CA',
            city: 'San Francisco',
            ownerId: owner.id,
            maxLineSkipPerHour: 50,
            maxFastLanePercent: 0.25,
            approved: true
          }
        });
      }
      venueId = v.id;
      venueMap.set(e.Venue, venueId);
    }

    const price = parsePrice(e.Price_Age);
    const date = parseDate(e.Date_Time);
    const slug = `${e.Title.substring(0, 30).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i}-${Date.now()}`;

    const event = await prisma.event.create({
      data: {
        venueId: venueId,
        name: e.Title,
        description: `Genres: ${e.Genres || 'N/A'}\nPrices: ${e.Price_Age || 'N/A'}\nLink: ${e.Link || 'N/A'}`,
        date: date,
        slug: slug,
        capacity: 500,
        city: 'San Francisco',
        neighborhood: 'SoMa',
        waitTimeMinutes: 30,
        fastLanePrice: 20,
        fastLaneCapacity: 100,
        fastLaneSold: 0
      }
    });

    const tiersToCreate = [];
    if (e.Tier_1_Name && e.Tier_1_Price) tiersToCreate.push({ name: e.Tier_1_Name, price: parseFloat(e.Tier_1_Price), qty: 100 });
    if (e.Tier_2_Name && e.Tier_2_Price) tiersToCreate.push({ name: e.Tier_2_Name, price: parseFloat(e.Tier_2_Price), qty: 100 });
    if (e.Tier_3_Name && e.Tier_3_Price) tiersToCreate.push({ name: e.Tier_3_Name, price: parseFloat(e.Tier_3_Price), qty: 100 });

    if (tiersToCreate.length > 0) {
      for (const t of tiersToCreate) {
        await prisma.ticketTier.create({
          data: {
            eventId: event.id,
            name: t.name,
            price: isNaN(t.price) ? 20 : t.price,
            quantity: t.qty,
          }
        });
      }
    } else {
      await prisma.ticketTier.create({
        data: {
          eventId: event.id,
          name: 'General Admission',
          price: price,
          quantity: 500,
        }
      });
    }

    if (i % 20 === 0) {
      console.log(`Seeded ${i} events...`);
    }
  }

  console.log('✅ CSV Seed successful!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
