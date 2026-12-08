import Link from "next/link";
import type { ReactNode } from "react";
import { Sparkle } from "./Sparkle";

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card" role="status" style={{ borderStyle: "dashed" }}>
      <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Sparkle size={20} /> {title}
      </h2>
      <div className="muted">{children}</div>
    </div>
  );
}

export function SetupNotice() {
  return (
    <Notice title="Connect the Quran Foundation API">
      <p>
        Tadabbur fetches the Quran text, translations and word glosses live from the Quran Foundation, so nothing is
        copied or invented. Add your credentials to <code>.env.local</code>:
      </p>
      <pre style={{ background: "var(--mist)", padding: "0.75rem", borderRadius: 10, overflowX: "auto" }}>
        {`QF_CLIENT_ID=...\nQF_CLIENT_SECRET=...\nQF_ENV=prelive`}
      </pre>
      <p>
        Get free credentials at{" "}
        <a href="https://dev-console.quran.foundation" target="_blank" rel="noreferrer">
          dev-console.quran.foundation
        </a>
        . To look around without them, set <code>TADABBUR_MOCK=1</code> (Arabic and grammar only). See{" "}
        <Link href="/sources">Sources</Link>.
      </p>
    </Notice>
  );
}
