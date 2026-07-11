import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { STATUS_ORDER } from "@/lib/constants";

export async function GET() {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const grouped = await prisma.application.groupBy({
    by: ["status"],
    where: { userId },
    _count: { _all: true },
  });

  const data = STATUS_ORDER.map((status) => ({
    status,
    count: grouped.find((row) => row.status === status)?._count._all ?? 0,
  }));

  return NextResponse.json(data);
}
