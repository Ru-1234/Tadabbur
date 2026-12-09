"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Main navigation; marks the current section for screen readers and with a visible style. */
export function NavLinks({ items, className, activeClassName }: { items: { href: string; label: string }[]; className: string; activeClassName: string }) {
  const path = usePathname() ?? "/";
  return (
    <>
      {items.map((item) => {
        const base = "/" + item.href.split("/")[1];
        const active = path === item.href || path.startsWith(base + "/") || path === base;
        return (
          <Link key={item.href} href={item.href} className={`${className} ${active ? activeClassName : ""}`} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
