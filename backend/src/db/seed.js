import bcrypt from 'bcryptjs';
import { prisma } from './database.js';

async function seed() {
  // 1. Seed single Study Library
  let library = await prisma.library.findUnique({
    where: { code: 'main-library' },
  });

  if (!library) {
    library = await prisma.library.create({
      data: {
        name: 'LibraFlow Reading Room',
        code: 'main-library',
        city: 'New Delhi',
        phone: '+91 98765 43210',
        address: '2nd Floor, Knowledge Hub, Connaught Place, New Delhi',
        timings: '6:00 AM – 11:00 PM (Open All 7 Days)',
        totalSeats: 100,
      },
    });
    console.log('✅ Seeded LibraFlow Reading Room (main-library)');
  }

  // 2. Seed Library Admin
  const adminEmail = 'admin@library.local';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('Admin@1234', 10);
    await prisma.user.create({
      data: {
        libraryId: library.id,
        memberCode: 'ADMIN001',
        name: 'Library Admin',
        email: adminEmail,
        passwordHash,
        role: 'admin',
      },
    });
    console.log('✅ Seeded Library Admin (admin@library.local / Admin@1234)');
  }

  // 3. Seed Student Membership Plans
  const defaultPlans = [
    {
      code: 'monthly',
      name: 'Monthly Pass',
      priceInr: 999,
      durationDays: 30,
      shiftLabel: 'Full Day · 6 AM – 11 PM',
      description: 'Ideal for monthly exam prep with quiet AC seating and WiFi.',
      features: JSON.stringify([
        'Silent AC reading hall access',
        'High-speed dual-band WiFi',
        'Individual desk power socket',
        'RO drinking water & washrooms',
      ]),
      isPopular: false,
      isActive: true,
    },
    {
      code: 'quarterly',
      name: 'Quarterly Saver',
      priceInr: 2699,
      durationDays: 90,
      shiftLabel: 'Full Day · Reserved Seat',
      description: 'Save ₹300 with a fixed seat for 3 months of uninterrupted focus.',
      features: JSON.stringify([
        'Reserved fixed desk for 90 days',
        'High-speed WiFi & power backup',
        '24×7 CCTV monitored study zone',
        'Priority locker availability',
      ]),
      isPopular: true,
      isActive: true,
    },
    {
      code: 'yearly',
      name: 'Yearly Scholar',
      priceInr: 8999,
      durationDays: 365,
      shiftLabel: 'All Access · Dedicated Desk + Locker',
      description: 'Best value for UPSC, NEET, JEE, and CA aspirants.',
      features: JSON.stringify([
        'Dedicated personal desk all year',
        'Complimentary personal storage locker',
        'Full 365-day uninterrupted access',
        'Zero renewal hassle & priority support',
      ]),
      isPopular: false,
      isActive: true,
    },
  ];

  for (const plan of defaultPlans) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
    });
  }
  console.log('✅ Seeded student membership plans (monthly, quarterly, yearly)');

  // 4. Seed Demo Student
  const studentEmail = 'student@library.local';
  let demoStudent = await prisma.user.findUnique({ where: { email: studentEmail } });
  if (!demoStudent) {
    const passwordHash = await bcrypt.hash('Student@1234', 10);
    demoStudent = await prisma.user.create({
      data: {
        libraryId: library.id,
        memberCode: 'STU-101',
        name: 'Aarav Sharma',
        email: studentEmail,
        phone: '+91 98111 22334',
        passwordHash,
        role: 'student',
        seatNo: 'A-12',
        shift: 'Full Day · 6 AM – 11 PM',
      },
    });

    const monthlyPlan = await prisma.plan.findUnique({ where: { code: 'monthly' } });
    if (monthlyPlan) {
      const now = new Date();
      const endsAt = new Date(now.getTime() + monthlyPlan.durationDays * 86400000);
      await prisma.studentSubscription.create({
        data: {
          libraryId: library.id,
          userId: demoStudent.id,
          planId: monthlyPlan.id,
          planName: monthlyPlan.name,
          amount: monthlyPlan.priceInr,
          startsAt: now,
          endsAt,
          status: 'active',
          paymentMode: 'upi',
          receiptNo: `RCPT-SEED-${Date.now()}`,
        },
      });
    }
    console.log('✅ Seeded Demo Student (student@library.local / Student@1234)');
  }

  console.log('✅ Study Library seed complete.');
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
