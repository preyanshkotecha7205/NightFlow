import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';

const router = Router();
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2026-02-25.clover' as any,
});

// Middleware to verify JWT (Placeholder for standard verifyToken)
const verifyToken = (req: any, res: any, next: any) => {
  // In a real app we'd decode JWT here
  // For MVP Stripe testing, we'll allow an explicit userId in body or mock it
  req.user = req.user || { id: req.body.userId || 'placeholder-user-id' };
  next();
};

// Create a Checkout Session
router.post('/create-checkout-session', verifyToken, async (req: any, res) => {
  try {
    const { eventId, tierId, quantity, successUrl, cancelUrl, refCode } = req.body;
    const userId = req.user.id;

    if (!eventId || !tierId || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const tier = await prisma.ticketTier.findUnique({ where: { id: tierId } });
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!tier || !event) {
      return res.status(404).json({ error: 'Tier or Event not found' });
    }

    const totalAmount = tier.price * quantity;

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
          quantity: quantity,
        },
      ],
      mode: 'payment',
      success_url: successUrl || `${process.env.DASHBOARD_URL || 'http://localhost:5173'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${process.env.DASHBOARD_URL || 'http://localhost:5173'}/cancel`,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        tierId: tier.id,
        quantity: quantity.toString(),
        userId: userId
      }
    });

    // Update the order with the checkout session id
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id }
    });

    res.json({ id: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe checkout error', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

export default router;
