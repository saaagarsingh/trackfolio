import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { updateApplicationSchema } from "@/lib/validators";

export async function GET(
  _: NextRequest,
  { params }: { params: { id: string } },
) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const application = await prisma.application.findFirst({
    where: { id: params.id, userId },
    include: {
      history: {
        orderBy: { changedAt: "desc" },
      },
    },
  });

  if (!application) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(application);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.application.findFirst({
    where: { id: params.id, userId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 },
    );
  }

  const body = await request.json();
  const parsed = updateApplicationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }

  const updated = await prisma.application.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      lastContactAt:
        parsed.data.lastContactAt === null
          ? null
          : parsed.data.lastContactAt
            ? new Date(parsed.data.lastContactAt)
            : undefined,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: { id: string } },
) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.application.findFirst({
    where: { id: params.id, userId },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Application not found" },
      { status: 404 },
    );
  }

  await prisma.application.delete({
    where: { id: params.id },
  });

  return NextResponse.json({ ok: true });
}
