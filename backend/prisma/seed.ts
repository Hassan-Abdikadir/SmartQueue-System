import bcrypt from 'bcryptjs';
import {
  AppointmentStatus,
  CounterStatus,
  PrismaClient,
  SubscriptionTier,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding SmartQueue database...');

  // 1. Subscription Plans
  const plans = [
    {
      name: 'Free',
      tier: SubscriptionTier.FREE,
      monthlyPrice: 0,
      yearlyPrice: 0,
      maxBranches: 1,
      maxStaff: 3,
      maxServices: 5,
      features: ['Basic digital queue', 'Live display screen', 'Up to 100 tickets/day'],
    },
    {
      name: 'Starter',
      tier: SubscriptionTier.STARTER,
      monthlyPrice: 49,
      yearlyPrice: 490,
      maxBranches: 2,
      maxStaff: 15,
      maxServices: 15,
      features: ['Online appointments', 'Basic reports', 'Email & in-app notifications'],
    },
    {
      name: 'Professional',
      tier: SubscriptionTier.PROFESSIONAL,
      monthlyPrice: 129,
      yearlyPrice: 1290,
      maxBranches: 10,
      maxStaff: 60,
      maxServices: 50,
      features: ['Multiple branches', 'Advanced analytics & CSV export', 'Priority queues'],
    },
    {
      name: 'Enterprise',
      tier: SubscriptionTier.ENTERPRISE,
      monthlyPrice: 299,
      yearlyPrice: 2990,
      maxBranches: 100,
      maxStaff: 500,
      maxServices: 500,
      features: ['Unlimited scale', 'Custom branding', 'SMS & WhatsApp integration', 'SLA support'],
    },
  ];

  const createdPlans: Record<SubscriptionTier, { id: string }> = {} as any;
  for (const p of plans) {
    createdPlans[p.tier] = await prisma.subscription.upsert({
      where: { tier: p.tier },
      update: p,
      create: p,
    });
  }

  // 2. Demo Organizations
  const hospital = await prisma.organization.upsert({
    where: { slug: 'banadir-specialist-hospital' },
    update: {},
    create: {
      name: 'Banadir Specialist Hospital',
      slug: 'banadir-specialist-hospital',
      industry: 'Healthcare',
      email: 'info@banadirhospital.so',
      phone: '+252 61 500 1000',
      address: 'KM4, Mogadishu, Somalia',
      primaryColor: '#5900E8',
      subscriptionId: createdPlans[SubscriptionTier.PROFESSIONAL].id,
    },
  });

  const bank = await prisma.organization.upsert({
    where: { slug: 'premier-somali-bank' },
    update: {},
    create: {
      name: 'Premier Somali Bank',
      slug: 'premier-somali-bank',
      industry: 'Banking & Finance',
      email: 'support@premiersomalibank.so',
      phone: '+252 61 500 2000',
      address: 'Maka Al-Mukarama Rd, Mogadishu',
      primaryColor: '#FF6500',
      subscriptionId: createdPlans[SubscriptionTier.ENTERPRISE].id,
    },
  });

  // 3. Branches
  const hospitalBranch = await prisma.branch.upsert({
    where: { organizationId_code: { organizationId: hospital.id, code: 'BSH-HQ' } },
    update: {},
    create: {
      organizationId: hospital.id,
      name: 'Main Hospital Branch (KM4)',
      code: 'BSH-HQ',
      address: 'KM4 Junction, Mogadishu',
      phone: '+252 61 500 1001',
      openTime: '08:00',
      closeTime: '18:00',
    },
  });

  const bankBranch = await prisma.branch.upsert({
    where: { organizationId_code: { organizationId: bank.id, code: 'PSB-HQ' } },
    update: {},
    create: {
      organizationId: bank.id,
      name: 'Headquarters Branch',
      code: 'PSB-HQ',
      address: 'Maka Al-Mukarama Rd, Mogadishu',
      phone: '+252 61 500 2001',
      openTime: '08:00',
      closeTime: '16:00',
    },
  });

  // 4. Departments & Services
  const outpatientDept = await prisma.department.create({
    data: {
      branchId: hospitalBranch.id,
      name: 'Outpatient Clinic',
      description: 'General consultations and specialist triage',
    },
  });

  const diagnosticsDept = await prisma.department.create({
    data: {
      branchId: hospitalBranch.id,
      name: 'Diagnostics & Pharmacy',
      description: 'Laboratory tests and prescription pickup',
    },
  });

  const retailBankDept = await prisma.department.create({
    data: {
      branchId: bankBranch.id,
      name: 'Retail Banking',
      description: 'Deposits, withdrawals, account opening and loans',
    },
  });

  const genConsult = await prisma.service.upsert({
    where: { departmentId_prefix: { departmentId: outpatientDept.id, prefix: 'A' } },
    update: {},
    create: {
      departmentId: outpatientDept.id,
      name: 'General Consultation',
      description: 'Doctor consultation and medical checkup',
      prefix: 'A',
      avgServiceMinutes: 12,
    },
  });

  await prisma.service.upsert({
    where: { departmentId_prefix: { departmentId: diagnosticsDept.id, prefix: 'B' } },
    update: {},
    create: {
      departmentId: diagnosticsDept.id,
      name: 'Lab & Diagnostics',
      description: 'Blood work and diagnostic tests',
      prefix: 'B',
      avgServiceMinutes: 15,
    },
  });

  await prisma.service.upsert({
    where: { departmentId_prefix: { departmentId: diagnosticsDept.id, prefix: 'C' } },
    update: {},
    create: {
      departmentId: diagnosticsDept.id,
      name: 'Pharmacy Pickup',
      description: 'Prescription fulfillment',
      prefix: 'C',
      avgServiceMinutes: 5,
    },
  });

  await prisma.service.upsert({
    where: { departmentId_prefix: { departmentId: retailBankDept.id, prefix: 'T' } },
    update: {},
    create: {
      departmentId: retailBankDept.id,
      name: 'Teller & Cash Services',
      description: 'Deposits, withdrawals and transfers',
      prefix: 'T',
      avgServiceMinutes: 6,
    },
  });

  // 5. Demo Users for All Roles (Password: Password123!)
  const passwordHash = await bcrypt.hash('Password123!', 10);

  await prisma.user.upsert({
    where: { email: 'superadmin@smartqueue.io' },
    update: {},
    create: {
      email: 'superadmin@smartqueue.io',
      passwordHash,
      fullName: 'Hassan Abdikadir',
      phone: '+252 61 500 0000',
      role: UserRole.SUPER_ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@banadirhospital.so' },
    update: {},
    create: {
      organizationId: hospital.id,
      email: 'admin@banadirhospital.so',
      passwordHash,
      fullName: 'Dr. Amina Warsame',
      phone: '+252 61 500 1010',
      role: UserRole.ORG_ADMIN,
    },
  });

  const staffUser = await prisma.user.upsert({
    where: { email: 'staff@banadirhospital.so' },
    update: {},
    create: {
      organizationId: hospital.id,
      email: 'staff@banadirhospital.so',
      passwordHash,
      fullName: 'Dr. Mohamed Farah',
      phone: '+252 61 500 1020',
      role: UserRole.STAFF,
      employee: {
        create: {
          branchId: hospitalBranch.id,
          departmentId: outpatientDept.id,
          jobTitle: 'General Practitioner',
        },
      },
    },
    include: { employee: true },
  });

  await prisma.user.upsert({
    where: { email: 'reception@banadirhospital.so' },
    update: {},
    create: {
      organizationId: hospital.id,
      email: 'reception@banadirhospital.so',
      passwordHash,
      fullName: 'Fartun Ali',
      phone: '+252 61 500 1030',
      role: UserRole.RECEPTIONIST,
      employee: {
        create: {
          branchId: hospitalBranch.id,
          departmentId: outpatientDept.id,
          jobTitle: 'Front Desk Receptionist',
        },
      },
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@smartqueue.io' },
    update: {},
    create: {
      email: 'customer@smartqueue.io',
      passwordHash,
      fullName: 'Abdirahman Nur',
      phone: '+252 61 555 8899',
      role: UserRole.CUSTOMER,
      customer: {
        create: {
          fullName: 'Abdirahman Nur',
          email: 'customer@smartqueue.io',
          phone: '+252 61 555 8899',
        },
      },
    },
    include: { customer: true },
  });

  // 6. Counters for Hospital Branch
  const counter1 = await prisma.queueCounter.upsert({
    where: { branchId_number: { branchId: hospitalBranch.id, number: 1 } },
    update: {},
    create: {
      branchId: hospitalBranch.id,
      name: 'Counter 01',
      number: 1,
      status: CounterStatus.ONLINE,
    },
  });

  await prisma.queueCounter.upsert({
    where: { branchId_number: { branchId: hospitalBranch.id, number: 2 } },
    update: {},
    create: {
      branchId: hospitalBranch.id,
      name: 'Counter 02',
      number: 2,
      status: CounterStatus.ONLINE,
    },
  });

  const counter3 = await prisma.queueCounter.upsert({
    where: { branchId_number: { branchId: hospitalBranch.id, number: 3 } },
    update: {},
    create: {
      branchId: hospitalBranch.id,
      name: 'Counter 03',
      number: 3,
      status: CounterStatus.ONLINE,
      currentEmployeeId: staffUser.employee?.id ?? null,
    },
  });

  // 7. Today's Live Queue Session & Demo Tickets (A-024..A-028)
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const session = await prisma.queueSession.upsert({
    where: {
      branchId_serviceId_sessionDate: {
        branchId: hospitalBranch.id,
        serviceId: genConsult.id,
        sessionDate: today,
      },
    },
    update: { lastTicketSeq: 28 },
    create: {
      branchId: hospitalBranch.id,
      serviceId: genConsult.id,
      sessionDate: today,
      lastTicketSeq: 28,
      isOpen: true,
    },
  });

  const demoTickets = [
    {
      ticketNumber: 'A-024',
      sequenceNum: 24,
      customerName: 'Halima Omar',
      status: TicketStatus.COMPLETED,
      counterId: counter1.id,
      servedById: staffUser.employee?.id ?? null,
      calledAt: new Date(Date.now() - 25 * 60000),
      servingStartedAt: new Date(Date.now() - 22 * 60000),
      completedAt: new Date(Date.now() - 10 * 60000),
    },
    {
      ticketNumber: 'A-025',
      sequenceNum: 25,
      customerName: 'Abdirahman Nur',
      customerId: customerUser.customer?.id ?? null,
      status: TicketStatus.SERVING,
      counterId: counter3.id,
      servedById: staffUser.employee?.id ?? null,
      calledAt: new Date(Date.now() - 6 * 60000),
      servingStartedAt: new Date(Date.now() - 4 * 60000),
    },
    {
      ticketNumber: 'A-026',
      sequenceNum: 26,
      customerName: 'Khadija Hassan',
      status: TicketStatus.WAITING,
      priority: TicketPriority.NORMAL,
      priorityWeight: 0,
    },
    {
      ticketNumber: 'A-027',
      sequenceNum: 27,
      customerName: 'Yusuf Ibrahim',
      status: TicketStatus.WAITING,
      priority: TicketPriority.ELDERLY,
      priorityWeight: 30,
    },
    {
      ticketNumber: 'A-028',
      sequenceNum: 28,
      customerName: 'Sahra Mohamud',
      status: TicketStatus.WAITING,
      priority: TicketPriority.NORMAL,
      priorityWeight: 0,
    },
  ];

  for (const t of demoTickets) {
    await prisma.queueTicket.upsert({
      where: {
        queueSessionId_ticketNumber: {
          queueSessionId: session.id,
          ticketNumber: t.ticketNumber,
        },
      },
      update: {},
      create: {
        queueSessionId: session.id,
        serviceId: genConsult.id,
        ...t,
      },
    });
  }

  // 8. Sample Appointment
  if (customerUser.customer) {
    await prisma.appointment.upsert({
      where: { bookingCode: 'APT-202601' },
      update: {},
      create: {
        branchId: hospitalBranch.id,
        serviceId: genConsult.id,
        customerId: customerUser.customer.id,
        bookingCode: 'APT-202601',
        appointmentDate: today,
        startTime: '14:00',
        endTime: '14:30',
        status: AppointmentStatus.CONFIRMED,
        notes: 'Follow-up general consultation',
      },
    });
  }

  console.log('✅ SmartQueue seed completed successfully!');
  console.log('Demo Accounts (Password: Password123!):');
  console.log('  - Super Admin:  superadmin@smartqueue.io');
  console.log('  - Org Admin:    admin@banadirhospital.so');
  console.log('  - Staff Agent:  staff@banadirhospital.so');
  console.log('  - Receptionist: reception@banadirhospital.so');
  console.log('  - Customer:     customer@smartqueue.io');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
