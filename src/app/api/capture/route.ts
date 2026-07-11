import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { captureSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json({ error: "Missing API token" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { apiToken: token } });
  if (!user) {
    return NextResponse.json({ error: "Invalid API token" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = captureSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 },
    );
  }

  const application = await prisma.application.create({
    data: {
      userId: user.id,
      company: parsed.data.company,
      role: parsed.data.role,
      jobUrl: parsed.data.jobUrl,
      source: parsed.data.source,
      applyType: parsed.data.applyType,
      resumeVariant: parsed.data.resumeVariant,
      notes: parsed.data.notes,
    },
  });

  return NextResponse.json(application, { status: 201 });
}
