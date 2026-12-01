import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

const prisma = new PrismaClient();
const users = await prisma.user.count();
await prisma.$disconnect();
if (users < 4) {
  console.log('Seeding demo data...');
  execSync('node prisma/seed.js', { stdio: 'inherit' });
} else {
  console.log(`Already ${users} users - skipping seed.`);
}
