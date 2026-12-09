"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { QuizQuestion } from "@/lib/quiz";
import { corpusWordUrl } from "@/lib/sources";
import { useLocal } from "@/lib/local/storage";
import { markActive } from "@/lib/local/markActive";
import { SourceChip } from "@/components/SourceChip";
import { DoodleStar, Sparkle } from "@/components/Sparkle";
import styles from "./Practice.module.css";

export interface QuizStats {
  sessions: number;
  correct: number;
  answered: number;
}

const KIND_LABEL: Record<QuizQuestion["kind"], string> = {
  "which-root": "Root",
  "part-of-speech": "Part of speech",
  "verb-form": "Verb form",
  "same-family": "Root family",
};

/** Root & grammar quiz. Every answer is checked against, and explained from, Quranic Arabic Corpus data. */
export function QuizRunner() {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [, setStats] = useLocal<QuizStats>("quiz-stats", { sessions: 0, correct: 0, answered: 0 });

  const load = useCallback(() => {
    setQuestions(null);
    setIndex(0);
    setChoice(null);
    setScore(0);
    fetch(`/api/quiz?seed=${Date.now() % 1_000_000}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { questions: QuizQuestion[] }) => setQuestions(d.questions))
      .catch(() => setError("Could not build a quiz right now."));
  }, []);

  useEffect(load, [load]);

  if (error) return <p className="muted">{error}</p>;
  if (!questions) return <p className="muted">Building a quiz from the Corpus…</p>;

  if (index >= questions.length) {
    return (
      <div className={styles.done}>
        <DoodleStar size={40} className={styles.doneStar} />
        <p className={styles.doneScore}>
          {score} / {questions.length}
        </p>
        <button type="button" className="btn btn-primary" onClick={load}>
          New quiz
        </button>
      </div>
    );
  }

  const q = questions[index];
  const answered = choice !== null;
  const right = answered && choice === q.answer;

  function answer(i: number) {
    if (answered) return;
    setChoice(i);
    const ok = i === q.answer;
    if (ok) setScore((s) => s + 1);
    markActive();
    setStats((s) => ({ ...s, answered: s.answered + 1, correct: s.correct + (ok ? 1 : 0), sessions: s.sessions + (index === 0 ? 1 : 0) }));
  }

  return (
    <div className={styles.runner}>
      <div className={styles.progress} aria-label={`Question ${index + 1} of ${questions.length}`}>
        {questions.map((x, i) => (
          <span key={x.id} className={`${styles.pip} ${i < index ? styles.pipDone : ""} ${i === index ? styles.pipNow : ""}`} />
        ))}
      </div>
      <p className="small muted">{KIND_LABEL[q.kind]}</p>
      <p className={styles.prompt}>{q.prompt}</p>
      <div className={styles.quizWords} dir="rtl">
        {q.words.map((w) => (
          <span key={w.loc} className={styles.quizWord}>
            <span className="arabic">{w.arabic}</span>
            <span className="small muted" dir="ltr">
              {w.loc}
            </span>
          </span>
        ))}
      </div>
      <div className={styles.options}>
        {q.options.map((o, i) => (
          <button
            key={o}
            type="button"
            disabled={answered}
            onClick={() => answer(i)}
            className={`btn ${styles.option} ${answered && i === q.answer ? styles.right : ""} ${answered && i === choice && i !== q.answer ? styles.wrong : ""}`}
          >
            <span className={q.kind === "which-root" ? "arabic" : undefined}>{o}</span>
          </button>
        ))}
      </div>
      {answered && (
        <div className={`${styles.feedback} ${right ? styles.fbRight : styles.fbWrong}`} role="status">
          <p>
            {right && <Sparkle size={16} filled />} <strong>{right ? "Correct." : "Not this time."}</strong>
          </p>
          {q.explanation.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <span className={styles.fbChips}>
            <SourceChip source="qac" />
            {q.words.map((w) => {
              const [s, v, p] = w.loc.split(":").map(Number);
              return (
                <span key={w.loc} className="small">
                  <a href={corpusWordUrl(s, v, p)} target="_blank" rel="noreferrer">
                    Verify {w.loc} on the Corpus ↗
                  </a>{" "}
                  · <Link href={`/read/${s}/${v}?word=${p}`}>Study in context</Link>
                </span>
              );
            })}
          </span>
          <button type="button" className="btn btn-primary" onClick={() => { setIndex((n) => n + 1); setChoice(null); }}>
            {index + 1 < questions.length ? "Next" : "See score"}
          </button>
        </div>
      )}
    </div>
  );
}
