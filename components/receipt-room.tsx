"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProjectVideo } from "./project-video";
import styles from "./receipt-room.module.css";

// Invented shops and amounts. The split of work is the real one: AI picks the total, code compares it, people decide the rest.
type Receipt = { shop: string; lines: [string, string][]; total: number; paid?: number; smudged?: boolean; card?: boolean };
type Expense = { id: string; name: string; ledger: number; read: string; ok: boolean; receipts: Receipt[] };
const expenses: Expense[] = [
  { id: "pen", name: "사무용품", ledger: 18500, read: "18,500", ok: true,
    receipts: [{ shop: "모퉁이 문구", lines: [["볼펜 10자루", "12,000"], ["메모지 5개", "6,500"]], total: 18500, paid: 20000 }] },
  { id: "snack", name: "간식", ledger: 30000, read: "27,400", ok: true,
    receipts: [{ shop: "새벽 마트", lines: [["과자 묶음", "15,900"], ["음료 6개", "11,500"]], total: 27400, paid: 30000 }] },
  { id: "parcel", name: "택배비", ledger: 12000, read: "12,000", ok: true,
    receipts: [{ shop: "달빛 택배", lines: [["소포 큰 것", "7,000"], ["소포 작은 것", "5,000"]], total: 12000 }] },
  { id: "clean", name: "청소용품", ledger: 9800, read: "9,800", ok: true, receipts: [] },
  { id: "print", name: "교재 인쇄", ledger: 47000, read: "41,000", ok: false,
    receipts: [{ shop: "골목 인쇄소", lines: [["교재 10부", "1부 4,700"]], total: 47000, smudged: true }] },
  { id: "bus", name: "교통비", ledger: 8400, read: "8,400", ok: true, receipts: [] },
  { id: "tea", name: "회의 다과", ledger: 22000, read: "22,000 + 22,000", ok: false,
    receipts: [
      { shop: "오후 카페", lines: [["커피 4잔", "16,000"], ["쿠키 3개", "6,000"], ["결제 시각", "14:20"]], total: 22000 },
      { shop: "오후 카페", lines: [["승인 번호", "0427"], ["결제 시각", "14:20"]], total: 22000, card: true },
    ] },
  { id: "filter", name: "정수기 필터", ledger: 36000, read: "36,000", ok: true, receipts: [] },
];
const byHand = expenses.slice(0, 3);
const print = expenses.find((item) => item.id === "print")!;
const tea = expenses.find((item) => item.id === "tea")!;
const snack = byHand[1].receipts[0];
// The visitor finds the snack error by hand, so the ledger is already corrected when the machine starts.
const corrected = (item: Expense) => item.id === "snack" ? snack.total : item.ledger;
const passed = expenses.filter((item) => item.ok).length;
// Test on ten real daily books: 524 cash expenses, 415 confirmed automatically.
const TESTED = 524;
const CONFIRMED = 415;

const titles = {
  hand: ["오늘 쓴 돈, 영수증과 맞나요?", "장부에 적힌 금액이 영수증의 합계와 같은지 봐 주세요. 3건입니다."],
  auto: ["이번에는 맡겨 보세요", "AI는 영수증에서 총액만 고릅니다. 장부 금액은 AI에게 알려 주지 않고, 비교는 코드가 합니다."],
  review: ["남은 2건만 봐 주세요", "코드가 맞다고 할 수 없는 지출만 사람에게 옵니다."],
  end: ["읽기는 AI, 비교는 코드, 애매한 것은 사람", "사람이 모든 영수증을 처음부터 맞춰 보지 않아도 됩니다."],
};
type Step = "film" | keyof typeof titles;
const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

