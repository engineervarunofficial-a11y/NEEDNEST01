// Seeds demo data ONLY when the database has no users yet (safe to run on every deploy).
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
try {
  const users = await prisma.user.count();
  if (users === 0) {
    console.log('Empty database detected - seeding demo data...');
    await import('./seed.js');
  } else {
    console.log(`Database already has ${users} users - skipping seed.`);
  }
} finally {
  await prisma.$disconnect();
}
