type Props = { size?: number; className?: string; filled?: boolean; title?: string };

/** Hand-drawn four- and five-point stars used as decoration across the UI. */
export function Sparkle({ size = 18, className, filled = false }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5c.6 4.6 2.6 7.6 9 9.5-6.4 1.8-8.4 4.9-9 9.5-.6-4.6-2.6-7.7-9-9.5 6.4-1.9 8.4-4.9 9-9.5Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DoodleStar({ size = 28, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 3.2l3.6 8.1 8.6.6-6.6 5.7 2.2 8.6L16 21.6l-7.8 4.6 2.2-8.6-6.6-5.7 8.6-.6L16 3.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M13.5 9.5l2.5-5" stroke="currentColor" strokeWidth="1" opacity=".5" />
    </svg>
  );
}
