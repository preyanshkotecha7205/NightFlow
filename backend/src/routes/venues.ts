import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// List all venues
router.get('/', async (req, res) => {
  try {
    const venues = await prisma.venue.findMany();
    res.json(venues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new venue (would be protected by auth middleware in real app)
router.post('/', async (req, res) => {
  try {
    let { name, description, location, city, ownerId } = req.body;
    
    // MVP hack to satisfy ownerId constraint
    if (!ownerId || ownerId === 'demo-admin') {
       const firstUser = await prisma.user.findFirst();
       if (!firstUser) throw new Error("No users found to attach venue to.");
       ownerId = firstUser.id;
    }

    const venue = await prisma.venue.create({
      data: { name, description, location, city: city || location, ownerId },
    });
    res.status(201).json(venue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get venue by ID along with its events
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: { events: true },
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
