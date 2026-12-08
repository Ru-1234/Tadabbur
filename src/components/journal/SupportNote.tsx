/** A calm, static pointer to human help. The app never reads reflections or responds to their content. */
export function SupportNote() {
  return (
    <p className="small muted" style={{ borderTop: "2px dashed var(--periwinkle)", paddingTop: "0.75rem" }}>
      Tadabbur is for learning and reflection, not advice. If you are going through something hard, please talk to
      someone you trust, a qualified counsellor or imam, or a local helpline (
      <a href="https://findahelpline.com" target="_blank" rel="noreferrer">
        findahelpline.com
      </a>
      ).
    </p>
  );
}
