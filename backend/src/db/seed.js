import bcrypt from 'bcryptjs';
import { prisma } from './database.js';

async function seed() {
  // 1. Seed Platform Super Admin (YOU)
  const superAdmin = await prisma.user.findFirst({
    where: { role: 'super_admin' },
  });

  if (!superAdmin) {
    const passwordHash = await bcrypt.hash('Super@1234', 10);
    await prisma.user.create({
      data: {
        libraryId: null,
        memberCode: 'SUPER001',
        name: 'Platform Super Admin',
        email: 'superadmin@libraryerp.in',
        passwordHash,
        role: 'super_admin',
      },
    });
    console.log('✅ Seeded Super Admin (SUPER001 / Super@1234)');
  }

  // 2. Seed Demo Library + its Admin & Rules
  let demoLibrary = await prisma.library.findUnique({
    where: { code: 'demo-library' },
  });

  if (!demoLibrary) {
    demoLibrary = await prisma.library.create({
      data: {
        name: 'Demo Central Library',
        code: 'demo-library',
        city: 'New Delhi',
        plan: 'pro',
      },
    });
    console.log('✅ Seeded Demo Library (code: demo-library)');
  }

  const rules = [
    { role: 'student', maxBooks: 3, loanDays: 14, finePerDay: 5 },
    { role: 'faculty', maxBooks: 10, loanDays: 60, finePerDay: 0 },
    { role: 'librarian', maxBooks: 10, loanDays: 30, finePerDay: 0 },
    { role: 'admin', maxBooks: 10, loanDays: 30, finePerDay: 0 },
  ];

  for (const rule of rules) {
    await prisma.circulationRule.upsert({
      where: { libraryId_role: { libraryId: demoLibrary.id, role: rule.role } },
      update: {},
      create: { ...rule, libraryId: demoLibrary.id },
    });
  }

  const demoAdmin = await prisma.user.findUnique({
    where: { libraryId_memberCode: { libraryId: demoLibrary.id, memberCode: 'ADMIN001' } },
  });

  if (!demoAdmin) {
    const passwordHash = await bcrypt.hash('Admin@1234', 10);
    await prisma.user.create({
      data: {
        libraryId: demoLibrary.id,
        memberCode: 'ADMIN001',
        name: 'Library Admin',
        email: 'admin@library.local',
        passwordHash,
        role: 'admin',
        department: 'Administration',
      },
    });
    console.log('✅ Seeded Demo Library Admin (ADMIN001 / Admin@1234)');
  }

  console.log('✅ Multi-tenant SaaS seed complete.');
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
