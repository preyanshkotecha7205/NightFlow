import express from 'express';
import { PrismaClient } from '@prisma/client';
import {
  authenticateRequest,
  fulfillFastLaneOrder,
  getPublicAppBaseUrl,
  isLocalDevelopment,
  isMockStripe,
  requireStripeForBeta,
  stripe,
  RouteError,
} from '../lib/betaAccess';

const router = express.Router();
const prisma = new PrismaClient();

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
  const { promoterCode } = req.body;

  try {
    const auth = await authenticateRequest(prisma, req, {
      allowLocalUserFallback: isLocalDevelopment,
      fallbackUserId: req.body.userId,
    });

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

    const successUrl = `${getPublicAppBaseUrl()}/pass/{CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${getPublicAppBaseUrl()}/skip?eventId=${event.id}`;

    console.info('[stripe] creating fast-lane checkout session', {
      mode: isMockStripe ? 'local-mock' : 'stripe',
      userId: auth.userId,
      eventId: event.id,
      venueId: event.venueId,
      successUrl,
      cancelUrl,
      hasPromoterCode: Boolean(promoterCode),
    });

    const order = await prisma.order.create({
      data: {
        userId: auth.userId,
        eventId: event.id,
        paymentStatus: 'PENDING',
        totalAmount: event.fastLanePrice,
      }
    });

    if (isMockStripe) {
      const { pass } = await prisma.$transaction(async (tx) => {
        return fulfillFastLaneOrder(tx, {
          orderId: order.id,
          paymentIntentId: `local_mock_${order.id}`,
          userIdOverride: auth.userId,
        });
      });

      return res.json({
        mockCheckout: true,
        passId: pass.id,
        qrCode: pass.qrCode,
        venueName: event.venue.name,
        eventName: event.name,
        checkoutMode: 'local-mock',
        message: 'Local Fast Lane purchase completed without Stripe.',
      });
    }

    requireStripeForBeta();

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
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        eventId: event.id,
        userId: auth.userId,
        type: 'FAST_LANE',
        promoterCode: promoterCode || '',
      },
    });

    // 3. Update Order with Session ID
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id }
    });

    console.info('[stripe] fast-lane checkout session created', {
      orderId: order.id,
      sessionId: session.id,
      eventId: event.id,
      userId: auth.userId,
    });

    res.json({ url: session.url, sessionId: session.id, orderId: order.id });
  } catch (error) {
    console.error('[stripe] fast-lane checkout error', {
      message: error instanceof Error ? error.message : 'Unknown error',
      code: error instanceof RouteError ? error.code : 'UNKNOWN',
      stack: error instanceof Error ? error.stack : undefined,
      eventId: id,
    });
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
