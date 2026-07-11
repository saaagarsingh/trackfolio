import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { updateStatusSchema } from "@/lib/validators";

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
  const parsed = updateStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }

  if (existing.status === parsed.data.status) {
    return NextResponse.json(existing);
  }

  const [, updated] = await prisma.$transaction([
    prisma.statusEvent.create({
      data: {
        applicationId: existing.id,
        fromStatus: existing.status,
        toStatus: parsed.data.status,
      },
    }),
    prisma.application.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        lastContactAt: new Date(),
      },
    }),
  ]);

  return NextResponse.json(updated);
}
