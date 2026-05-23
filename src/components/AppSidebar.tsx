"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODULES } from "@/lib/modules";

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col bg-[#1c1a17] text-white/75">
      <div className="px-5 py-4">
        <span className="text-base font-semibold tracking-tight text-white">
          Agency<span className="text-[#e07a4f]">OS</span>
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 px-2">
        {MODULES.map((m) => {
          const active =
            m.href === "/" ? pathname === "/" : pathname.startsWith(m.href);
          const base =
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors";

          if (m.status === "soon") {
            return (
              <div
                key={m.href}
                className={`${base} cursor-not-allowed text-white/30`}
                title="Coming soon"
              >
                <span className="h-4 w-4 shrink-0">{m.icon}</span>
                <span className="flex-1">{m.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <Link
              key={m.href}
              href={m.href}
              className={`${base} ${
                active
                  ? "bg-white/15 text-white"
                  : "hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="h-4 w-4 shrink-0">{m.icon}</span>
              <span>{m.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-3 text-xs text-white/30">v0.1</div>
    </aside>
  );
}
