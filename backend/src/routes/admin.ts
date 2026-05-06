import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

const parseOptionalString = (value: unknown) => {
  if (value === undefined) return undefined;
  if (value === null) return null;

  const normalized = String(value).trim();
  return normalized.length > 0 ? normalized : null;
};

const parseRequiredString = (value: unknown, field: string) => {
  const normalized = String(value ?? '').trim();
  if (!normalized) {
    throw new Error(`${field} is required`);
  }

  return normalized;
};

const parseOptionalInt = (value: unknown, field: string) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return undefined;

  const parsed = parseInt(String(value), 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`${field} must be a whole number`);
  }

  return parsed;
};

const parseOptionalFloat = (value: unknown, field: string) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return undefined;

  const parsed = parseFloat(String(value));
  if (Number.isNaN(parsed)) {
    throw new Error(`${field} must be a number`);
  }

  return parsed;
};

const parseOptionalDate = (value: unknown) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return undefined;

  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('date must be a valid datetime');
  }

  return parsed;
};

const buildEventPayload = (body: Record<string, unknown>) => {
  const data: Record<string, unknown> = {};

  if (body.venueId !== undefined) data.venueId = parseRequiredString(body.venueId, 'venueId');
  if (body.name !== undefined) data.name = parseRequiredString(body.name, 'name');

  const date = parseOptionalDate(body.date);
  if (date !== undefined) data.date = date;

  const description = parseOptionalString(body.description);
  if (description !== undefined) data.description = description;

  const imageUrl = parseOptionalString(body.imageUrl);
  if (imageUrl !== undefined) data.imageUrl = imageUrl;

  const city = parseOptionalString(body.city);
  if (city !== undefined) data.city = city;

  const neighborhood = parseOptionalString(body.neighborhood);
  if (neighborhood !== undefined) data.neighborhood = neighborhood;

  const slug = parseOptionalString(body.slug);
  if (slug !== undefined) data.slug = slug;

  const capacity = parseOptionalInt(body.capacity, 'capacity');
  if (capacity !== undefined) data.capacity = capacity;

  const waitTimeMinutes = parseOptionalInt(body.waitTimeMinutes, 'waitTimeMinutes');
  if (waitTimeMinutes !== undefined) data.waitTimeMinutes = waitTimeMinutes;

  const fastLaneCapacity = parseOptionalInt(body.fastLaneCapacity, 'fastLaneCapacity');
  if (fastLaneCapacity !== undefined) data.fastLaneCapacity = fastLaneCapacity;

  const fastLanePrice = parseOptionalFloat(body.fastLanePrice, 'fastLanePrice');
  if (fastLanePrice !== undefined) data.fastLanePrice = fastLanePrice;

  return data;
};

// ============================================
// External Venue Intel Scraper
// ============================================
router.get('/intel', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    if (!query) return res.status(400).json({ error: 'Missing query parameter' });

    // Format the search query specifically looking for events at this venue
    const searchQuery = encodeURIComponent(`${query} sf events tonight schedule tickets`);
    
    // Fetch anonymous HTML response from DuckDuckGo
    const response = await fetch(`https://html.duckduckgo.com/html/?q=${searchQuery}`, {
       headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
       }
    });

    if (!response.ok) throw new Error('Scraper blocked by upstream');
    const htmlText = await response.text();

    // Regex to extract DuckDuckGo text snippets
    const snippetRegex = /class="result__snippet[^>]*>([\s\S]*?)<\/a>/g;
    let match;
    const snippets: string[] = [];

    while ((match = snippetRegex.exec(htmlText)) !== null) {
      // Strip out internal bold tags inserted by DDG
      const cleanText = match[1].replace(/<\/?b>/gi, '').trim();
      if (cleanText) snippets.push(cleanText);
      if (snippets.length >= 5) break; // keep it to Top 5 UI results
    }

    res.json({
      venue: query,
      intel: snippets.length > 0 ? snippets : ['No immediate event intel found online for tonight.']
    });

  } catch (error) {
    console.error('Scraper error:', error);
    res.status(500).json({ error: 'Failed to scrape intel' });
  }
});

