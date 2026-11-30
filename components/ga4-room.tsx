"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./ga4-room.module.css";

// Sample mobile shop. Every screen works, but the tracking code silently breaks:
// add_to_cart never fires and purchase goes out without its value.
type Event = Record<string, unknown> & { event: string };
const item = { item_id: "TEE-01", item_name: "오버핏 티셔츠", price: 39000, quantity: 1 };
const steps = [
  { action: "상품 보기", screen: "상품 상세", expect: "view_item", required: ["currency", "value", "items"],
    observed: [{ event: "view_item", ecommerce: { currency: "KRW", value: 39000, items: [item] } }] as Event[] },
  { action: "장바구니 담기", screen: "장바구니", expect: "add_to_cart", required: ["currency", "value", "items"],
    observed: [{ event: "gtm.click", "gtm.element": "button.add-cart" }] as Event[] },
  { action: "결제하기", screen: "주문 완료", expect: "purchase", required: ["transaction_id", "currency", "value", "items"],
    observed: [{ event: "purchase", ecommerce: { transaction_id: "T-1042", currency: "KRW", items: [item] } }] as Event[] },
];

// Rule-based match: find the expected event in what dataLayer actually received, then check required params.
function judge(step: typeof steps[number]) {
  const hit = step.observed.find((event) => event.event === step.expect);
  if (!hit) return { state: "missing" as const, text: `${step.expect} 이벤트 누락` };
  const params = (hit.ecommerce ?? {}) as Record<string, unknown>;
  const lacking = step.required.filter((key) => params[key] === undefined);
  return lacking.length ? { state: "partial" as const, text: `필수 값 빠짐: ${lacking.join(", ")}` } : { state: "ok" as const, text: `${step.expect} 정상` };
}
const verdicts = steps.map(judge);
const report = [["view_item", "1,240"], ["add_to_cart", "0"], ["purchase", "312"], ["매출 (purchase.value)", "₩0"]];

