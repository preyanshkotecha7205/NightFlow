import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const monroeLat = 37.7977;
  const monroeLng = -122.4045;

  // Retrieve Monroe
  const monroe = await prisma.venue.findFirst({
    where: { name: 'Monroe SF' }
  });

  if (monroe) {
    await prisma.venue.update({
      where: { id: monroe.id },
      data: {
        latitude: monroeLat,
        longitude: monroeLng
      }
    });
    console.log(`Updated Monroe SF with coords: ${monroeLat}, ${monroeLng}`);
  } else {
    console.log("Monroe SF not found. No coordinates updated.");
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
