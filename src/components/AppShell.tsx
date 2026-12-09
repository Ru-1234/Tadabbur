import Link from "next/link";
import type { ReactNode } from "react";
import { DoodleStar, Sparkle } from "./Sparkle";
import { NavLinks } from "./NavLinks";
import styles from "./AppShell.module.css";

const NAV = [
  { href: "/read", label: "Study" },
  { href: "/mushaf/1", label: "Mushaf" },
  { href: "/roots", label: "Roots" },
  { href: "/search", label: "Search" },
  { href: "/practice", label: "Practice" },
  { href: "/progress", label: "Progress" },
  { href: "/journal", label: "Journal" },
  { href: "/sources", label: "Sources" },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link href="/" className={styles.brand} aria-label="Tadabbur home">
            <DoodleStar size={30} className={styles.brandStar} />
            <span>
              <strong>Tadabbur</strong>
              <span className={`arabic ${styles.brandArabic}`}>تَدَبُّر</span>
            </span>
          </Link>
          <nav aria-label="Main" className={styles.nav}>
            <NavLinks items={NAV} className={styles.navLink} activeClassName={styles.navActive} />
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className={`container ${styles.main}`}>{children}</main>
      <footer className={styles.footer}>
        <div className="container small muted">
          <p>
            <Sparkle size={14} /> Meanings, roots and grammar come only from the sources shown beside them.
            Tadabbur has not been reviewed by a scholar and gives no religious rulings.{" "}
            <Link href="/sources">How sources work</Link>
          </p>
          <p>
            Quran text, translations and word glosses: Quran Foundation. Morphology: Quranic Arabic Corpus (GPL).
            Your reflections never leave this device.
          </p>
        </div>
      </footer>
    </div>
  );
}
