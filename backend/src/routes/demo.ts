import { Router } from 'express';
import { PrismaClient, LineSkipStatus } from '@prisma/client';
import { randomUUID } from 'crypto';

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

    // 3. Ensure "Tonight at Monroe" Event exists
    let event = await prisma.event.findFirst({
      where: { venueId: venue.id, name: 'Tonight at Monroe' }
    });

    const tonight = new Date();
    tonight.setHours(22, 0, 0, 0);

    if (!event) {
      event = await prisma.event.create({
        data: {
          venueId: venue.id,
          name: 'Tonight at Monroe',
          date: tonight,
          description: 'Live performance and premium cocktails.',
          city: 'San Francisco',
          neighborhood: 'North Beach',
          waitTimeMinutes: 45,
          fastLanePrice: 20,
          fastLaneCapacity: 100,
          slug: 'monroe-tonight-' + Date.now()
        }
      });
    }

    // 4. Create the Fast Lane Pass instantly
    const passId = randomUUID();
    const qrCodeData = `nightflow-demo-pass:${passId}`;

    const pass = await prisma.lineSkipPass.create({
      data: {
        id: passId,
        userId: user.id,
        eventId: event.id,
        venueId: venue.id,
        price: 0, // Demo is free
        status: LineSkipStatus.ACTIVE,
        qrCode: qrCodeData,
        createdAt: new Date()
      }
    });

    res.status(201).json({
      success: true,
      passId: pass.id,
      qrCodeData: pass.qrCode,
      venueName: venue.name,
      eventName: event.name
    });

  } catch (error: any) {
    console.error('CRITICAL: Demo pass creation failed:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack
    });
    res.status(500).json({ error: 'Failed to create demo pass', details: error.message });
  }
});

export default router;
