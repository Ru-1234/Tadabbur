import Link from "next/link";
import styles from "./practice/Practice.module.css";

const STEPS = [
  { id: "learn", label: "Learn", href: "/read/2/153" },
  { id: "practice", label: "Practice", href: "/practice" },
  { id: "reflect", label: "Reflect", href: "/journal" },
] as const;

/** The Learn → Practice → Reflect path, with the current step highlighted. */
export function FlowSteps({ current }: { current: (typeof STEPS)[number]["id"] }) {
  return (
    <nav aria-label="Learning path" className={styles.flow}>
      {STEPS.map((s, i) => (
        <span key={s.id} style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
          <Link href={s.href} className={`${styles.flowStep} ${s.id === current ? styles.flowNow : ""}`} aria-current={s.id === current ? "step" : undefined}>
            {s.label}
          </Link>
          {i < STEPS.length - 1 && <span aria-hidden="true">→</span>}
        </span>
      ))}
    </nav>
  );
}
