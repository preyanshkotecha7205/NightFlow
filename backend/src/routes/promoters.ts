import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';

const router = Router();
const prisma = new PrismaClient();

// Generate a Promoter Link for an event
router.post('/links', async (req, res) => {
  try {
    const { eventId, userId } = req.body; // In reality, userId comes from JWT
    
    // 1. Ensure user is registered as a Promoter
    let promoter = await prisma.promoter.findUnique({ where: { userId } });
    
    if (!promoter) {
        promoter = await prisma.promoter.create({
           data: { userId, commissionRate: 0.15 } // 15% intro commission rate
        });
    }

    // 2. Check if link already exists for this event
    let link = await prisma.promoterLink.findFirst({
        where: { promoterId: promoter.id, eventId }
    });

    if (!link) {
        // 3. Generate unique short char refCode
        const refCode = randomBytes(4).toString('hex').toUpperCase(); 
        
        link = await prisma.promoterLink.create({
            data: {
                promoterId: promoter.id,
                eventId,
                refCode
            }
        });
    }

    res.status(201).json({
        id: link.id,
        refCode: link.refCode,
        shareUrl: `https://nightflow.app/events/${eventId}?ref=${link.refCode}`
    });
  } catch (error) {
    console.error('Promoter link generation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get promoter dashboard stats (sales, commissions)
router.get('/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const promoter = await prisma.promoter.findUnique({ where: { userId } });
    
    if (!promoter) {
       return res.status(404).json({ error: 'Promoter profile not found' });
    }

    // Get all sales for this promoter
    const sales = await prisma.promoterSale.findMany({
        where: { promoterLink: { promoterId: promoter.id } },
        include: { order: true }
    });

    const totalRevenueDriven = sales.reduce((acc, sale) => acc + (sale.order?.totalAmount || 0), 0);
    const totalCommissions = sales.reduce((acc, sale) => acc + sale.commissionAmount, 0);

    res.json({
        totalSales: sales.length,
        totalRevenueDriven,
        totalCommissions
    });

  } catch (error) {
    console.error('Promoter stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