function Slip({ receipt, dimmed = false }: { receipt: Receipt; dimmed?: boolean }) {
  return <article className={styles.slip} data-dimmed={dimmed}>
    <h3>{receipt.shop}<span>{receipt.card ? "카드 전표" : "영수증"}</span></h3>
    <dl>
      {receipt.lines.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      <div className={styles.total}><dt>{receipt.card ? "승인 금액" : "합계"}</dt>
        <dd>{receipt.smudged ? <span className={styles.ink}><span className={styles.srOnly}>40,000원대, 둘째 숫자가 번져 1인지 7인지 알아보기 힘든 손글씨</span>
          <span aria-hidden="true">4<svg viewBox="0 0 14 24" width="14" height="24"><path d="M3 7 L10 4 Q9 13 6 21" /></svg>,000</span></span> : won(receipt.total)}</dd></div>
      {receipt.paid && <>
        <div><dt>받은 돈</dt><dd>{won(receipt.paid)}</dd></div>
        <div><dt>거스름돈</dt><dd>{won(receipt.paid - receipt.total)}</dd></div>
      </>}
    </dl>
  </article>;
}

export default function ReceiptRoom() {
  const [step, setStep] = useState<Step>("film");
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [excluded, setExcluded] = useState<number[]>([]);
  const startedAt = useRef(0);
  const shownKey = useRef("film");
  const title = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const item = byHand[turn];
  const same = item.ledger === item.receipts[0].total;
  const autoDone = shown >= expenses.length;
  const printDone = total === print.ledger;
  const teaSum = tea.receipts.reduce((sum, receipt, index) => excluded.includes(index) ? sum : sum + receipt.total, 0);
  const teaDone = teaSum === tea.ledger;

  // The pressed button disappears with its screen, so focus moves to the new title.
  useEffect(() => {
    if (step === "hand" && turn === 0) startedAt.current = performance.now();
    const key = step + (step === "hand" ? turn : "");
    if (shownKey.current === key) return;
    shownKey.current = key;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "start" });
  }, [step, turn]);

  useEffect(() => { if (answer !== null) next.current?.focus({ preventScroll: true }); }, [answer]);

  useEffect(() => {
    if (!running || autoDone) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShown(reduced ? expenses.length : shown + 1), reduced ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [running, shown, autoDone]);

  function judge(value: boolean) {
    setAnswer(value);
    if (value === same) setRight(right + 1);
    if (turn === byHand.length - 1) setSeconds((performance.now() - startedAt.current) / 1000);
  }
  function advance() {
    setAnswer(null);
    if (turn < byHand.length - 1) setTurn(turn + 1);
    else setStep("auto");
  }
  function restart() {
    setTurn(0); setAnswer(null); setRight(0); setSeconds(0); setRunning(false); setShown(0); setTotal(null); setExcluded([]);
    setStep("hand");
  }
  const toggle = (index: number) => setExcluded(excluded.includes(index) ? excluded.filter((value) => value !== index) : [...excluded, index]);

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {step !== "end" && <button type="button" onClick={() => setStep("end")}>바로 결론 보기</button>}
        <Link href="/projects/department-ai" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body} data-step={step}>
      {step !== "film" && <>
        <div>
          <p className={styles.roomName}>영수증 확인 창구 · 지어낸 가게와 금액</p>
          <h1 id="project-preview-title">부서 AI 업무 시스템</h1>
        </div>
        <div ref={title} tabIndex={-1} className={styles.title}>
          <h2>{titles[step][0]}</h2>
          <p>{titles[step][1]}</p>
        </div>
      </>}

      {step === "film" && <>
        <div>
          <h1 id="project-preview-title">부서 AI 업무 시스템</h1>
          <p>34초 소개 영상 · AI로 만든 캐릭터와 목소리</p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setStep("hand")}>영수증 3건 직접 확인하기</button>
        <div className={styles.film}><ProjectVideo src="/project-media/department-ai-talk.mp4" poster="/project-media/department-ai-talk.webp" autoPlayAfter={1500} /></div>
      </>}

      {step === "hand" && <>
        <section className={styles.desk} aria-label={`${byHand.length}건 중 ${turn + 1}번째 지출`}>
          <div className={styles.ledger}>
            <span>장부 {turn + 1} / {byHand.length}</span>
            <p>{item.name}</p>
            <b>{won(item.ledger)}</b>
          </div>
          <Slip receipt={item.receipts[0]} />
        </section>
        {answer === null ? <div className={styles.choices} role="group" aria-label="장부와 영수증 비교">
          <button type="button" onClick={() => judge(true)}>금액이 맞아요</button>
          <button type="button" onClick={() => judge(false)}>금액이 달라요</button>
        </div> : <div className={styles.feedback}>
          <p role="status"><strong>{answer === same ? "맞게 봤어요." : "다시 보면,"}</strong> {same
            ? `합계 ${won(item.receipts[0].total)}, 장부와 같습니다.`
            : `합계는 ${won(snack.total)}입니다. 장부에는 받은 돈 ${won(snack.paid!)}을 적어 두었네요. 장부를 고쳤습니다.`}</p>
          <button ref={next} type="button" className={styles.primary} onClick={advance}>{turn < byHand.length - 1 ? "다음 영수증" : "오늘 지출 전체 보기"}</button>
        </div>}
      </>}

      {step === "auto" && <>
        <table className={styles.table}>
          <caption>오늘 지출 {expenses.length}건</caption>
          <thead><tr><th scope="col">지출</th><th scope="col">AI가 고른 총액</th><th scope="col">장부</th><th scope="col">코드 판정</th></tr></thead>
          <tbody>{expenses.map((row, index) => {
            const done = index < shown;
            return <tr key={row.id} data-state={done ? (row.ok ? "ok" : "ask") : undefined}>
              <th scope="row">{row.name}</th>
              <td>{done ? row.read : "–"}</td>
              <td>{corrected(row).toLocaleString("ko-KR")}</td>
              <td>{done ? (row.ok ? "✓ 확인됨" : "! 확인 필요") : "대기"}</td>
            </tr>;
          })}</tbody>
        </table>
        <div className={styles.feedback}>
          <p role="status">{autoDone ? <><strong>{passed}건은 확인됨, {expenses.length - passed}건은 확인 필요.</strong> 금액이 딱 맞을 때만 통과시킵니다.</>
            : running ? "영수증을 읽고 있습니다." : seconds > 0 && `방금 3건에 ${Math.max(1, Math.round(seconds))}초, 3건 중 ${right}건을 맞게 봤습니다. 실제 장부에는 하루에 50건쯤 있습니다.`}</p>
          {autoDone ? <button type="button" className={styles.primary} onClick={() => setStep("review")}>확인 필요 {expenses.length - passed}건 보기</button>
            : <button type="button" className={styles.primary} disabled={running} onClick={() => setRunning(true)}>{running ? "확인하는 중" : "AI와 코드에 맡기기"}</button>}
        </div>
      </>}

      {step === "review" && <>
        <div className={styles.cases}>
          <section className={styles.case} data-done={printDone} aria-labelledby="case-print">
            <h3 id="case-print">{print.name}<span>{printDone ? "✓ 확인됨" : "! 확인 필요"}</span></h3>
            <p>장부 {won(print.ledger)} · AI는 {print.read}원으로 읽음</p>
            <Slip receipt={print.receipts[0]} />
            <p className={styles.ask}>번진 숫자, 얼마일까요?</p>
            <div className={styles.choices} role="group" aria-label="교재 인쇄 금액 고르기">
              {[41000, 47000].map((value) => <button key={value} type="button" aria-pressed={total === value} onClick={() => setTotal(value)}>{won(value)}</button>)}
            </div>
            <p role="status">{total === null ? "" : printDone ? "10부 × 4,700원 = 47,000원. 장부와 같습니다." : "1부 가격에 10부를 곱해 보세요. 41,000원이 나오지 않습니다."}</p>
          </section>
          <section className={styles.case} data-done={teaDone} aria-labelledby="case-tea">
            <h3 id="case-tea">{tea.name}<span>{teaDone ? "✓ 확인됨" : "! 확인 필요"}</span></h3>
            <p>장부 {won(tea.ledger)} · 증빙 2장을 더하면 {won(tea.ledger * 2)}</p>
            <div className={styles.pair}>{tea.receipts.map((receipt, index) => <div key={receipt.card ? "card" : "slip"}>
              <Slip receipt={receipt} dimmed={excluded.includes(index)} />
              <button type="button" aria-pressed={excluded.includes(index)} aria-label={`${receipt.card ? "카드 전표" : "영수증"} 합계에서 빼기`} onClick={() => toggle(index)}>{excluded.includes(index) ? "뺐음 · 되돌리기" : "합계에서 빼기"}</button>
            </div>)}</div>
            <p role="status">{teaDone ? `결제 시각이 같은 한 번의 결제였습니다. 합계 ${won(teaSum)}, 장부와 같습니다.`
              : excluded.length === 2 ? "증빙이 모두 빠졌습니다. 한 장은 남겨 주세요." : `지금 합계 ${won(teaSum)}. 두 장의 결제 시각을 비교해 보세요.`}</p>
          </section>
        </div>
        <button type="button" className={styles.primary} disabled={!printDone || !teaDone} onClick={() => setStep("end")}>{printDone && teaDone ? "오늘 장부 마감하기" : "2건을 모두 확인하면 마감할 수 있어요"}</button>
      </>}

      {step === "end" && <>
        <div className={styles.facts}>
          <div><span>자동으로 확인한 지출</span><b>{Math.round(CONFIRMED / TESTED * 100)}%</b><p>10일치 {TESTED}건 중 {CONFIRMED}건. 나머지 {TESTED - CONFIRMED}건은 사람이 직접 확인합니다.</p></div>
          <div><span>틀린 금액을 잘못 통과시킨 횟수</span><b>16번</b><p>일부러 틀린 금액으로 7,110번 시험한 결과입니다. 그래서 확인된 금액도 사진과 나란히 놓고 사람이 한 번 훑어봅니다.</p></div>
        </div>
        <ul className={styles.roles}>
          <li><b>AI</b>영수증에서 총액 고르기</li>
          <li><b>코드</b>장부와 비교하고, 딱 맞을 때만 통과</li>
          <li><b>사람</b>번진 글씨, 겹친 증빙, 마지막 확인</li>
        </ul>
        <p className={styles.note}>실제 장부 10일치로 한 시험 결과이며, 부서에서 쓴 성과는 아닙니다.</p>
        <div className={styles.closing}>
          <p>부서마다 이렇게 AI, 코드, 사람이 맡을 일을 나누고 있습니다.</p>
          <button type="button" onClick={restart}>처음부터 다시</button>
        </div>
      </>}
    </div>
  </div>;
}
