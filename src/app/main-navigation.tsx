"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationLinks } from "./site";

export default function MainNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation">
      {navigationLinks.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-3 py-2 transition-colors ${
              active
                ? "border-emerald-500/30 bg-emerald-500/15 font-semibold text-emerald-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <span className={active ? "text-white" : undefined}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
