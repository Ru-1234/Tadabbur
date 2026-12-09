"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PageJump({ page, max }: { page: number; max: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(page));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const n = Math.min(max, Math.max(1, Number(value) || 1));
        router.push(`/mushaf/${n}`);
      }}
      style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}
    >
      <label className="small" htmlFor="page-jump">
        Go to page
      </label>
      <input id="page-jump" type="number" min={1} max={max} value={value} onChange={(e) => setValue(e.target.value)} style={{ width: "5.5rem" }} />
      <button className="btn" type="submit">
        Go
      </button>
    </form>
  );
}
