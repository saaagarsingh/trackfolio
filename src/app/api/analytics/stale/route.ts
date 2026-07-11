import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";
import { TERMINAL_STATUSES } from "@/lib/constants";

export async function GET(request: NextRequest) {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const days = Number(searchParams.get("days") ?? "10");
  const threshold = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const candidates = await prisma.application.findMany({
    where: {
      userId,
      status: {
        notIn: TERMINAL_STATUSES,
      },
    },
    orderBy: { appliedAt: "asc" },
  });

  const stale = candidates.filter((app) => {
    const mostRecent = app.lastContactAt ?? app.appliedAt;
    return mostRecent < threshold;
  });

  return NextResponse.json(stale);
}