// ============================================
// Platform-wide statistics
// ============================================
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      totalVenues,
      pendingVenues,
      totalEvents,
      totalOrders,
      completedOrders,
      totalTickets,
      totalCheckIns,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.venue.count(),
      prisma.venue.count({ where: { approved: false } }),
      prisma.event.count(),
      prisma.order.count(),
      prisma.order.count({ where: { paymentStatus: 'COMPLETED' } }),
      prisma.ticket.count(),
      prisma.checkIn.count(),
    ]);

    // Revenue
    const revenueResult = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { paymentStatus: 'COMPLETED' },
    });

    // Promoter commissions
    const commissionResult = await prisma.promoterSale.aggregate({
      _sum: { commissionAmount: true },
    });

    res.json({
      users: totalUsers,
      venues: { total: totalVenues, pending: pendingVenues },
      events: totalEvents,
      orders: { total: totalOrders, completed: completedOrders },
      tickets: totalTickets,
      checkIns: totalCheckIns,
      revenue: {
        gross: revenueResult._sum.totalAmount || 0,
        platformFee: (revenueResult._sum.totalAmount || 0) * 0.12,
        promoterCommissions: commissionResult._sum.commissionAmount || 0,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ============================================
// Venue Management
// ============================================
router.get('/venues', async (req: Request, res: Response) => {
  try {
    const venues = await prisma.venue.findMany({
      include: {
        owner: { select: { id: true, email: true, name: true } },
        _count: { select: { events: true, checkIns: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(venues);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch venues' });
  }
});

router.patch('/venues/:id/approve', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { approved } = req.body;

    const venue = await prisma.venue.update({
      where: { id },
      data: { approved: approved !== false },
    });

    res.json({ message: `Venue ${venue.name} ${venue.approved ? 'approved' : 'rejected'}`, venue });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update venue' });
  }
});

// ============================================
// Master Event Control
// ============================================
router.get('/events', async (req: Request, res: Response) => {
  try {
    const venueId = typeof req.query.venueId === 'string' ? req.query.venueId : undefined;
    const upcomingOnly = req.query.upcomingOnly === 'true';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const where: any = {};
    if (venueId) where.venueId = venueId;
    if (upcomingOnly) where.date = { gte: new Date(new Date().setHours(0, 0, 0, 0)) };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { neighborhood: { contains: search, mode: 'insensitive' } },
        { venue: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        venue: { select: { id: true, name: true, city: true } },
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
    res.status(500).json({ error: 'Failed to fetch global events' });
  }
});

router.post('/events', async (req: Request, res: Response) => {
  try {
    const payload = buildEventPayload(req.body || {});

    if (!payload.venueId || !payload.name || !payload.date) {
      return res.status(400).json({ error: 'venueId, name, and date are required' });
    }

    const event = await prisma.event.create({
      data: {
        venueId: payload.venueId as string,
        name: payload.name as string,
        date: payload.date as Date,
        description: (payload.description as string | null | undefined) ?? null,
        imageUrl: (payload.imageUrl as string | null | undefined) ?? null,
        city: (payload.city as string | null | undefined) ?? null,
        neighborhood: (payload.neighborhood as string | null | undefined) ?? null,
        slug: (payload.slug as string | null | undefined) ?? `event-${Date.now()}`,
        capacity: typeof payload.capacity === 'number' ? payload.capacity : 0,
        waitTimeMinutes: typeof payload.waitTimeMinutes === 'number' ? payload.waitTimeMinutes : 30,
        fastLanePrice: typeof payload.fastLanePrice === 'number' ? payload.fastLanePrice : 20,
        fastLaneCapacity: typeof payload.fastLaneCapacity === 'number' ? payload.fastLaneCapacity : 100,
      },
      include: {
        venue: { select: { id: true, name: true, city: true } },
      },
    });

    res.status(201).json({
      message: `Event ${event.name} created successfully`,
      event,
    });
  } catch (error: any) {
    const message = error?.message || 'Failed to create event';
    const status = /required|valid|whole number|must be a number/i.test(message) ? 400 : 500;
    res.status(status).json({ error: message });
  }
});

router.patch('/events/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const dataToUpdate = buildEventPayload(req.body || {});

    const event = await prisma.event.update({
      where: { id },
      data: dataToUpdate,
      include: {
        venue: { select: { id: true, name: true, city: true } },
      },
    });

    res.json({ message: `Event ${event.name} properties updated masterfully`, event });
  } catch (error: any) {
    const message = error?.message || 'Failed to override event properties';
    const status = /required|valid|whole number|must be a number/i.test(message) ? 400 : 500;
    res.status(status).json({ error: message });
  }
});

router.delete('/events/:id', async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const [event, orderCount, passCount, ticketCount] = await Promise.all([
      prisma.event.findUnique({
        where: { id },
        include: { ticketTiers: { select: { id: true } } },
      }),
      prisma.order.count({ where: { eventId: id } }),
      prisma.lineSkipPass.count({ where: { eventId: id } }),
      prisma.ticket.count({ where: { tier: { eventId: id } } }),
    ]);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (orderCount > 0 || passCount > 0 || ticketCount > 0) {
      return res.status(409).json({
        error: 'This event already has live commerce data. Edit it instead of deleting it.',
      });
    }

    await prisma.$transaction(async (tx) => {
      if (event.ticketTiers.length > 0) {
        await tx.ticketTier.deleteMany({ where: { eventId: id } });
      }

      await tx.event.delete({ where: { id } });
    });

    res.json({ message: `Event ${event.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// ============================================
// Transactions
// ============================================
router.get('/transactions', async (req: Request, res: Response) => {
  try {
    const { status, limit = '50' } = req.query;

    const where: any = {};
    if (status) where.paymentStatus = status;

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, name: true } },
        event: { select: { id: true, name: true, slug: true } },
        tickets: { select: { id: true, status: true, qrCode: true } },
        promoterSale: true,
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string, 10),
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// ============================================
// Fraud Detection
// ============================================
router.get('/fraud', async (req: Request, res: Response) => {
  try {
    const alerts: any[] = [];

    // 1. Users with excessive failed orders
    const failedOrders = await prisma.order.groupBy({
      by: ['userId'],
      where: { paymentStatus: 'FAILED' },
      _count: { id: true },
      having: { id: { _count: { gt: 3 } } },
    });

    for (const fo of failedOrders) {
      const user = await prisma.user.findUnique({ where: { id: fo.userId } });
      alerts.push({
        type: 'EXCESSIVE_FAILURES',
        severity: 'high',
        message: `User ${user?.email} has ${fo._count.id} failed payment attempts`,
        userId: fo.userId,
      });
    }

    // 2. Duplicate QR scan attempts (potential ticket sharing)
    const recentDuplicateScans = await prisma.checkIn.groupBy({
      by: ['ticketId'],
      _count: { id: true },
      having: { id: { _count: { gt: 1 } } },
    });

    if (recentDuplicateScans.length > 0) {
      alerts.push({
        type: 'DUPLICATE_SCANS',
        severity: 'medium',
        message: `${recentDuplicateScans.length} tickets have been scanned multiple times`,
        count: recentDuplicateScans.length,
      });
    }

    // 3. High-volume purchasers (potential scalping)
    const bulkBuyers = await prisma.order.groupBy({
      by: ['userId'],
      where: { paymentStatus: 'COMPLETED' },
      _count: { id: true },
      having: { id: { _count: { gt: 10 } } },
    });

    for (const bb of bulkBuyers) {
      const user = await prisma.user.findUnique({ where: { id: bb.userId } });
      alerts.push({
        type: 'POTENTIAL_SCALPER',
        severity: 'medium',
        message: `User ${user?.email} has ${bb._count.id} completed orders — possible scalping`,
        userId: bb.userId,
      });
    }

    // 4. Venues with no approved status receiving orders
    const unapprovedVenueEvents = await prisma.event.findMany({
      where: {
        venue: { approved: false },
        orders: { some: {} },
      },
      include: { venue: true, _count: { select: { orders: true } } },
    });

    for (const event of unapprovedVenueEvents) {
      alerts.push({
        type: 'UNAPPROVED_VENUE_SALES',
        severity: 'high',
        message: `Unapproved venue "${event.venue.name}" has ${event._count.orders} orders on "${event.name}"`,
        venueId: event.venueId,
      });
    }

    res.json({
      totalAlerts: alerts.length,
      alerts: alerts.sort((a, b) => (a.severity === 'high' ? -1 : 1)),
    });
  } catch (error) {
    console.error('Fraud detection error:', error);
    res.status(500).json({ error: 'Failed to run fraud detection' });
  }
});

export default router;
