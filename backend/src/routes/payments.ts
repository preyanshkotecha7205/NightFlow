import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import {
  authenticateRequest,
  fulfillTicketOrder,
  getDashboardBaseUrl,
  isLocalDevelopment,
  isMockStripe,
  requireStripeForBeta,
  stripe,
  RouteError,
} from '../lib/betaAccess';

const router = Router();
const prisma = new PrismaClient();

// Create a Checkout Session
router.post('/create-checkout-session', async (req: any, res) => {
  try {
    const { eventId, tierId, quantity, successUrl, cancelUrl, refCode } = req.body;
    const auth = await authenticateRequest(prisma, req, {
      allowLocalUserFallback: isLocalDevelopment,
      fallbackUserId: req.body.userId,
    });
    const userId = auth.userId;

    if (!eventId || !tierId || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const requestedQuantity = Number(quantity);
    if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be a positive integer' });
    }

    const tier = await prisma.ticketTier.findUnique({ where: { id: tierId } });
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!tier || !event) {
      return res.status(404).json({ error: 'Tier or Event not found' });
    }

    if (tier.eventId !== event.id) {
      return res.status(400).json({ error: 'Selected tier does not belong to this event' });
    }

    if (tier.quantity < requestedQuantity) {
      return res.status(400).json({ error: 'Not enough tickets remaining' });
    }

    const totalAmount = tier.price * requestedQuantity;
    const resolvedSuccessUrl =
      successUrl ||
      `${getDashboardBaseUrl()}/success?session_id={CHECKOUT_SESSION_ID}`;
    const resolvedCancelUrl = cancelUrl || `${getDashboardBaseUrl()}/cancel`;

    console.info('[stripe] creating ticket checkout session', {
      mode: isMockStripe ? 'local-mock' : 'stripe',
      userId,
      eventId,
      tierId,
      quantity: requestedQuantity,
      successUrl: resolvedSuccessUrl,
      cancelUrl: resolvedCancelUrl,
      hasRefCode: Boolean(refCode),
    });

    // Create a pending Order in the database
    const order = await prisma.order.create({
      data: {
        userId,
        eventId,
        paymentStatus: 'PENDING',
        totalAmount,
      }
    });

    // If a promoter refCode exists, map it to the order for commissions later
    if (refCode) {
       const promoterLink = await prisma.promoterLink.findUnique({ where: { refCode }});
       if (promoterLink && promoterLink.eventId === eventId) {
          await prisma.promoterSale.create({
             data: {
               promoterLinkId: promoterLink.id,
               orderId: order.id,
               // we do a dummy 10% commission initially
               commissionAmount: totalAmount * 0.10
             }
          });
       }
    }

    if (isMockStripe) {
      const tickets = await prisma.$transaction(async (tx) => {
        return fulfillTicketOrder(tx, {
          orderId: order.id,
          tierId: tier.id,
          quantity: requestedQuantity,
          userIdOverride: userId,
        });
      });

      return res.json({
        mockCheckout: true,
        orderId: order.id,
        ticketsCreated: tickets.length,
        checkoutMode: 'local-mock',
        message: 'Local checkout completed without Stripe.',
      });
    }

    requireStripeForBeta();

    // Generate Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${event.name} - ${tier.name}`,
            },
            unit_amount: Math.round(tier.price * 100), // convert to cents
          },
          quantity: requestedQuantity,
        },
      ],
      mode: 'payment',
      success_url: resolvedSuccessUrl,
      cancel_url: resolvedCancelUrl,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        tierId: tier.id,
        quantity: requestedQuantity.toString(),
        userId: userId
      }
    });

    // Update the order with the checkout session id
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id }
    });

    console.info('[stripe] ticket checkout session created', {
      orderId: order.id,
      sessionId: session.id,
      eventId,
      tierId,
      userId,
    });

    res.json({ id: session.id, url: session.url, orderId: order.id });
  } catch (error) {
    console.error('[stripe] ticket checkout error', {
      message: error instanceof Error ? error.message : 'Unknown error',
      code: error instanceof RouteError ? error.code : 'UNKNOWN',
      stack: error instanceof Error ? error.stack : undefined,
    });
    if (error instanceof RouteError) {
      return res.status(error.status).json({ error: error.message, code: error.code });
    }
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

export default router;
