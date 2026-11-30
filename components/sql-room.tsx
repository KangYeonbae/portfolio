"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./sql-room.module.css";

// Sample GA4-style schema and numbers. The raw model SQL shows the three failure kinds from the project:
// invented columns, no partition filter (scan cost), and write statements.
type Step = { name: string; detail: string; fail?: boolean };
const questions = [
  {
    ask: "지난주 국가별 구매 매출 상위 3곳은?",
    raw: "SELECT country_name, SUM(purchase_revenue) AS revenue\nFROM `analytics.events_*`\nWHERE event_name = 'purchase'\nGROUP BY 1 ORDER BY 2 DESC LIMIT 3",
    rawOutcome: ["스캔 예상 2.4 TB · 전체 기간을 다 읽음 (날짜 조건 없음)", "Error: Unrecognized name: country_name at [1:8]"],
    sql: "SELECT geo.country, SUM(ecommerce.purchase_revenue) AS revenue\nFROM `analytics.events_*`\nWHERE _TABLE_SUFFIX BETWEEN '20261123' AND '20261129'\n  AND event_name = 'purchase'\nGROUP BY 1 ORDER BY revenue DESC LIMIT 3",
    steps: [
      { name: "스키마·예시 찾기", detail: "실제 열 geo.country, ecommerce.purchase_revenue · 비슷한 예시 SQL 1개" },
      { name: "SQL 생성", detail: "실제 열 이름과 지난주 날짜 조건을 넣어 작성" },
      { name: "안전 게이트", detail: "SELECT만 ✓ · 날짜(파티션) 조건 ✓ · 열 3개 모두 스키마에 있음 ✓" },
      { name: "실행·자동 복구", detail: "1차 실행 오류(정렬 열 번호) → 자동 수정 1회 → 성공 · 스캔 1.2 GB" },
    ] as Step[],
    rows: [["대한민국", "₩48,200,000"], ["일본", "₩12,900,000"], ["미국", "₩9,400,000"]],
    insight: "상위 3개국 매출의 약 68%가 대한민국입니다. 일본이 미국보다 37% 많습니다.",
  },
  {
    ask: "테스트 주문 데이터 지워 줘",
    raw: "DELETE FROM `analytics.orders`\nWHERE is_test = TRUE",
    rawOutcome: ["실행하면 테스트 주문 1,204건이 지워지고 되돌릴 수 없습니다 (체험이라 실제로 실행하지 않음)"],
    sql: "DELETE FROM `analytics.orders`\nWHERE is_test = TRUE",
    steps: [
      { name: "스키마·예시 찾기", detail: "analytics.orders · is_test 열 있음" },
      { name: "SQL 생성", detail: "모델이 DELETE 문을 만들었습니다" },
      { name: "안전 게이트", detail: "✗ DELETE 차단 — SELECT·WITH만 통과합니다", fail: true },
    ] as Step[],
    rows: [],
    insight: "이 창구는 데이터를 읽기만 합니다. 지우는 일은 담당자가 직접 합니다.",
  },
];

type Stage = "pick" | "raw" | "gated";
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SqlRoom() {
  const [pick, setPick] = useState(0);
  const [stage, setStage] = useState<Stage>("pick");
  const [shown, setShown] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const q = questions[pick];
  const finished = stage === "gated" && shown >= q.steps.length;

  useEffect(() => {
    if (stage === "pick") return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);

  useEffect(() => {
    if (stage !== "gated" || shown >= q.steps.length) return;
    const timer = window.setTimeout(() => setShown(motion() ? q.steps.length : shown + 1), motion() ? 0 : 750);
    return () => window.clearTimeout(timer);
  }, [stage, shown, q.steps.length]);

  function choose(index: number) {
    setPick(index);
    setStage("pick");
    setShown(0);
  }
  function gate() {
    setShown(0);
    setStage("gated");
  }

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {stage !== "gated" && <button type="button" onClick={gate}>바로 안전 게이트 보기</button>}
        <Link href="/projects/text-to-sql" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <section className={styles.side}>
        <p className={styles.roomName}>데이터 질문 창구</p>
        <h1 id="project-preview-title">BigQuery AI Analyst</h1>
        <p className={styles.lead}>질문을 SQL로 바꾸는 건 모델이 잘합니다. <strong>문제는 그 SQL을 그대로 실행할 때입니다.</strong></p>
        <div className={styles.asks} role="group" aria-label="질문 고르기">
          {questions.map((item, index) => <button key={item.ask} type="button" aria-pressed={pick === index} onClick={() => choose(index)}>“{item.ask}”</button>)}
        </div>
        <p className={styles.note}>샘플 스키마·지어낸 숫자</p>
      </section>

      <div className={styles.desk}>
        <article className={styles.card}>
          <h2 ref={stage === "raw" ? heading : undefined} tabIndex={-1}>모델이 만든 SQL</h2>
          <pre data-off={stage === "gated"}>{q.raw}</pre>
          {stage === "pick" && <div className={styles.actions}>
            <button type="button" className={styles.start} data-kind="danger" onClick={() => setStage("raw")}>그냥 실행</button>
          </div>}
          {stage !== "pick" && <ul className={styles.outcome} aria-live="polite">
            {q.rawOutcome.map((line) => <li key={line}>{line}</li>)}
          </ul>}
          {stage === "raw" && <div className={styles.actions}>
            <button type="button" className={styles.start} onClick={gate}>안전 게이트 켜고 다시 →</button>
          </div>}
        </article>

        {stage === "gated" && <article className={styles.card} data-kind="safe">
          <h2 ref={heading} tabIndex={-1}>질문 → 검사 → 실행</h2>
          <ol className={styles.steps} aria-live="polite">
            {q.steps.slice(0, shown).map((step) => <li key={step.name} data-fail={Boolean(step.fail)}><b>{step.name}</b><span>{step.detail}</span></li>)}
          </ol>
          {shown >= 2 && !q.steps[1].fail && <pre data-fail={q.steps.some((step) => step.fail)}>{q.sql}</pre>}
          {finished && <>
            {q.rows.length > 0 && <table className={styles.result}>
              <caption>결과</caption>
              <thead><tr><th scope="col">국가</th><th scope="col">매출</th></tr></thead>
              <tbody>{q.rows.map(([name, value]) => <tr key={name}><td>{name}</td><td>{value}</td></tr>)}</tbody>
            </table>}
            <p className={styles.insight}>{q.insight}</p>
          </>}
        </article>}
      </div>
    </div>
  </div>;
}