type Stage = "shop" | "report" | "check";
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Ga4Room() {
  const [stage, setStage] = useState<Stage>("shop");
  const [screen, setScreen] = useState(0);
  const [ran, setRan] = useState(0);
  const [runs, setRuns] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const shopDone = screen === steps.length - 1;

  useEffect(() => {
    if (stage === "shop") return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);

  // The validator walks the same fixed path, one step at a time.
  useEffect(() => {
    if (stage !== "check" || ran >= steps.length) return;
    const timer = window.setTimeout(() => setRan(motion() ? steps.length : ran + 1), motion() ? 0 : 700);
    return () => window.clearTimeout(timer);
  }, [stage, ran]);

  function tap() {
    setScreen(screen + 1);
    if (screen + 1 === steps.length - 1) requestAnimationFrame(() => nextButton.current?.focus());
  }
  function check() {
    setStage("check");
    setRan(0);
    setPicked(null);
    setRuns(runs + 1);
  }

  const current = steps[screen];
  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {stage !== "check" && <button type="button" onClick={check}>바로 검증기 보기</button>}
        <Link href="/projects/ga4-validator" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <section className={styles.side}>
        <p className={styles.roomName}>계측 점검실</p>
        <h1 id="project-preview-title">GA4 Event Validator</h1>
        {stage === "shop" && <>
          <p className={styles.lead}>모바일 쇼핑몰에서 <strong>직접 장바구니에 담고 결제해 보세요.</strong> 화면이 잘 넘어가면 확인 끝일까요?</p>
          <ol className={styles.checklist}>
            {steps.map((step, index) => <li key={step.action} data-done={index <= screen}>{step.action} <span>{index <= screen ? "화면 ✓" : ""}</span></li>)}
          </ol>
          <p className={styles.say} aria-live="polite">{shopDone && "화면은 모두 정상입니다. 배포했습니다."}</p>
          {shopDone && <button ref={nextButton} type="button" className={styles.start} onClick={() => setStage("report")}>2주 뒤, GA4 보고서 열기 →</button>}
        </>}
        {stage === "report" && <>
          <h2 ref={heading} tabIndex={-1} className={styles.stageTitle}>보고서를 열어 보니</h2>
          <p className={styles.lead}>장바구니 담기가 <strong>2주 동안 0건</strong>, 매출은 <strong>₩0</strong>. 화면은 멀쩡했는데 계측은 조용히 깨져 있었습니다. 이 기간 데이터는 되살릴 수 없습니다.</p>
          <button type="button" className={styles.start} onClick={check}>배포 전에 검증기로 돌리기 →</button>
        </>}
        {stage === "check" && <>
          <h2 ref={heading} tabIndex={-1} className={styles.stageTitle}>화면 결과와 계측 결과를 따로 봅니다</h2>
          <p className={styles.lead}>탐색 순서와 대기 조건을 코드로 고정해 <strong>매번 같은 경로</strong>를 지나갑니다. 줄을 누르면 실제로 받은 이벤트를 증거로 보여 줍니다.</p>
          <button type="button" className={styles.start} onClick={check} disabled={ran < steps.length}>{ran < steps.length ? "검증 중…" : "다시 실행"}</button>
          <p className={styles.say} aria-live="polite">{ran >= steps.length && `실행 ${runs}회 · 같은 경로, 같은 결과 · 계측 문제 2건`}</p>
        </>}
      </section>

      {stage === "check" ? <div className={styles.panel}>
        <table className={styles.results}>
          <caption>고정 시나리오 결과</caption>
          <thead><tr><th scope="col">단계</th><th scope="col">화면</th><th scope="col">계측</th></tr></thead>
          <tbody>
            {steps.map((step, index) => <tr key={step.action} data-ran={index < ran}>
              <th scope="row">
                <button type="button" aria-pressed={picked === index} disabled={index >= ran} onClick={() => setPicked(picked === index ? null : index)}>{index + 1}. {step.action}</button>
              </th>
              <td>{index < ran ? "✓ 성공" : "…"}</td>
              <td data-state={index < ran ? verdicts[index].state : undefined}>{index < ran ? `${verdicts[index].state === "ok" ? "✓" : "✗"} ${verdicts[index].text}` : "…"}</td>
            </tr>)}
          </tbody>
        </table>
        <div className={styles.evidence} aria-live="polite">
          {picked === null ? <p>단계를 누르면 dataLayer에 실제로 들어온 이벤트를 보여 줍니다.</p> : <>
            <p>{steps[picked].action} 시점 dataLayer · 기대: <code>{steps[picked].expect}</code> ({steps[picked].required.join(", ")})</p>
            <pre>{JSON.stringify(steps[picked].observed, null, 2)}</pre>
          </>}
        </div>
      </div> : <div className={styles.panel} data-report={stage === "report"}>
        <div className={styles.phone} aria-label="샘플 모바일 쇼핑몰">
          <div className={styles.phoneBar}>shop.example.com</div>
          <div className={styles.phoneScreen}>
            <p className={styles.phoneTitle}>{current.screen}</p>
            <div className={styles.product}><span className={styles.tee} aria-hidden="true" /><div><b>{item.item_name}</b><span>₩39,000</span></div></div>
            {screen === 2 ? <p className={styles.done}>주문이 완료되었습니다 ✓<small>주문번호 T-1042</small></p>
              : <button type="button" className={styles.buy} onClick={tap} disabled={stage !== "shop"}>{steps[screen + 1].action}</button>}
          </div>
        </div>
        {stage === "report" && <section className={styles.report} aria-labelledby="report-title">
          <h3 id="report-title">GA4 보고서 · 11월 3일 ~ 11월 17일</h3>
          <dl>{report.map(([name, value]) => <div key={name} data-bad={value === "0" || value === "₩0"}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </section>}
      </div>}
    </div>
  </div>;
}
