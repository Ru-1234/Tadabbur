"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Main navigation; marks the current section for screen readers and with a visible style. */
export function NavLinks({ items, className, activeClassName }: { items: { href: string; label: string }[]; className: string; activeClassName: string }) {
  const path = usePathname() ?? "/";
  const activeRef = useRef<HTMLAnchorElement>(null);
  // On phones the nav is one scrolling row: bring the current section into view.
  useEffect(() => {
    const el = activeRef.current;
    const row = el?.parentElement;
    if (!el || !row || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = el.offsetLeft - row.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
  }, [path]);
  return (
    <>
      {items.map((item) => {
        const base = "/" + item.href.split("/")[1];
        const active = path === item.href || path.startsWith(base + "/") || path === base;
        return (
          <Link key={item.href} ref={active ? activeRef : undefined} href={item.href} className={`${className} ${active ? activeClassName : ""}`} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
