import bcrypt from 'bcryptjs';
import { prisma } from './database.js';

async function seed() {
  const rules = [
    { role: 'student', maxBooks: 3, loanDays: 14, finePerDay: 5 },
    { role: 'faculty', maxBooks: 10, loanDays: 60, finePerDay: 0 },
    { role: 'librarian', maxBooks: 10, loanDays: 30, finePerDay: 0 },
    { role: 'admin', maxBooks: 10, loanDays: 30, finePerDay: 0 },
  ];

  for (const rule of rules) {
    await prisma.circulationRule.upsert({
      where: { role: rule.role },
      update: {},
      create: rule,
    });
  }

  const adminExists = await prisma.user.findUnique({
    where: { memberCode: 'ADMIN001' },
  });

  if (!adminExists) {
    const passwordHash = await bcrypt.hash('Admin@1234', 10);
    await prisma.user.create({
      data: {
        memberCode: 'ADMIN001',
        name: 'Library Admin',
        email: 'admin@library.local',
        passwordHash,
        role: 'admin',
        department: 'Administration',
      },
    });
    console.log('✅ Seeded default admin (ADMIN001 / Admin@1234)');
  }

  console.log('✅ Seed complete.');
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());