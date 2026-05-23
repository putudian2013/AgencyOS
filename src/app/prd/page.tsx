"use client";

import { useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/Markdown";

type Role = "user" | "assistant";
interface ChatMessage {
  role: Role;
  content: string;
}
interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export default function PrdStudio() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  // Auto-scroll only when the user is already near the bottom. If they scroll
  // up to read while the PRD streams, we stop yanking them back down.
  const atBottomRef = useRef(true);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    atBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const loadConversations = async () => {
    const res = await fetch("/api/conversations");
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (atBottomRef.current) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }
  }, [messages]);

  const newChat = () => {
    setMessages([]);
    setConversationId(null);
    setInput("");
  };

  const openConversation = async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setConversationId(id);
    setMessages(
      data.conversation.messages.map((m: ChatMessage) => ({
        role: m.role,
        content: m.content,
      })),
    );
  };

  const send = async () => {
    const text = input.trim();
    if (!text || streaming) return;

    setInput("");
    setStreaming(true);
    // A fresh send should snap to the newest message.
    atBottomRef.current = true;
    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: "" },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Request failed (${res.status})`);
      }

      const newId = res.headers.get("x-conversation-id");
      if (newId) setConversationId(newId);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content: next[next.length - 1].content + chunk,
          };
          return next;
        });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content: `⚠️ ${msg}`,
        };
        return next;
      });
    } finally {
      setStreaming(false);
      loadConversations();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex h-full">
      {/* Briefs sub-sidebar (this module's own list) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-black/10 bg-black/[0.02] p-3 sm:flex">
        <button
          onClick={newChat}
          className="mb-3 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-medium hover:bg-black/[0.04]"
        >
          + New brief
        </button>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => openConversation(c.id)}
              className={`mb-1 block w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-black/[0.05] ${
                c.id === conversationId ? "bg-black/[0.06] font-medium" : ""
              }`}
              title={c.title}
            >
              {c.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Chat */}
      <main className="flex flex-1 flex-col">
        <header className="border-b border-black/10 px-6 py-3">
          <h1 className="text-sm font-semibold tracking-tight">PRD Studio</h1>
        </header>

        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="flex-1 overflow-y-auto px-4 py-6"
        >
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.length === 0 && (
              <div className="mt-24 text-center text-black/40">
                <p className="text-lg font-medium text-black/60">
                  Describe the brief or idea.
                </p>
                <p className="mt-1 text-sm">
                  I&apos;ll ask a few questions, then draft a structured PRD.
                </p>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-black/[0.06] px-4 py-2.5 text-[15px]">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex justify-start">
                  <div className="w-full max-w-none rounded-2xl bg-white px-5 py-4 text-[15px] shadow-sm ring-1 ring-black/5">
                    {m.content ? (
                      <Markdown content={m.content} />
                    ) : (
                      <span className="text-black/40">Thinking…</span>
                    )}
                  </div>
                </div>
              ),
            )}
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-black/10 px-4 py-3">
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="Paste a brief or describe the idea…"
              className="max-h-40 flex-1 resize-none rounded-xl border border-black/15 bg-white px-4 py-3 text-[15px] outline-none focus:border-black/30"
            />
            <button
              onClick={send}
              disabled={streaming || !input.trim()}
              className="rounded-xl bg-[#c2552d] px-4 py-3 text-sm font-medium text-white disabled:opacity-40"
            >
              {streaming ? "…" : "Send"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
