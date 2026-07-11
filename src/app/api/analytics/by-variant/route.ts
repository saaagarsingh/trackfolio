import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSessionUser } from "@/lib/session";

export async function GET() {
  const { userId, error } = await requireSessionUser();
  if (error) {
    return error;
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const grouped = await prisma.application.groupBy({
    by: ["resumeVariant"],
    where: { userId },
    _count: { _all: true },
  });

  const data = await Promise.all(
    grouped.map(async (item) => {
      const responded = await prisma.application.count({
        where: {
          userId,
          resumeVariant: item.resumeVariant,
          status: { not: "APPLIED" },
        },
      });

      return {
        resumeVariant: item.resumeVariant ?? "Unlabeled",
        total: item._count._all,
        responseRate:
          item._count._all > 0
            ? Number(((responded / item._count._all) * 100).toFixed(1))
            : 0,
      };
    }),
  );

  return NextResponse.json(data);
}
