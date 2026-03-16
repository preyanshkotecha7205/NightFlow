import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Admin middleware — in production, verify JWT and check role
const requireAdmin = (req: any, res: any, next: any) => {
  // For MVP: check header or allow if role from token is ADMIN
  // In production: decode JWT, verify user.role === 'ADMIN'
  const adminKey = req.headers['x-admin-key'];
  if (adminKey === (process.env.ADMIN_KEY || 'nightflow-admin-2026')) {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
};

router.use(requireAdmin);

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
    const { id } = req.params;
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
