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
      // Removed strict date filter to ensure demo events show up regardless of their mocked date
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

// GET /events/closest?lat=...&lng=...
router.get('/closest', async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'Missing coordinates' });

    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);

    // Fetch all active events
    const events = await prisma.event.findMany({
      include: { venue: true },
    });

    let closestEvent = null;
    let minDistance = Infinity;

    // Calculate distances using Haversine formula
    for (const event of events) {
      if (event.venue && event.venue.latitude && event.venue.longitude) {
        const vLat = event.venue.latitude;
        const vLng = event.venue.longitude;
        
        const R = 6371; // Earth radius in km
        const dLat = (vLat - userLat) * (Math.PI / 180);
        const dLon = (vLng - userLng) * (Math.PI / 180); 
        const a = 
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(userLat * (Math.PI / 180)) * Math.cos(vLat * (Math.PI / 180)) * 
          Math.sin(dLon / 2) * Math.sin(dLon / 2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
        const distance = R * c; // Distance in km

        if (distance < minDistance) {
          minDistance = distance;
          closestEvent = event;
        }
      }
    }

    if (!closestEvent) {
      return res.status(404).json({ error: 'No nearby events found' });
    }

    res.json({ event: closestEvent, distanceKm: minDistance });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to find closest event' });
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
    let { venueId, name, date, description, capacity, ticketTiers, city, slug, fastLanePrice, fastLaneCapacity, waitTimeMinutes } = req.body;

    // MVP Hack: Auto-assign venue if frontend sends placeholder
    if (venueId === "placeholder-venue-id") {
      let venue = await prisma.venue.findFirst({ where: { name: 'Monroe SF' } }) || await prisma.venue.findFirst();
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
        data: { 
           venueId, 
           name, 
           date: new Date(date), 
           description, 
           capacity: capacity ? parseInt(capacity) : 500, 
           city: city || 'San Francisco', 
           slug: slug || `event-${Date.now()}`,
           fastLanePrice: fastLanePrice ? parseFloat(fastLanePrice) : 20,
           fastLaneCapacity: fastLaneCapacity ? parseInt(fastLaneCapacity) : 100,
           waitTimeMinutes: waitTimeMinutes ? parseInt(waitTimeMinutes) : 30
        },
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
