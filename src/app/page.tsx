import Link from "next/link";
import { MODULES } from "@/lib/modules";

export default function Dashboard() {
  // Show every module except Dashboard itself as a card.
  const cards = MODULES.filter((m) => m.href !== "/");

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="border-b border-black/10 px-6 py-3">
        <h1 className="text-sm font-semibold tracking-tight">Dashboard</h1>
      </header>

      <div className="px-6 py-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            Welcome to AgencyOS
          </h2>
          <p className="mt-1 text-sm text-black/50">
            Pick a module to get started.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((m) => {
              const inner = (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1c1a17] p-2 text-white">
                      {m.icon}
                    </span>
                    {m.status === "soon" && (
                      <span className="rounded bg-black/[0.06] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-black/40">
                        Soon
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-medium">{m.name}</h3>
                  <p className="mt-1 text-sm text-black/50">{m.description}</p>
                </>
              );

              const cls =
                "rounded-xl border border-black/10 bg-white p-4 shadow-sm";

              return m.status === "ready" ? (
                <Link
                  key={m.href}
                  href={m.href}
                  className={`${cls} block transition-shadow hover:shadow-md`}
                >
                  {inner}
                </Link>
              ) : (
                <div
                  key={m.href}
                  className={`${cls} cursor-not-allowed opacity-60`}
                >
                  {inner}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
