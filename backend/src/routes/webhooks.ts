import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
import {
  fulfillFastLaneOrder,
  fulfillTicketOrder,
  isLocalDevelopment,
  isMockStripe,
  stripe,
} from '../lib/betaAccess';

const router = Router();
const prisma = new PrismaClient();

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder';

router.post('/', async (req: Request, res: Response) => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;
    const isMockedEnv = isLocalDevelopment && (endpointSecret === 'whsec_placeholder' || isMockStripe);

    if (!isMockedEnv) {
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
      } catch (err: any) {
        console.error('[stripe] webhook signature verification failed', {
          message: err?.message,
        });
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }
    } else {
      console.warn('[stripe] webhook running in local mock verification mode');
      event = JSON.parse(req.body.toString());
    }

    console.info('[stripe] webhook received', {
      eventId: event.id,
      type: event.type,
      livemode: event.livemode,
    });

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata || {};
      const orderId = session.client_reference_id || metadata.orderId;

      if (!orderId) {
        console.error('[stripe] checkout.session.completed missing orderId', {
          sessionId: session.id,
          metadata,
        });
        return res.status(400).send('Missing orderId');
      }

      if (metadata.type === 'FAST_LANE') {
        console.info('[stripe] fulfilling fast-lane order from webhook', {
          orderId,
          sessionId: session.id,
        });

        await prisma.$transaction(async (tx) => {
          await fulfillFastLaneOrder(tx, {
            orderId,
            paymentIntentId:
              typeof session.payment_intent === 'string' ? session.payment_intent : null,
            stripeSessionId: session.id,
            userIdOverride: metadata.userId || null,
          });
        });

        return res.send();
      }

      console.info('[stripe] fulfilling ticket order from webhook', {
        orderId,
        sessionId: session.id,
        tierId: metadata.tierId || null,
        quantity: metadata.quantity || '1',
      });

      await prisma.$transaction(async (tx) => {
        const tierId = metadata.tierId;
        const quantity = parseInt(metadata.quantity || '1', 10);

        if (tierId) {
          await fulfillTicketOrder(tx, {
            orderId,
            tierId,
            quantity,
            userIdOverride: metadata.userId || null,
          });
        }
      });
    }

    return res.send();
  } catch (error) {
    console.error('[stripe] webhook processing error', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });
    return res.status(500).send('Webhook processing failed');
  }
});

export default router;
