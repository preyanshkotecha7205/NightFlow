import express from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';

const router = express.Router();
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2023-10-16' as any,
});

// GET /events/:id/line-status
router.get('/:id/line-status', async (req, res) => {
  const { id } = req.params;

  try {
    const event = await prisma.event.findUnique({
      where: { id },
      select: {
        waitTimeMinutes: true,
        fastLanePrice: true,
        fastLaneCapacity: true,
        fastLaneSold: true,
        name: true,
      },
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Simulate recent purchases count for real-time signals
    const recentPurchasesCount = Math.floor(Math.random() * 10) + 1; 

    res.json({
      waitTimeMinutes: event.waitTimeMinutes,
      fastLanePrice: event.fastLanePrice,
      fastLaneRemaining: event.fastLaneCapacity - event.fastLaneSold,
      recentPurchasesCount,
      eventName: event.name,
    });
  } catch (error) {
    console.error('Error fetching line status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /events/:id/fast-lane-purchase
router.post('/:id/fast-lane-purchase', async (req, res) => {
  const { id } = req.params;
  const { userId, promoterCode } = req.body;

  try {
    const event = await prisma.event.findUnique({
      where: { id },
      include: { venue: true },
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.fastLaneSold >= event.fastLaneCapacity) {
      return res.status(400).json({ error: 'Fast Lane is sold out' });
    }

    // 1. Ensure a valid User ID (use demo user as fallback for frictionless guest checkout)
    let effectiveUserId = userId;
    if (!effectiveUserId || effectiveUserId === 'customer-placeholder-id' || effectiveUserId === 'anonymous') {
      const demoUser = await prisma.user.findFirst({
        where: { email: 'demo-user@nightflow.app' }
      });
      effectiveUserId = demoUser?.id || userId;
    }

    const order = await prisma.order.create({
      data: {
        userId: effectiveUserId,
        eventId: event.id,
        paymentStatus: 'PENDING',
        totalAmount: event.fastLanePrice,
      }
    });

    // 2. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Fast Lane Pass - ${event.name}`,
              description: `Skip the line at ${event.venue.name}`,
            },
            unit_amount: Math.round(event.fastLanePrice * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.PUBLIC_URL || 'https://nightflow.app'}/pass/{CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.PUBLIC_URL || 'https://nightflow.app'}/skip?eventId=${event.id}`,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        eventId: event.id,
        userId: userId || 'anonymous',
        type: 'FAST_LANE',
        promoterCode: promoterCode || '',
      },
    });

    // 3. Update Order with Session ID
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id }
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error('Error creating fast lane purchase:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
