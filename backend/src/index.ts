import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import venueRoutes from './routes/venues';
import eventRoutes from './routes/events';
import ticketRoutes from './routes/tickets';
import paymentRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';
import promoterRoutes from './routes/promoters';
import analyticsRoutes from './routes/analytics';

// ...

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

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

app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'nightflow-api' });
});

app.listen(PORT, () => {
  console.log(`Nightflow API running on http://localhost:${PORT}`);
});
