import Link from "next/link";
import { DoodleStar, Sparkle } from "@/components/Sparkle";
import styles from "./home.module.css";

const STEPS = [
  { title: "Meaning here", text: "Tap any Arabic word to see what it means in this verse first." },
  { title: "Root family", text: "See the same letters carry different meanings across the Quran." },
  { title: "Practise", text: "Quick questions built only from sourced data. No AI guesses." },
  { title: "Reflect privately", text: "Write a note tied to the words you studied. It stays on this device." },
];

export default function Home() {
  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <DoodleStar size={44} className={styles.starA} />
        <Sparkle size={22} className={styles.starB} filled />
        <Sparkle size={16} className={styles.starC} />
        <h1 className={styles.title}>
          Learn the Arabic of the Quran, <span className="doodle-title">in context</span>.
        </h1>
        <p className={styles.lead}>
          Study any ayah word by word. Every fact shows its source. Your notes stay on this device.
        </p>
        <div className={styles.actions}>
          <Link className="btn btn-primary" href="/read/2/153">
            Start with 2:153 <Sparkle size={14} />
          </Link>
          <Link className="btn" href="/read">
            Choose a surah
          </Link>
        </div>
      </section>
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
