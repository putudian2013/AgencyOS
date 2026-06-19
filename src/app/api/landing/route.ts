import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { buildBrief, type LandingSection } from "@/lib/landingBrief";

export const runtime = "nodejs";

// List saved landing briefs (sidebar).
export async function GET() {
  const briefs = await prisma.landingBrief.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
  });
  return Response.json({ briefs });
}

interface CreateBody {
  title: string;
  pageUrl: string;
  sections: LandingSection[];
}

// Render the brief from inputs and persist it.
export async function POST(req: NextRequest) {
  let body: CreateBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = body.title?.trim();
  if (!title) {
    return Response.json({ error: "title is required." }, { status: 400 });
  }
  const sections = Array.isArray(body.sections) ? body.sections : [];
  if (sections.length === 0) {
    return Response.json(
      { error: "at least one section is required." },
      { status: 400 },
    );
  }

  // Normalize section shape to avoid storing junk.
  const clean: LandingSection[] = sections.map((s) => ({
    name: String(s?.name ?? ""),
    url: String(s?.url ?? ""),
    notes: String(s?.notes ?? ""),
  }));

  const pageUrl = String(body.pageUrl ?? "");
  const brief = buildBrief(title, pageUrl, clean);

  const saved = await prisma.landingBrief.create({
    data: {
      title,
      pageUrl,
      sections: clean as unknown as Prisma.InputJsonValue,
      brief,
    },
  });

  return Response.json({ brief: saved });
}
