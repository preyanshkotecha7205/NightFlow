import { Router } from 'express';
import { PrismaClient, LineSkipStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import { getAppBaseUrl } from '../lib/env';

const router = Router();
const prisma = new PrismaClient();

// POST /demo/create-pass
// Instant, frictionless pass generation for Monroe SF Demo
router.post('/create-pass', async (req, res) => {
  try {
    // 1. Ensure Demo User exists
    let user = await prisma.user.findUnique({
      where: { email: 'demo-user@nightflow.app' }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: 'demo-user@nightflow.app',
          name: 'Demo Guest',
          passwordHash: 'demo-frictionless-bypass', // not used for demo
          role: 'CUSTOMER'
        }
      });
    }

    // 2. Ensure Monroe SF Venue exists
    let venue = await prisma.venue.findFirst({
      where: { name: 'Monroe SF' }
    });

    if (!venue) {
      // We need a venue owner for the relation
      const owner = await prisma.user.findFirst({ where: { role: 'VENUE_OWNER' } }) || user;
      
      venue = await prisma.venue.create({
        data: {
          name: 'Monroe SF',
          location: '473 Broadway, San Francisco, CA 94133',
          city: 'San Francisco',
          ownerId: owner.id,
          approved: true,
          maxLineSkipPerHour: 50,
          dynamicPricingEnabled: false
        }
      });
    }

    // 3. Ensure the proper Monroe Event exists
    let event = await prisma.event.findFirst({
      where: { venueId: venue.id, name: 'Battle of the Decades' }
    });

    const tonight = new Date();
    tonight.setHours(22, 0, 0, 0);

    if (!event) {
      event = await prisma.event.create({
        data: {
          venueId: venue.id,
          name: 'Battle of the Decades',
          date: tonight,
          description: 'Live 60s 70s 80s 90s Dance Party',
          city: 'San Francisco',
          neighborhood: 'North Beach',
          waitTimeMinutes: 45,
          fastLanePrice: 20,
          fastLaneCapacity: 100,
          slug: 'monroe-tonight-' + Date.now()
        }
      });
    }

    // 4. Create an Order and jump into Stripe!
    const order = await prisma.order.create({
      data: {
        userId: user.id,
        eventId: event.id,
        paymentStatus: 'PENDING',
        totalAmount: 15,
      }
    });

    const StripePkg = require('stripe');
    const stripeClient = new StripePkg(process.env.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });

    const publicAppBaseUrl = getAppBaseUrl();

    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Fast Lane Pass - ${event.name}`,
              description: `Skip the line at ${venue.name}`,
            },
            unit_amount: 1500, // $15.00
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${publicAppBaseUrl}/pass/{CHECKOUT_SESSION_ID}`,
      cancel_url: `${publicAppBaseUrl}/monroe`,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        eventId: event.id,
        userId: user.id,
        type: 'FAST_LANE',
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id }
    });

    res.status(201).json({
      success: true,
      url: session.url
    });

  } catch (error: any) {
    console.error('CRITICAL: Stripe pass creation failed:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack
    });
    res.status(500).json({ error: 'Failed to create demo pass', details: error.message });
  }
});

export default router;
