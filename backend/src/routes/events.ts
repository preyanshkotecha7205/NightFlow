import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireRole, type AuthedRequest } from '../middleware/auth';
import { env } from '../lib/env';
import { prisma } from '../lib/prisma';

const router = Router();

const publicEventSelect = {
  id: true,
  venueId: true,
  name: true,
  date: true,
  description: true,
  capacity: true,
  city: true,
  neighborhood: true,
  slug: true,
  createdAt: true,
  updatedAt: true,
  waitTimeMinutes: true,
  fastLanePrice: true,
  fastLaneCapacity: true,
  fastLaneSold: true,
  venue: true,
  ticketTiers: true,
} as const;

const parsePositiveInt = (value: unknown, fallback: number) => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const parsePositiveFloat = (value: unknown, fallback: number) => {
  const parsed = parseFloat(String(value ?? ''));
  return Number.isNaN(parsed) ? fallback : parsed;
};

const resolveManagedVenue = async (venueId: string, req: AuthedRequest) => {
  return prisma.venue.findFirst({
    where: {
      id: venueId,
      ...(req.auth?.role === Role.ADMIN ? {} : { ownerId: req.auth?.userId }),
    },
  });
};

const resolveManagedEvent = async (eventId: string, req: AuthedRequest) => {
  return prisma.event.findFirst({
    where: {
      id: eventId,
      venue: req.auth?.role === Role.ADMIN ? undefined : { ownerId: req.auth?.userId },
    },
    include: {
      ticketTiers: true,
      venue: true,
    },
  });
};

// List all events
router.get('/', async (req, res) => {
  try {
    const { city } = req.query;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const whereClause = {
      ...(city ? { city: String(city) } : {}),
      date: {
        gte: today,
      },
    };

    let events = await prisma.event.findMany({
      where: whereClause,
      select: publicEventSelect,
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
    console.error('EVENTS_ROUTE_ERROR', {
      route: 'GET /events',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    res.status(500).json({
      error: 'Internal server error',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
  }
});

// GET /events/map-data - High-density telemetry for the Live Map
router.get('/map-data', async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      // Removed strict date filter to ensure demo events show up regardless of their mocked date
      select: {
        id: true,
        name: true,
        date: true,
        waitTimeMinutes: true,
        fastLanePrice: true,
        fastLaneSold: true,
        slug: true,
        venue: {
          select: {
            id: true,
            name: true,
            location: true,
            geoCoordinates: true,
            latitude: true,
            longitude: true,
            city: true,
          }
        },
      },
    });

    const mapData = events.map(event => {
      const v: any = event.venue;
      // Use latitude/longitude float fields first, fallback to geoCoordinates string, then SF default
      let lat = v?.latitude ?? null;
      let lng = v?.longitude ?? null;
      if ((lat === null || lng === null) && v?.geoCoordinates) {
        const parts = v.geoCoordinates.split(',').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          lat = parts[0]; lng = parts[1];
        }
      }
      if (lat === null) lat = 37.7749;
      if (lng === null) lng = -122.4194;
      
      return {
        venueId: event.venue.id,
        eventId: event.id,
        name: event.venue.name,
        eventName: event.name,
        venueLocation: v?.location || '',
        lat,
        lng,
        waitTimeMinutes: event.waitTimeMinutes,
        fastLanePrice: event.fastLanePrice,
        fastLaneSold: event.fastLaneSold,
        // Mock crowd level based on wait time and sales for heatmap intensity
        crowdLevel: Math.min(1, (event.waitTimeMinutes / 60) + (event.fastLaneSold / 100)),
        slug: event.slug,
        date: event.date,
      };
    });

    res.json(mapData);
  } catch (error) {
    console.error('Map data error:', error);
    res.status(500).json({
      error: 'Failed to fetch map data',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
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
      select: {
        id: true,
        venueId: true,
        name: true,
        date: true,
        description: true,
        capacity: true,
        city: true,
        neighborhood: true,
        slug: true,
        createdAt: true,
        updatedAt: true,
        waitTimeMinutes: true,
        fastLanePrice: true,
        fastLaneCapacity: true,
        fastLaneSold: true,
        venue: true,
      },
    });

    let closestEvent = null;
    let minDistance = Infinity;

    // Calculate distances using Haversine formula
    for (const event of events) {
      const v: any = event.venue;
      let vLat: number | null = v?.latitude ?? null;
      let vLng: number | null = v?.longitude ?? null;
      // Fallback to geoCoordinates string if lat/lng not set
      if ((vLat === null || vLng === null) && v?.geoCoordinates) {
        const parts = v.geoCoordinates.split(',').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          vLat = parts[0]; vLng = parts[1];
        }
      }
      if (vLat !== null && vLng !== null) {
        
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
    res.status(500).json({
      error: 'Failed to find closest event',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
  }
});

router.get('/mine', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const venueId = typeof req.query.venueId === 'string' ? req.query.venueId : undefined;
    const upcomingOnly = req.query.upcomingOnly === 'true';

    const events = await prisma.event.findMany({
      where: {
        ...(venueId ? { venueId } : {}),
        ...(upcomingOnly ? { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } : {}),
        venue: req.auth?.role === Role.ADMIN ? undefined : { ownerId: req.auth?.userId },
      },
      select: {
        ...publicEventSelect,
        _count: {
          select: {
            orders: true,
            lineSkipPasses: true,
            ticketTiers: true,
          },
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Internal server error',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
  }
});

// Get single event by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const event = await prisma.event.findUnique({
      where: { id },
      select: publicEventSelect,
    });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Internal server error',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
  }
});

// Get single event by slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const event = await prisma.event.findUnique({
      where: { slug },
      select: publicEventSelect,
    });
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Internal server error',
      details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
    });
  }
});

