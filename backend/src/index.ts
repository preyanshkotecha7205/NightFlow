import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth';
import venueRoutes from './routes/venues';
import eventRoutes from './routes/events';
import ticketRoutes from './routes/tickets';
import paymentRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';
import promoterRoutes from './routes/promoters';
import analyticsRoutes from './routes/analytics';
import adminRoutes from './routes/admin';
import lineSkipRoutes from './routes/lineSkip';
import fastLaneRoutes from './routes/fastLane';
import adminSeedRoutes from './routes/adminSeed';

// Load environment-specific config
const envFile = process.env.NODE_ENV ? `.env.${process.env.NODE_ENV}` : '.env';
dotenv.config({ path: path.resolve(__dirname, '..', envFile) });
dotenv.config(); // fallback to .env

const app = express();
const PORT = process.env.PORT || 3000;

// CORS — allow dashboard and public pages origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3001',
  process.env.DASHBOARD_URL,
  process.env.PUBLIC_URL,
].filter(Boolean) as string[];

app.use(cors({ origin: allowedOrigins, credentials: true }));

// Webhooks must be processed before express.json() to get the raw body for Stripe signatures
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
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Bind to 0.0.0.0 so Docker containers are reachable
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Nightflow API [${process.env.NODE_ENV || 'development'}] running on http://0.0.0.0:${PORT}`);
});
