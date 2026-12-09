import type { Metadata } from "next";
import Link from "next/link";
import { FlowSteps } from "@/components/FlowSteps";
import { ProgressDashboard } from "@/components/progress/ProgressDashboard";

export const metadata: Metadata = { title: "My progress" };

export default function ProgressPage() {
  return (
    <div className="stack">
      <FlowSteps current="practice" />
      <h1 className="doodle-title">My progress</h1>
      <p className="muted">
        Words you studied, how well you know them, the roots you explored and your streak. It is all worked out in your
        browser from data saved on this device. There is no account and nothing is uploaded.
      </p>
      <ProgressDashboard />
      <noscript>
        <p className="card">
          Progress is stored in your browser, so this page needs JavaScript. You can still <Link href="/read/2/153">study an ayah</Link>.
        </p>
      </noscript>
    </div>
  );
}
