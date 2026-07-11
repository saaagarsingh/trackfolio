import bcrypt from "bcryptjs";
import { PrismaClient, Source, ApplyType, Status } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@trackfolio.dev";
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo User",
      passwordHash,
    },
  });

  const existing = await prisma.application.count({
    where: { userId: user.id },
  });
  if (existing > 0) {
    console.log("Seed skipped: applications already exist for demo user.");
    return;
  }

  const entries = [
    {
      company: "Acme Labs",
      role: "Backend Engineer",
      source: Source.LINKEDIN,
      applyType: ApplyType.TARGETED,
      status: Status.APPLIED,
      resumeVariant: "Backend-v3",
      appliedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
    },
    {
      company: "Blue Orbit",
      role: "Full Stack Engineer",
      source: Source.NAUKRI,
      applyType: ApplyType.COLD,
      status: Status.PHONE_SCREEN,
      resumeVariant: "General-v2",
      appliedAt: new Date(Date.now() - 12 * 24 * 3600 * 1000),
      lastContactAt: new Date(Date.now() - 4 * 24 * 3600 * 1000),
    },
    {
      company: "Delta Systems",
      role: "Platform Engineer",
      source: Source.INDEED,
      applyType: ApplyType.REFERRAL,
      status: Status.OA_ASSESSMENT,
      resumeVariant: "Backend-v3",
      appliedAt: new Date(Date.now() - 8 * 24 * 3600 * 1000),
      lastContactAt: new Date(Date.now() - 7 * 24 * 3600 * 1000),
    },
    {
      company: "Nova Compute",
      role: "Software Engineer",
      source: Source.COMPANY_SITE,
      applyType: ApplyType.TARGETED,
      status: Status.REJECTED,
      resumeVariant: "General-v2",
      appliedAt: new Date(Date.now() - 20 * 24 * 3600 * 1000),
      lastContactAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
    },
  ];

  for (const item of entries) {
    const app = await prisma.application.create({
      data: {
        userId: user.id,
        company: item.company,
        role: item.role,
        source: item.source,
        applyType: item.applyType,
        status: item.status,
        resumeVariant: item.resumeVariant,
        appliedAt: item.appliedAt,
        lastContactAt: item.lastContactAt,
        notes: "Seeded demo record",
      },
    });

    await prisma.statusEvent.create({
      data: {
        applicationId: app.id,
        fromStatus: null,
        toStatus: item.status,
      },
    });
  }

  console.log("Seed complete.");
  console.log("Demo credentials: demo@trackfolio.dev / password123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
