import type { ReactNode } from "react";

export interface ModuleDef {
  name: string;
  href: string;
  status: "ready" | "soon";
  description: string;
  icon: ReactNode;
}

const ic = (path: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-full w-full"
  >
    {path}
  </svg>
);

// Single source of truth for the left nav + the dashboard grid.
export const MODULES: ModuleDef[] = [
  {
    name: "Dashboard",
    href: "/",
    status: "ready",
    description: "Overview of everything in the agency.",
    icon: ic(
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
      </>,
    ),
  },
  {
    name: "PRD Studio",
    href: "/prd",
    status: "ready",
    description: "Turn a client brief into a structured PRD via chat.",
    icon: ic(
      <>
        <path d="M14 3v4a1 1 0 0 0 1 1h4" />
        <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
        <path d="M9 13h6M9 17h6" />
      </>,
    ),
  },
  {
    name: "Landing Builder",
    href: "/landing",
    status: "ready",
    description: "Wizard that turns finished Figma sections into a brief.md for Claude Code.",
    icon: ic(
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18" />
        <path d="M9 21V9" />
      </>,
    ),
  },
  {
    name: "Clients",
    href: "/clients",
    status: "soon",
    description: "Manage client records, contacts, and status.",
    icon: ic(
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </>,
    ),
  },
  {
    name: "Projects",
    href: "/projects",
    status: "soon",
    description: "Track projects, tasks, and deadlines.",
    icon: ic(
      <path d="M4 20h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-7l-2-2H4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1z" />,
    ),
  },
  {
    name: "Invoices",
    href: "/invoices",
    status: "soon",
    description: "Create invoices and track payments.",
    icon: ic(
      <>
        <path d="M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
        <path d="M9 8h3M9 12h6M9 16h6" />
      </>,
    ),
  },
];
