import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireRole, type AuthedRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();

const ownerWhereClause = (req: AuthedRequest) => {
  if (req.auth?.role === Role.ADMIN) {
    return {};
  }

  return { ownerId: req.auth?.userId };
};

router.get('/', async (_req, res) => {
  try {
    const venues = await prisma.venue.findMany({
      where: { approved: true },
      orderBy: { name: 'asc' },
    });
    res.json(venues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/mine', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const venues = await prisma.venue.findMany({
      where: ownerWhereClause(req),
      orderBy: { name: 'asc' },
    });
    res.json(venues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requireRole('VENUE_OWNER', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const { name, description, location, city, state, ownerId } = req.body;

    if (!name || !location) {
      return res.status(400).json({ error: 'Venue name and location are required' });
    }

    const venue = await prisma.venue.create({
      data: {
        name: String(name).trim(),
        description: typeof description === 'string' ? description.trim() : undefined,
        location: String(location).trim(),
        city: typeof city === 'string' && city.trim() ? city.trim() : String(location).trim(),
        state: typeof state === 'string' && state.trim() ? state.trim() : undefined,
        ownerId,
        approved: req.auth?.role === Role.ADMIN,
      },
    });

    res.status(201).json(venue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        events: {
          orderBy: { date: 'asc' },
        },
      },
    });

    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }

    res.json(venue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
