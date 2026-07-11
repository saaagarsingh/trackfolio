import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { createApplicationSchema } from "@/lib/validators";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const source = searchParams.get("source");
  const applyType = searchParams.get("applyType");
  const q = searchParams.get("q");

  const where: Prisma.ApplicationWhereInput = { userId };

  if (status) {
    where.status = status as any;
  }

  if (source) {
    where.source = source as any;
  }

  if (applyType) {
    where.applyType = applyType as any;
  }

  if (q?.trim()) {
    where.OR = [
      { company: { contains: q, mode: "insensitive" } },
      { role: { contains: q, mode: "insensitive" } },
    ];
  }

  const applications = await prisma.application.findMany({
    where,
    orderBy: { appliedAt: "desc" },
  });

  return NextResponse.json(applications);
}

export async function POST(request: NextRequest) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createApplicationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }

  const application = await prisma.application.create({
    data: {
      userId,
      company: parsed.data.company,
      role: parsed.data.role,
      jobUrl: parsed.data.jobUrl,
      source: parsed.data.source,
      applyType: parsed.data.applyType,
      resumeVariant: parsed.data.resumeVariant,
      notes: parsed.data.notes,
      appliedAt: parsed.data.appliedAt
        ? new Date(parsed.data.appliedAt)
        : undefined,
    },
  });

  return NextResponse.json(application, { status: 201 });
}
