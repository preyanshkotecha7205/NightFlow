import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// List all events
router.get('/', async (req, res) => {
  try {
    const { city } = req.query;
    const whereClause = city ? { city: String(city) } : {};

    let events = await prisma.event.findMany({
      where: whereClause,
      include: { venue: true, ticketTiers: true },
      orderBy: { date: 'asc' },
    });

    // MVP Bay Area Sorting Logic
    const bayAreaCities = ['San Francisco', 'Oakland', 'San Jose', 'Palo Alto', 'Berkeley'];
    
    events.sort((a, b) => {
       const aIsBay = bayAreaCities.includes(a.city || a.venue?.city || '');
       const bIsBay = bayAreaCities.includes(b.city || b.venue?.city || '');
       
       if (aIsBay && !bIsBay) return -1;
       if (!aIsBay && bIsBay) return 1;
       
       // Fallback to date sort
       return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /events/map-data - High-density telemetry for the Live Map
router.get('/map-data', async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      where: {
        date: {
          // Only show events for today/tonight (SF Timezone logic ideally, but UTC for MVP)
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lte: new Date(new Date().setHours(23, 59, 59, 999)),
        }
      },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            geoCoordinates: true,
            city: true,
          }
        }
      }
    });

    const mapData = events.map(event => {
      // Parse "lat,lng" string from database or use default SoMa SF coordinate
      const [lat, lng] = (event.venue.geoCoordinates || "37.7749,-122.4194").split(',').map(Number);
      
      return {
        venueId: event.venue.id,
        eventId: event.id,
        name: event.venue.name,
        eventName: event.name,
        lat,
        lng,
        waitTimeMinutes: event.waitTimeMinutes,
        fastLanePrice: event.fastLanePrice,
        fastLaneSold: event.fastLaneSold,
        // Mock crowd level based on wait time and sales for heatmap intensity
        crowdLevel: Math.min(1, (event.waitTimeMinutes / 60) + (event.fastLaneSold / 100)),
        slug: event.slug,
      };
    });

    res.json(mapData);
  } catch (error) {
    console.error('Map data error:', error);
    res.status(500).json({ error: 'Failed to fetch map data' });
  }
});

// Get single event by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const event = await prisma.event.findUnique({
      where: { id },
      include: { venue: true, ticketTiers: true },
    });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single event by slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const event = await prisma.event.findUnique({
      where: { slug },
      include: { venue: true, ticketTiers: true },
    });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create an event for a venue
router.post('/', async (req, res) => {
  try {
    let { venueId, name, date, description, capacity, ticketTiers, city, slug } = req.body;

    // MVP Hack: Auto-assign venue if frontend sends placeholder
    if (venueId === "placeholder-venue-id") {
      let venue = await prisma.venue.findFirst();
      if (!venue) {
        let user = await prisma.user.findFirst();
        if (!user) {
           return res.status(400).json({error: "No users exist"});
        }
        venue = await prisma.venue.create({
          data: { name: 'Default Venue', location: '123 Main St', city: 'San Francisco', ownerId: user.id }
        });
      }
      venueId = venue.id;
    }
    
    // Using an interactive transaction to create event + ticket tiers
    const event = await prisma.$transaction(async (tx) => {
      const newEvent = await tx.event.create({
        data: { venueId, name, date: new Date(date), description, capacity, city, slug },
      });

      if (ticketTiers && ticketTiers.length > 0) {
        await tx.ticketTier.createMany({
          data: ticketTiers.map((tier: any) => ({
            eventId: newEvent.id,
            name: tier.name,
            price: tier.price,
            quantity: tier.quantity,
          })),
        });
      }
      return newEvent;
    });

    const createdEvent = await prisma.event.findUnique({
      where: { id: event.id },
      include: { ticketTiers: true },
    });
    res.status(201).json(createdEvent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// End of routes

export default router;
