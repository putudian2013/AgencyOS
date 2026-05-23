import { NextRequest } from "next/server";
import type { Content } from "@google/genai";
import {
  genai,
  PRD_MODEL,
  PRD_MAX_TOKENS,
  PRD_SYSTEM_PROMPT,
} from "@/lib/llm";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
// PRD generation can run long; don't let the platform cut it short.
export const maxDuration = 300;

interface ChatBody {
  message: string;
  conversationId?: string;
}

export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: "GEMINI_API_KEY is not set on the server." },
      { status: 500 },
    );
  }

  let body: ChatBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) {
    return Response.json({ error: "message is required." }, { status: 400 });
  }

  // 1. Ensure a conversation exists. New conversations are titled from the
  //    first ~60 chars of the brief.
  const conversation = body.conversationId
    ? await prisma.conversation.findUnique({
        where: { id: body.conversationId },
      })
    : await prisma.conversation.create({
        data: { title: message.slice(0, 60) },
      });

  if (!conversation) {
    return Response.json(
      { error: "Conversation not found." },
      { status: 404 },
    );
  }

  // 2. Persist the user's message.
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content: message,
    },
  });

  // 3. Load full history (already includes the message we just saved) as
  //    Gemini `contents`. The API is stateless — send it all. Gemini uses
  //    the role "model" for the assistant side.
  const history = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
  });

  const contents: Content[] = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      try {
        const llmStream = await genai.models.generateContentStream({
          model: PRD_MODEL,
          contents,
          config: {
            systemInstruction: PRD_SYSTEM_PROMPT,
            maxOutputTokens: PRD_MAX_TOKENS,
          },
        });

        for await (const chunk of llmStream) {
          const text = chunk.text;
          if (text) {
            full += text;
            controller.enqueue(encoder.encode(text));
          }
        }

        // 4. Persist the assistant message + a PRD artifact version.
        if (full.trim()) {
          await prisma.message.create({
            data: {
              conversationId: conversation.id,
              role: "assistant",
              content: full,
            },
          });

          const priorVersions = await prisma.prd.count({
            where: { conversationId: conversation.id },
          });
          await prisma.prd.create({
            data: {
              conversationId: conversation.id,
              title: conversation.title,
              content: full,
              version: priorVersions + 1,
            },
          });
        }

        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { updatedAt: new Date() },
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Unknown streaming error.";
        controller.enqueue(encoder.encode(`\n\n[error: ${msg}]`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      // Lets the client learn the (possibly new) conversation id.
      "x-conversation-id": conversation.id,
    },
  });
}
