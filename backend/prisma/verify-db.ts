import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyDatabase() {
  console.log('🔍 Verifying Supabase PostgreSQL connection...');
  await prisma.$queryRaw`SELECT 1`;
  console.log('✅ Connected to Supabase PostgreSQL!');

  const [
    subscriptions,
    organizations,
    branches,
    departments,
    services,
    users,
    counters,
    tickets,
    appointments,
  ] = await Promise.all([
    prisma.subscription.count(),
    prisma.organization.count(),
    prisma.branch.count(),
    prisma.department.count(),
    prisma.service.count(),
    prisma.user.count(),
    prisma.queueCounter.count(),
    prisma.queueTicket.count(),
    prisma.appointment.count(),
  ]);

  console.table({
    subscriptions,
    organizations,
    branches,
    departments,
    services,
    users,
    counters,
    tickets,
    appointments,
  });
}

verifyDatabase()
  .catch((err) => {
    console.error('❌ Database verification failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
