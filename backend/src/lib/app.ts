import './bootstrapEnv';
import cors from 'cors';
import express from 'express';
import adminRoutes from '../routes/admin';
import analyticsRoutes from '../routes/analytics';
import authRoutes from '../routes/auth';
import demoRoutes from '../routes/demo';
import eventRoutes from '../routes/events';
import fastLaneRoutes from '../routes/fastLane';
import lineSkipRoutes from '../routes/lineSkip';
import paymentRoutes from '../routes/payments';
import promoterRoutes from '../routes/promoters';
import ticketRoutes from '../routes/tickets';
import venueRoutes from '../routes/venues';
import webhookRoutes from '../routes/webhooks';
import {
  bindAuthenticatedUserId,
  bindVenueOwnerId,
  bridgeAdminAccessToLegacyHeader,
  requireAdminAccess,
  requireLocalDevelopmentOrAdmin,
  requireRole,
  requireSelfOrRole,
} from '../middleware/auth';
import { env } from './env';
import { prisma } from './prisma';

function corsOrigin(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void,
) {
  if (!origin) {
    return callback(null, true);
  }

  if (env.corsOrigins.includes(origin)) {
    return callback(null, true);
  }

  if (
    env.isLocalDevelopment &&
    (origin.startsWith('exp://') ||
      origin.startsWith('http://localhost') ||
      origin.startsWith('http://127.0.0.1'))
  ) {
    return callback(null, true);
  }

  return callback(new Error(`Origin not allowed by CORS: ${origin}`));
}

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    }),
  );

  app.use('/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);
  app.use(express.json());

  app.post('/venues', bindVenueOwnerId('ownerId'));
  app.post('/events', requireRole('VENUE_OWNER', 'ADMIN'));
  app.post('/payments/create-checkout-session', bindAuthenticatedUserId('userId'));
  app.post(/^\/fast-lane\/[^/]+\/fast-lane-purchase$/, bindAuthenticatedUserId('userId'));
  app.post('/line-skip/purchase', bindAuthenticatedUserId('userId'));
  app.get('/line-skip/my-passes/:userId', requireSelfOrRole('userId', 'ADMIN'));
  app.get('/tickets/my-tickets/:userId', requireSelfOrRole('userId', 'ADMIN'));
  app.post('/tickets/scan', requireRole('VENUE_OWNER', 'ADMIN'));
  app.post('/line-skip/checkin', requireRole('VENUE_OWNER', 'ADMIN'));
  app.post('/promoters/links', bindAuthenticatedUserId('userId'));
  app.get('/promoters/stats/:userId', requireSelfOrRole('userId', 'ADMIN'));
  app.use('/analytics', requireRole('VENUE_OWNER', 'ADMIN'));
  app.use('/admin', requireAdminAccess, bridgeAdminAccessToLegacyHeader);
  app.use('/demo', requireLocalDevelopmentOrAdmin);

  app.use('/auth', authRoutes);
  app.use('/venues', venueRoutes);
  app.use('/events', eventRoutes);
  app.use('/tickets', ticketRoutes);
  app.use('/payments', paymentRoutes);
  app.use('/promoters', promoterRoutes);
  app.use('/analytics', analyticsRoutes);
  app.use('/admin', adminRoutes);
  app.use('/line-skip', lineSkipRoutes);
  app.use('/fast-lane', fastLaneRoutes);
  app.use('/demo', demoRoutes);

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      res.json({
        status: 'ok',
        server: 'nightflow-api',
        environment: env.nodeEnv,
        database: 'ok',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        status: 'degraded',
        server: 'nightflow-api',
        environment: env.nodeEnv,
        database: 'unreachable',
        details: env.isLocalDevelopment && error instanceof Error ? error.message : undefined,
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.get('/', (_req, res) => {
    res.json({ message: 'Nightflow API is running', docs: '/health' });
  });

  app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('SERVER_CRASH_LOG:', {
      message: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });

    const isCorsError =
      typeof err.message === 'string' && err.message.startsWith('Origin not allowed by CORS');

    res.status(isCorsError ? 403 : 500).json({
      error: isCorsError ? 'Origin not allowed' : 'Internal Server Error',
      details: env.isLocalDevelopment ? err.message : undefined,
    });
  });

  return app;
}
