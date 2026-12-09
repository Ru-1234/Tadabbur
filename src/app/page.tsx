import Link from "next/link";
import { DoodleStar, Sparkle } from "@/components/Sparkle";
import { MushafSheet } from "@/components/mushaf/MushafSheet";
import { SourceChip } from "@/components/SourceChip";
import { FlowSteps } from "@/components/FlowSteps";
import { ContinueReading } from "@/components/mushaf/MushafControls";
import { getChapters, getMushafPage } from "@/lib/quran";
import styles from "./home.module.css";

const STEPS = [
  { title: "Meaning here", text: "Tap any Arabic word to see what it means in this verse first." },
  { title: "Root family", text: "See the same letters carry different meanings across the Quran." },
  { title: "Practise", text: "Root, grammar and meaning quizzes built only from sourced data. No AI guesses." },
  { title: "Reflect privately", text: "Write a note tied to the words you studied. It stays on this device." },
];

export default async function Home() {
  const [page, chapters] = await Promise.all([getMushafPage(1), getChapters()]);
  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <DoodleStar size={44} className={styles.starA} />
        <Sparkle size={22} className={styles.starB} filled />
        <Sparkle size={16} className={styles.starC} />
        <h1 className={styles.title}>
          Learn the Arabic of the Quran, <span className="doodle-title">in context</span>.
        </h1>
        <p className={styles.lead}>Read the Mushaf, tap any ayah to study it word by word, practise, and reflect privately.</p>
        <div className={styles.actions}>
          <ContinueReading />
          <Link className="btn btn-primary" href="/mushaf/1">
            Open the Mushaf <Sparkle size={14} />
          </Link>
          <Link className="btn" href="/read/2/153">
            Study 2:153
          </Link>
        </div>
        <div className={styles.flow}>
          <FlowSteps current="learn" />
        </div>
      </section>

      {page.ok && (
        <section className="stack" aria-label="Mushaf, page 1">
          <MushafSheet result={page} chapters={chapters} />
          <div className={styles.mushafFoot}>
            <SourceChip source="quran-text" />
            <span className="small muted">Tap any ayah to study it.</span>
            <Link className="btn" href="/mushaf/2">
              Continue reading ‹ page 2
            </Link>
          </div>
        </section>
      )}

      <section className={styles.steps} aria-label="How Tadabbur works">
        {STEPS.map((s, i) => (
          <div key={s.title} className={`card ${styles.step}`}>
            <span className={styles.stepNo}>{i + 1}</span>
            <h3>{s.title}</h3>
            <p className="muted">{s.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