// Create an event for a venue
router.post('/', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const {
      venueId,
      name,
      date,
      description,
      capacity,
      ticketTiers,
      city,
      neighborhood,
      slug,
      imageUrl,
      fastLanePrice,
      fastLaneCapacity,
      waitTimeMinutes,
    } = req.body;

    if (!venueId || !name || !date) {
      return res.status(400).json({ error: 'venueId, name, and date are required' });
    }

    const managedVenue = await resolveManagedVenue(String(venueId), req);
    if (!managedVenue) {
      return res.status(403).json({ error: 'You do not have permission to create events for this venue' });
    }

    const event = await prisma.$transaction(async (tx) => {
      const newEvent = await tx.event.create({
        data: { 
           venueId: managedVenue.id,
           name,
           date: new Date(date), 
           description, 
           imageUrl: typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl.trim() : null,
           capacity: parsePositiveInt(capacity, 500), 
           city: city || managedVenue.city || 'San Francisco',
           neighborhood: typeof neighborhood === 'string' && neighborhood.trim() ? neighborhood.trim() : null,
           slug: slug || `event-${Date.now()}`,
           fastLanePrice: parsePositiveFloat(fastLanePrice, 20),
           fastLaneCapacity: parsePositiveInt(fastLaneCapacity, 100),
           waitTimeMinutes: parsePositiveInt(waitTimeMinutes, 30),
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
      include: { ticketTiers: true, venue: true },
    });
    res.status(201).json(createdEvent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const eventId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const managedEvent = await resolveManagedEvent(eventId, req);
    if (!managedEvent) {
      return res.status(404).json({ error: 'Event not found or unavailable' });
    }

    if (req.body.venueId && req.body.venueId !== managedEvent.venueId) {
      const nextVenue = await resolveManagedVenue(String(req.body.venueId), req);
      if (!nextVenue) {
        return res.status(403).json({ error: 'You cannot move this event to that venue' });
      }
    }

    const updated = await prisma.event.update({
      where: { id: managedEvent.id },
      data: {
        venueId: req.body.venueId || undefined,
        name: req.body.name || undefined,
        date: req.body.date ? new Date(req.body.date) : undefined,
        description: req.body.description === undefined ? undefined : req.body.description,
        imageUrl: req.body.imageUrl === undefined ? undefined : req.body.imageUrl,
        city: req.body.city === undefined ? undefined : req.body.city,
        neighborhood: req.body.neighborhood === undefined ? undefined : req.body.neighborhood,
        slug: req.body.slug === undefined ? undefined : req.body.slug,
        capacity: req.body.capacity === undefined ? undefined : parsePositiveInt(req.body.capacity, managedEvent.capacity),
        waitTimeMinutes:
          req.body.waitTimeMinutes === undefined
            ? undefined
            : parsePositiveInt(req.body.waitTimeMinutes, managedEvent.waitTimeMinutes),
        fastLanePrice:
          req.body.fastLanePrice === undefined
            ? undefined
            : parsePositiveFloat(req.body.fastLanePrice, managedEvent.fastLanePrice),
        fastLaneCapacity:
          req.body.fastLaneCapacity === undefined
            ? undefined
            : parsePositiveInt(req.body.fastLaneCapacity, managedEvent.fastLaneCapacity),
      },
      include: {
        venue: true,
        ticketTiers: true,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const eventId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const managedEvent = await resolveManagedEvent(eventId, req);
    if (!managedEvent) {
      return res.status(404).json({ error: 'Event not found or unavailable' });
    }

    const [orderCount, passCount, ticketCount] = await Promise.all([
      prisma.order.count({ where: { eventId: managedEvent.id } }),
      prisma.lineSkipPass.count({ where: { eventId: managedEvent.id } }),
      prisma.ticket.count({ where: { tier: { eventId: managedEvent.id } } }),
    ]);

    if (orderCount > 0 || passCount > 0 || ticketCount > 0) {
      return res.status(409).json({
        error: 'This event already has live commerce data. Edit it instead of deleting it.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.ticketTier.deleteMany({ where: { eventId: managedEvent.id } });
      await tx.event.delete({ where: { id: managedEvent.id } });
    });

    res.json({ message: `Event ${managedEvent.name} deleted successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// End of routes

export default router;
