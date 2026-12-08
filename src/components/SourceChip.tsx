"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SOURCES, TIER_LABEL, type SourceId } from "@/lib/sources";
import styles from "./SourceChip.module.css";

type Props = { source: SourceId; label?: string };

/** A small, always-visible provenance label. Click it to see what the source is and how sure it is. */
export function SourceChip({ source, label }: Props) {
  const info = SOURCES[source];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <span ref={ref} className={styles.wrap}>
      <button
        type="button"
        className={`pill ${styles.chip} ${styles[info.tier]}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.dot} aria-hidden="true" />
        {label ?? info.label}
      </button>
      {open && (
        <span id={id} role="dialog" aria-label={info.title} className={`card ${styles.popover}`}>
          <span className={`${styles.tier} ${styles[info.tier]}`}>{TIER_LABEL[info.tier]}</span>
          <strong className={styles.title}>{info.title}</strong>
          <span className={styles.body}>{info.description}</span>
          {info.caveat && <span className={styles.caveat}>{info.caveat}</span>}
          <span className={styles.licence}>{info.licence}</span>
          <a href={info.url} target={info.url.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
            About this source
          </a>
        </span>
      )}
    </span>
  );
}
