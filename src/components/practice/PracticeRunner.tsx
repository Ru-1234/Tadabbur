"use client";

import { useEffect, useState } from "react";
import type { Question } from "@/lib/practice";
import { isCorrect } from "@/lib/practice";
import { spacedRoot } from "@/lib/morphology/describe";
import { useLocal } from "@/lib/local/storage";
import { MASTERY_LABEL, masteryOf, recordAnswer, recordStudy, STUDIED_KEY, type Mastery, type StudiedWord } from "@/lib/local/studied";
import { markActive } from "@/lib/local/markActive";
import { readLocal } from "@/lib/local/storage";
import { SourceChip } from "@/components/SourceChip";
import { DoodleStar, Sparkle } from "@/components/Sparkle";
import styles from "./Practice.module.css";

type Payload = { questions: Question[]; glossByPos: Record<number, string | null> };

type Props = {
  verseKey: string;
  focusWord?: number;
  /** Called after the last question, with the score. */
  onDone?: (score: { correct: number; total: number }) => void;
  compact?: boolean;
};

export function PracticeRunner({ verseKey, focusWord, onDone, compact }: Props) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [, setStudied] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  const [level, setLevel] = useState<{ from: Mastery; to: Mastery } | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setIndex(0);
    setChoice(null);
    setScore(0);
    const qs = new URLSearchParams({ verse: verseKey, seed: String(Date.now() % 100000) });
    if (focusWord) qs.set("word", String(focusWord));
    fetch(`/api/practice?${qs}`)
      .then(async (r) => (r.ok ? r.json() : Promise.reject((await r.json()).error)))
      .then((d: Payload) => alive && setData(d))
      .catch((e) => alive && setError(typeof e === "string" ? e : "Could not load practice."));
    return () => {
      alive = false;
    };
  }, [verseKey, focusWord]);

  if (error) return <p className="muted">{error}</p>;
  if (!data) return <p className="muted">Preparing questions…</p>;
  if (data.questions.length === 0) return <p className="muted">No questions can be built from the sourced data for this ayah.</p>;

  const finished = index >= data.questions.length;
  const q = data.questions[Math.min(index, data.questions.length - 1)];
  const answered = choice !== null;
  const right = answered && isCorrect(q, choice!);

  function answer(c: number) {
    if (answered) return;
    setChoice(c);
    const ok = isCorrect(q, c);
    if (ok) setScore((s) => s + 1);
    const pos = q.type === "meaning-here" ? q.target : q.type === "find-word" ? q.answer : q.answers[0];
    const word = q.words.find((w) => w.position === pos)!;
    const loc = `${q.verseKey}:${pos}`;
    const current = readLocal<StudiedWord[]>(STUDIED_KEY, []);
    const withWord = current.some((x) => x.loc === loc)
      ? current
      : recordStudy(current, { loc, arabic: word.arabic, gloss: data!.glossByPos[pos] ?? null, root: q.type === "root-pick" ? q.root : null, lemma: null });
    const updated = recordAnswer(withWord, loc, ok);
    const before = withWord.find((x) => x.loc === loc)!;
    const after = updated.find((x) => x.loc === loc)!;
    setLevel({ from: masteryOf(before), to: masteryOf(after) });
    setStudied(updated);
    markActive();
  }

  function next() {
    const n = index + 1;
    setIndex(n);
    setChoice(null);
    setLevel(null);
    if (n >= data!.questions.length) onDone?.({ correct: score, total: data!.questions.length });
  }

  if (finished) {
    return (
      <div className={styles.done}>
        <DoodleStar size={40} className={styles.doneStar} />
        <p className={styles.doneScore}>
          {score} / {data.questions.length}
        </p>
        <p className="muted">Words you practised come back for review on the Practice page.</p>
      </div>
    );
  }

  return (
    <div className={`${styles.runner} ${compact ? styles.compact : ""}`}>
      <div className={styles.progress} aria-label={`Question ${index + 1} of ${data.questions.length}`}>
        {data.questions.map((x, i) => (
          <span key={x.id} className={`${styles.pip} ${i < index ? styles.pipDone : ""} ${i === index ? styles.pipNow : ""}`} />
        ))}
      </div>

      <p className={styles.prompt}>
        {q.type === "find-word" && (
          <>
            Which Arabic word is glossed <strong>“{q.gloss}”</strong> in {q.verseKey}?
          </>
        )}
        {q.type === "meaning-here" && <>Which gloss does the source give for the highlighted word <em>here</em>?</>}
        {q.type === "root-pick" && (
          <>
            Tap a word built on the root <span className={`arabic ${styles.rootInline}`}>{spacedRoot(q.root)}</span>.
          </>
        )}
      </p>

      <div className={styles.words} dir="rtl" lang="ar">
        {q.words.map((w) => {
          const tappable = q.type !== "meaning-here";
          const isTarget = q.type === "meaning-here" && w.position === q.target;
          const isAnswer =
            answered && ((q.type === "find-word" && w.position === q.answer) || (q.type === "root-pick" && q.answers.includes(w.position)));
          const isWrong = answered && tappable && choice === w.position && !isCorrect(q, w.position);
          return (
            <button
              key={w.position}
              type="button"
              disabled={!tappable || answered}
              onClick={() => answer(w.position)}
              className={`${styles.word} ${isTarget ? styles.target : ""} ${isAnswer ? styles.right : ""} ${isWrong ? styles.wrong : ""}`}
            >
              <span className="arabic">{w.arabic}</span>
            </button>
          );
        })}
      </div>

      {q.type === "meaning-here" && (
        <div className={styles.options}>
          {q.options.map((o, i) => (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => answer(i)}
              className={`btn ${styles.option} ${answered && i === q.answer ? styles.right : ""} ${answered && i === choice && i !== q.answer ? styles.wrong : ""}`}
            >
              {o.text}
              {answered && o.from && <span className="small muted"> · gloss in {o.from}</span>}
            </button>
          ))}
        </div>
      )}

      {answered && (
        <div className={`${styles.feedback} ${right ? styles.fbRight : styles.fbWrong}`} role="status">
          <p>
            {right ? <Sparkle size={16} filled /> : null} {right ? "Yes." : "Not quite."}{" "}
            {q.type === "meaning-here" &&
              (q.distractorKind === "same-root"
                ? `The gloss here is “${q.options[q.answer].text}”. The other options are how the same root is glossed in other verses: context changes the rendering.`
                : `The gloss here is “${q.options[q.answer].text}”. The other options are glosses of other words in this ayah.`)}
            {q.type === "find-word" && "The highlighted word carries that gloss in this ayah."}
            {q.type === "root-pick" &&
              (q.answers.length > 1 ? "The highlighted words all share this root." : "The highlighted word is built on this root.")}
          </p>
          {level && (
            <p className={`small ${styles.level}`}>
              This word: <span className={`${styles.badge} ${styles[level.from]}`}>{MASTERY_LABEL[level.from]}</span>
              {level.from !== level.to && (
                <>
                  {" "}→ <span className={`${styles.badge} ${styles[level.to]}`}>{MASTERY_LABEL[level.to]}</span>
                </>
              )}
            </p>
          )}
          <span className={styles.fbChips}>
            {q.type !== "root-pick" && <SourceChip source="word-gloss" />}
            {q.type === "root-pick" && <SourceChip source="qac" />}
          </span>
          <button type="button" className="btn btn-primary" onClick={next}>
            {index + 1 < data.questions.length ? "Next" : "Finish"}
          </button>
        </div>
      )}
      <p className={`small muted ${styles.footnote}`}>
        Questions are generated by code from the sourced data shown. No AI. <SourceChip source="team" label="Question wording · Tadabbur team" />
      </p>
    </div>
  );
}
