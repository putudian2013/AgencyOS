"use client";

import { useEffect, useState } from "react";
import { Markdown } from "@/components/Markdown";
import type { LandingSection } from "@/lib/landingBrief";

interface BriefSummary {
  id: string;
  title: string;
  updatedAt: string;
}

// Named step indices — keep all step logic readable and reorder-safe.
const STEP = {
  TITLE: 0,
  PAGE: 1,
  COUNT: 2,
  DETAILS: 3,
  CONFIRM: 4,
  BRIEF: 5,
} as const;
const STEP_LABELS = [
  "Title",
  "Design",
  "Sections",
  "Details",
  "Confirm",
  "Brief",
];
const LAST_STEP = STEP.BRIEF;

const emptySection = (): LandingSection => ({ name: "", url: "", notes: "" });

export default function LandingBuilder() {
  const [step, setStep] = useState<number>(STEP.TITLE);
  const [title, setTitle] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [count, setCount] = useState(3);
  const [sections, setSections] = useState<LandingSection[]>([]);
  const [brief, setBrief] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [briefs, setBriefs] = useState<BriefSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const loadBriefs = async () => {
    const res = await fetch("/api/landing");
    if (res.ok) setBriefs((await res.json()).briefs);
  };
  useEffect(() => {
    loadBriefs();
  }, []);

  const reset = () => {
    setStep(STEP.TITLE);
    setTitle("");
    setPageUrl("");
    setCount(3);
    setSections([]);
    setBrief("");
    setError("");
    setActiveId(null);
  };

  const openBrief = async (id: string) => {
    const res = await fetch(`/api/landing/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    const b = data.brief;
    setActiveId(id);
    setTitle(b.title);
    setPageUrl(b.pageUrl ?? "");
    setSections(b.sections as LandingSection[]);
    setCount((b.sections as LandingSection[]).length);
    setBrief(b.brief);
    setStep(STEP.BRIEF);
  };

  // Build the section rows when entering the details step from the count step.
  const enterDetails = () => {
    setSections((prev) => {
      const next = [...prev];
      while (next.length < count) next.push(emptySection());
      next.length = count;
      return next;
    });
    setStep(STEP.DETAILS);
  };

  const updateSection = (i: number, patch: Partial<LandingSection>) => {
    setSections((prev) =>
      prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    );
  };
  const addSection = () => setSections((prev) => [...prev, emptySection()]);
  const removeSection = (i: number) =>
    setSections((prev) => prev.filter((_, idx) => idx !== i));

  const generate = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/landing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, pageUrl, sections }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `Failed (${res.status})`);
      }
      const data = await res.json();
      setBrief(data.brief.brief);
      setActiveId(data.brief.id);
      setStep(STEP.BRIEF);
      loadBriefs();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const copyBrief = async () => {
    await navigator.clipboard.writeText(brief);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const downloadBrief = () => {
    const blob = new Blob([brief], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "brief.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Per-step guards for the Next button.
  const canNext =
    (step === STEP.TITLE && title.trim().length > 0) ||
    step === STEP.PAGE ||
    (step === STEP.COUNT && count >= 1 && count <= 30) ||
    (step === STEP.DETAILS && sections.length > 0) ||
    step === STEP.CONFIRM;

  // The primary action for the current step (same as the footer button).
  const primaryAction = () => {
    if (step === STEP.BRIEF || saving) return;
    if (step === STEP.CONFIRM) {
      generate();
      return;
    }
    if (!canNext) return;
    if (step === STEP.COUNT) enterDetails();
    else setStep((s) => s + 1);
  };

  // Enter advances the wizard (Shift+Enter stays free for multi-line use).
  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    if ((e.target as HTMLElement).tagName === "TEXTAREA") return;
    e.preventDefault();
    primaryAction();
  };

  return (
    <div className="flex h-full">
      {/* Saved briefs */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-black/10 bg-black/[0.02] p-3 sm:flex">
        <button
          onClick={reset}
          className="mb-3 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-medium hover:bg-black/[0.04]"
        >
          + New landing brief
        </button>
        <div className="flex-1 overflow-y-auto">
          {briefs.map((b) => (
            <button
              key={b.id}
              onClick={() => openBrief(b.id)}
              className={`mb-1 block w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-black/[0.05] ${
                b.id === activeId ? "bg-black/[0.06] font-medium" : ""
              }`}
              title={b.title}
            >
              {b.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Wizard */}
      <main className="flex flex-1 flex-col overflow-hidden">
        <header className="border-b border-black/10 px-6 py-3">
          <h1 className="text-sm font-semibold tracking-tight">
            Landing Page Builder
          </h1>
        </header>

        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-2 border-b border-black/10 px-6 py-3 text-xs">
          {STEP_LABELS.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium ${
                  i === step
                    ? "bg-[#c2552d] text-white"
                    : i < step
                      ? "bg-[#c2552d]/20 text-[#c2552d]"
                      : "bg-black/[0.06] text-black/40"
                }`}
              >
                {i + 1}
              </span>
              <span className={i === step ? "font-medium" : "text-black/40"}>
                {label}
              </span>
              {i < STEP_LABELS.length - 1 && (
                <span className="mx-1 text-black/20">›</span>
              )}
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8" onKeyDown={onEnter}>
          <div className="mx-auto max-w-2xl">
            {/* Step 1 — Title */}
            {step === STEP.TITLE && (
              <div>
                <h2 className="text-lg font-semibold">Landing page title</h2>
                <p className="mt-1 text-sm text-black/50">
                  What is this landing page for?
                </p>
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Acme Yoga Studio — Spring Campaign"
                  className="mt-4 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-[15px] outline-none focus:border-black/30"
                />
              </div>
            )}

            {/* Step 2 — Whole-page Figma design */}
            {step === STEP.PAGE && (
              <div>
                <h2 className="text-lg font-semibold">Full page design</h2>
                <p className="mt-1 text-sm text-black/50">
                  Paste the Figma URL for the whole landing page (the complete
                  design). You&apos;ll add per-section links next.
                </p>
                <input
                  autoFocus
                  value={pageUrl}
                  onChange={(e) => setPageUrl(e.target.value)}
                  placeholder="https://figma.com/design/…"
                  className="mt-4 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-[15px] outline-none focus:border-black/30"
                />
                <p className="mt-2 text-xs text-black/40">
                  Optional, but recommended — it anchors the overall layout and
                  design tokens.
                </p>
              </div>
            )}

            {/* Step 3 — Section count */}
            {step === STEP.COUNT && (
              <div>
                <h2 className="text-lg font-semibold">How many sections?</h2>
                <p className="mt-1 text-sm text-black/50">
                  Based on your finished design.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    onClick={() => setCount((c) => Math.max(1, c - 1))}
                    className="h-10 w-10 rounded-lg border border-black/15 bg-white text-lg hover:bg-black/[0.04]"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={count}
                    onChange={(e) =>
                      setCount(
                        Math.min(30, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                    className="h-10 w-20 rounded-lg border border-black/15 bg-white text-center text-[15px] outline-none focus:border-black/30"
                  />
                  <button
                    onClick={() => setCount((c) => Math.min(30, c + 1))}
                    className="h-10 w-10 rounded-lg border border-black/15 bg-white text-lg hover:bg-black/[0.04]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Step 4 — Section details */}
            {step === STEP.DETAILS && (
              <div>
                <h2 className="text-lg font-semibold">Sections</h2>
                <p className="mt-1 text-sm text-black/50">
                  Name each section and paste its Figma URL.
                </p>
                <div className="mt-4 space-y-3">
                  {sections.map((s, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-black/10 bg-white p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-black/40">
                          Section {i + 1}
                        </span>
                        <button
                          onClick={() => removeSection(i)}
                          className="text-xs text-black/40 hover:text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        value={s.name}
                        onChange={(e) =>
                          updateSection(i, { name: e.target.value })
                        }
                        placeholder="Section name (e.g. Hero)"
                        className="mb-2 w-full rounded-lg border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/30"
                      />
                      <input
                        value={s.url}
                        onChange={(e) =>
                          updateSection(i, { url: e.target.value })
                        }
                        placeholder="Figma URL"
                        className="mb-2 w-full rounded-lg border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/30"
                      />
                      <input
                        value={s.notes}
                        onChange={(e) =>
                          updateSection(i, { notes: e.target.value })
                        }
                        placeholder="Notes (optional) — e.g. sticky header, carousel"
                        className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/30"
                      />
                    </div>
                  ))}
                  <button
                    onClick={addSection}
                    className="w-full rounded-lg border border-dashed border-black/20 py-2 text-sm text-black/50 hover:bg-black/[0.03]"
                  >
                    + Add section
                  </button>
                </div>
              </div>
            )}

            {/* Step 5 — Confirm */}
            {step === STEP.CONFIRM && (
              <div>
                <h2 className="text-lg font-semibold">Confirm</h2>
                <p className="mt-1 text-sm text-black/50">
                  Review before generating the brief.
                </p>
                <div className="mt-4 rounded-xl border border-black/10 bg-white p-4">
                  <p className="text-sm">
                    <span className="text-black/40">Title:</span>{" "}
                    <span className="font-medium">{title}</span>
                  </p>
                  <p className="mt-1 truncate text-sm">
                    <span className="text-black/40">Page design:</span>{" "}
                    <span className="font-medium">
                      {pageUrl.trim() || "—"}
                    </span>
                  </p>
                  <p className="mt-1 text-sm">
                    <span className="text-black/40">Sections:</span>{" "}
                    <span className="font-medium">{sections.length}</span>
                  </p>
                  <ol className="mt-3 space-y-2">
                    {sections.map((s, i) => (
                      <li
                        key={i}
                        className="rounded-lg bg-black/[0.03] px-3 py-2 text-sm"
                      >
                        <span className="font-medium">
                          {i + 1}. {s.name.trim() || `Section ${i + 1}`}
                        </span>
                        <span className="block truncate text-xs text-black/40">
                          {s.url.trim() || "no link"}
                          {s.notes.trim() ? ` · ${s.notes}` : ""}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
              </div>
            )}

            {/* Step 6 — Brief */}
            {step === STEP.BRIEF && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">brief.md</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={copyBrief}
                      className="rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm hover:bg-black/[0.04]"
                    >
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                      onClick={downloadBrief}
                      className="rounded-lg bg-[#c2552d] px-3 py-1.5 text-sm font-medium text-white"
                    >
                      Download brief.md
                    </button>
                  </div>
                </div>
                <div className="rounded-xl border border-black/10 bg-white px-5 py-4 shadow-sm">
                  <Markdown content={brief} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer nav */}
        {step < LAST_STEP && (
          <div className="flex items-center justify-between border-t border-black/10 px-6 py-3">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === STEP.TITLE}
              className="rounded-lg px-3 py-2 text-sm text-black/60 hover:bg-black/[0.04] disabled:opacity-30"
            >
              Back
            </button>
            {step === STEP.CONFIRM ? (
              <button
                onClick={primaryAction}
                disabled={saving}
                className="rounded-lg bg-[#c2552d] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? "Generating…" : "Generate brief"}
              </button>
            ) : (
              <button
                onClick={primaryAction}
                disabled={!canNext}
                className="rounded-lg bg-[#1c1a17] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                Next
              </button>
            )}
          </div>
        )}

        {step === STEP.BRIEF && (
          <div className="flex justify-end border-t border-black/10 px-6 py-3">
            <button
              onClick={reset}
              className="rounded-lg bg-[#1c1a17] px-4 py-2 text-sm font-medium text-white"
            >
              New landing brief
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
