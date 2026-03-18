import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';

const router = Router();
const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2026-02-25.clover' as any,
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder';

router.post('/', async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;

  let event;
  const isMockedEnv = process.env.NODE_ENV === 'development' && endpointSecret === 'whsec_placeholder';

  if (!isMockedEnv) {
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
      } catch (err: any) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }
  } else {
      // Allow bypassing the rigorous signature check locally for MVP if we haven't set up the Stripe CLI
      event = JSON.parse(req.body.toString());
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const metadata = session.metadata || {};
    const orderId = session.client_reference_id || metadata.orderId;
    
    // FAST LANE PASS FULFILLMENT
    if (metadata.type === 'FAST_LANE') {
      const eventId = metadata.eventId;
      const orderId = metadata.orderId;
      let userId = metadata.userId;

      if (eventId) {
        console.log(`Fulfilling Fast Lane Pass for Event: ${eventId}`);
        
        await prisma.$transaction(async (tx) => {
          // 1. Get Event Details
          const eventRecord = await tx.event.findUnique({
            where: { id: eventId },
            include: { venue: true }
          });

          if (!eventRecord) throw new Error('Event not found during fulfillment');

          // 2. Resolve User (if anonymous, use or create a guest user)
          if (userId === 'anonymous' || !userId) {
            const guestUser = await tx.user.upsert({
              where: { email: 'guest@nightflow.app' },
              update: {},
              create: {
                email: 'guest@nightflow.app',
                name: 'Guest User',
                passwordHash: 'guest-placeholder',
                role: 'CUSTOMER'
              }
            });
            userId = guestUser.id;
          }

          // 3. Create LineSkipPass
          await tx.lineSkipPass.create({
            data: {
              userId: userId,
              eventId: eventId,
              venueId: eventRecord.venueId,
              price: eventRecord.fastLanePrice,
              qrCode: `SKIP-${eventId}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
              stripePaymentIntentId: session.payment_intent as string,
            }
          });

          // 4. Update Event Sales
          await tx.event.update({
            where: { id: eventId },
            data: { fastLaneSold: { increment: 1 } }
          });

          // 5. Mark Order as COMPLETED if exists
          if (orderId) {
            await tx.order.update({
              where: { id: orderId },
              data: { 
                paymentStatus: 'COMPLETED',
                userId: userId // update in case it was created as guest
              }
            });
          }
          
          console.log(`✅ Fast Lane Pass fulfilled for ${userId}`);
        });
      }
      return res.send();
    }

    // STANDARD TICKET FULFILLMENT
    if (orderId) {
       console.log(`Payment confirmed for order: ${orderId}`);
       
       await prisma.$transaction(async (tx) => {
          // 1. Mark order as COMPLETED
          const updatedOrder = await tx.order.update({
             where: { id: orderId },
             data: { paymentStatus: 'COMPLETED' },
             include: { event: true, promoterSale: true }
          });

          const tierId = metadata.tierId;
          const quantity = parseInt(metadata.quantity || '1', 10);
          const userId = metadata.userId || updatedOrder.userId;

          if (tierId) {
            // 2. Generate actual tickets
            const ticketsToCreate = Array.from({ length: quantity }).map(() => ({
               tierId: tierId,
               userId: userId,
               orderId: orderId,
               qrCode: `QR-${updatedOrder.eventId}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
            }));

            await tx.ticket.createMany({ data: ticketsToCreate });
            
            // 3. Decrement inventory
            await tx.ticketTier.update({
               where: { id: tierId },
               data: { quantity: { decrement: quantity } }
            });
          }
       });
    }
  }

  // Return a 200 response to acknowledge receipt of the event
  res.send();
});

export default router;
