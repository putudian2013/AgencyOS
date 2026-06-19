import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const brief = await prisma.landingBrief.findUnique({ where: { id } });
  if (!brief) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }
  return Response.json({ brief });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  await prisma.landingBrief.delete({ where: { id } });
  return Response.json({ ok: true });
}
