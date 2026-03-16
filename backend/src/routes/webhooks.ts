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
    const orderId = session.client_reference_id || session.metadata?.orderId;
    
    if (orderId) {
       console.log(`Payment confirmed for order: ${orderId}`);
       
       await prisma.$transaction(async (tx) => {
          // 1. Mark order as COMPLETED
          const updatedOrder = await tx.order.update({
             where: { id: orderId },
             data: { paymentStatus: 'COMPLETED' },
             include: { event: true, promoterSale: true }
          });

          const tierId = session.metadata?.tierId;
          const quantity = parseInt(session.metadata?.quantity || '1', 10);
          const userId = session.metadata?.userId || updatedOrder.userId;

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
