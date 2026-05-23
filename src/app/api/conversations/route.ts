import { prisma } from "@/lib/db";

export const runtime = "nodejs";

// List all conversations, most recently updated first (for the sidebar).
export async function GET() {
  const conversations = await prisma.conversation.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
  });
  return Response.json({ conversations });
}
