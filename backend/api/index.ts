import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from '../src/routes/auth';
import venueRoutes from '../src/routes/venues';
import eventRoutes from '../src/routes/events';
import ticketRoutes from '../src/routes/tickets';
import paymentRoutes from '../src/routes/payments';
import webhookRoutes from '../src/routes/webhooks';
import promoterRoutes from '../src/routes/promoters';
import analyticsRoutes from '../src/routes/analytics';
import adminRoutes from '../src/routes/admin';
import lineSkipRoutes from '../src/routes/lineSkip';
import fastLaneRoutes from '../src/routes/fastLane';
import adminSeedRoutes from '../src/routes/adminSeed';

dotenv.config();

const app = express();

// CORS — allow all origins for Vercel deployment
app.use(cors({ origin: true, credentials: true }));

// Webhooks must be processed before express.json()
app.use('/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

app.use(express.json());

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
app.use('/seed-data', adminSeedRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    server: 'nightflow-api',
    environment: process.env.NODE_ENV || 'production',
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
  res.json({ message: 'Nightflow API is running', docs: '/health' });
});

export default app;
