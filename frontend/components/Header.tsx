"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ModelStatusPill } from "@/components/ModelStatusPill";

const NAV_ITEMS = [
  { href: "/analyze", label: "Analyze" },
  { href: "/procedure-map", label: "Procedure map" },
  { href: "/live", label: "Live analysis" },
  { href: "/cases", label: "Cases" },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-background)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-4 sm:flex-nowrap sm:px-6">
        <Link
          href="/"
          className="shrink-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
        >
          <span className="font-serif text-xl italic tracking-tight text-[var(--color-foreground)]">
            EndoNav
          </span>
        </Link>

        <div className="flex w-full min-w-0 items-center gap-4 sm:w-auto">
          <ModelStatusPill />
          {/* overflow-x-auto rather than wrapping — at narrow widths this keeps every link on one
              legible line and scrollable, instead of clipping off-screen (see docs/FINAL_SPRINT.md
              mobile check) or wrapping each link's own text across two lines. */}
          <nav
            aria-label="Main"
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:flex-none"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-md border-b-2 px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] ${
                    active
                      ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                      : "border-transparent text-[var(--color-foreground-muted)] hover:text-[var(--color-foreground)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
