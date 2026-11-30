"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./review-room.module.css";

// Invented reviews. Cost figures are the project's own estimate (100k reviews/month, API price at the time):
// general LLM about 8 won per review, the 1.2MB model about 0.01 won.
const reviews = [
  { text: "배송 빠르고 포장도 꼼꼼해요", label: "긍정" },
  { text: "사이즈가 생각보다 작네요", label: "중립" },
  { text: "두 번 빨았더니 실밥이 다 풀렸어요", label: "부정" },
  { text: "가격 대비 괜찮습니다", label: "긍정" },
];
const MONTH = 100000;
const LLM_WON = 8;
const SMALL_WON = 0.01;
// First try: trained on one category only, then tested on food reviews it never saw.
const foodTest = [
  { text: "맛이 진하고 양도 많아요", truth: "긍정", narrow: "중립" },
  { text: "유통기한이 얼마 안 남았네요", truth: "부정", narrow: "중립" },
  { text: "그냥 평범한 맛", truth: "중립", narrow: "긍정" },
];
const training = {
  narrow: { label: "화장품 리뷰만", accuracy: "40%", note: "“발색이 좋다”로 배운 모델은 “맛이 좋다”를 읽을 단서가 없습니다." },
  wide: { label: "5개 카테고리 10만 건", accuracy: "86.0%", note: "여러 상품군의 말투를 배워 처음 보는 식품 리뷰도 맞힙니다. (고정 테스트 분할 기준)" },
};
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const won = (value: number) => `₩${Math.round(value).toLocaleString("ko-KR")}`;

export default function ReviewRoom() {
  const [count, setCount] = useState(reviews.length);
  const [scaling, setScaling] = useState(false);
  const [train, setTrain] = useState<keyof typeof training | null>(null);
  const trainHeading = useRef<HTMLHeadingElement>(null);
  const scaled = count >= MONTH;

  // The scale button disappears when done, so hand focus to the next section.
  useEffect(() => {
    if (scaled) trainHeading.current?.focus({ preventScroll: true });
  }, [scaled]);

  // Count up to a month of reviews in a few big jumps so both meters visibly diverge.
  useEffect(() => {
    if (!scaling || scaled) return;
    const timer = window.setTimeout(() => setCount(motion() ? MONTH : Math.min(MONTH, Math.max(count * 6, 500))), motion() ? 0 : 260);
    return () => window.clearTimeout(timer);
  }, [scaling, scaled, count]);

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {!scaled && <button type="button" onClick={() => { setCount(MONTH); setScaling(true); }}>바로 한 달치 보기</button>}
        <Link href="/projects/review-classifier" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>리뷰 판독실</p>
        <h1 id="project-preview-title">Review Sentiment Classifier</h1>
        <p>긍정·중립·부정 세 칸으로 나누는 일에 <strong>범용 LLM이 꼭 필요할까요?</strong></p>
      </div>

      <section className={styles.compare} aria-labelledby="compare-title">
        <h2 id="compare-title" className={styles.srOnly}>같은 리뷰, 두 가지 판독기</h2>
        <table className={styles.reviews}>
          <thead><tr><th scope="col">리뷰</th><th scope="col">범용 LLM API</th><th scope="col">자체 모델 1.2MB</th></tr></thead>
          <tbody>{reviews.map((review) => <tr key={review.text}>
            <td>{review.text}</td>
            <td data-label={review.label}>{review.label}</td>
            <td data-label={review.label}>{review.label}</td>
          </tr>)}</tbody>
        </table>
        <div className={styles.meters} aria-live="polite">
          <div className={styles.meter} data-kind="llm">
            <span>범용 LLM API · 건마다 외부 왕복</span>
            <b>{won(count * LLM_WON)}</b>
            <small>{count.toLocaleString("ko-KR")}건 × 약 {LLM_WON}원</small>
          </div>
          <div className={styles.meter} data-kind="small">
            <span>자체 모델 · 약 10ms</span>
            <b>{won(count * SMALL_WON)}</b>
            <small>{count.toLocaleString("ko-KR")}건 × 약 {SMALL_WON}원</small>
          </div>
        </div>
        {!scaling ? <button type="button" className={styles.start} onClick={() => setScaling(true)}>같은 판독을 한 달치(10만 건)로 늘리기</button>
          : <p className={styles.say}>{scaled ? "답은 같고, 비용은 약 99.9% 차이 납니다. (월 10만 건·당시 API 단가로 낸 추정치)" : "늘리는 중…"}</p>}
      </section>

      {scaled && <section className={styles.train} aria-labelledby="train-title">
        <h2 id="train-title" ref={trainHeading} tabIndex={-1}>처음엔 실패했습니다 — 무엇으로 학습시킬까요?</h2>
        <div className={styles.choices} role="group" aria-label="학습 데이터">
          {(Object.keys(training) as (keyof typeof training)[]).map((key) => <button key={key} type="button" aria-pressed={train === key} onClick={() => setTrain(key)}>{training[key].label}</button>)}
        </div>
        {train && <div aria-live="polite">
          <table className={styles.reviews}>
            <caption>처음 보는 식품 리뷰로 시험</caption>
            <thead><tr><th scope="col">리뷰</th><th scope="col">정답</th><th scope="col">모델 판정</th></tr></thead>
            <tbody>{foodTest.map((review) => {
              const answer = train === "narrow" ? review.narrow : review.truth;
              return <tr key={review.text}><td>{review.text}</td><td>{review.truth}</td><td data-wrong={answer !== review.truth}>{answer}{answer !== review.truth && " ✗"}</td></tr>;
            })}</tbody>
          </table>
          <p className={styles.say}><b>정확도 {training[train].accuracy}</b> — {training[train].note}</p>
        </div>}
      </section>}
    </div>
  </div>;
}
