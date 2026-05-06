import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function monthBounds(now: Date) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
  return { start, end };
}

async function main() {
  const now = new Date();
  const { start, end } = monthBounds(now);

  const events = await prisma.event.findMany({
    where: {
      date: {
        gte: start,
        lt: end,
      },
    },
    include: {
      venue: true,
      ticketTiers: true,
    },
    orderBy: {
      date: 'asc',
    },
  });

  const withImages = events.filter((event) => Boolean(event.imageUrl)).length;

  console.log(`\n📅 Neon month sync check for ${start.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`);
  console.log(`✅ ${events.length} event(s) found`);
  console.log(`🖼️  ${withImages} event(s) have artwork`);

  for (const event of events) {
    const when = new Date(event.date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'America/Los_Angeles',
    });

    console.log(
      `- ${when} | ${event.name} @ ${event.venue?.name || 'Unknown Venue'} | tiers: ${event.ticketTiers.length} | image: ${event.imageUrl ? 'yes' : 'no'}`,
    );
  }
}

main()
  .catch((error) => {
    console.error('verify:month-events failed');
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
