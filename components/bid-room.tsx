"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./bid-room.module.css";

// Sample notices with made-up schools and prices. Rules follow Bid Master:
// floor price = item total × assessment rate, expected profit = floor price − our cost.
const RATE = 0.88;
const HANDLED = "축산";
type Item = { raw: string; std: string; price: number; qty: number };
type Notice = { school: string; source: "구조화 데이터" | "엑셀 규칙 파서" | "LLM 폴백"; group: string; cost: number; items: Item[] };
const notices: Notice[] = [
  { school: "서울 A초", source: "엑셀 규칙 파서", group: "축산", cost: 980000, items: [
    { raw: "한우양지(국거리용) 1kg", std: "쇠고기 › 양지", price: 18000, qty: 30 },
    { raw: "돈육 앞다리 다짐", std: "돼지고기 › 앞다리", price: 9000, qty: 40 },
    { raw: "계육 닭가슴살(냉장)", std: "닭고기 › 가슴살", price: 7000, qty: 50 },
  ] },
  { school: "경기 B중", source: "구조화 데이터", group: "축산", cost: 606000, items: [
    { raw: "소고기 우둔 슬라이스", std: "쇠고기 › 우둔", price: 22000, qty: 20 },
    { raw: "돈삼겹 구이용", std: "돼지고기 › 삼겹살", price: 15000, qty: 20 },
  ] },
  { school: "서울 C고", source: "엑셀 규칙 파서", group: "수산", cost: 0, items: [
    { raw: "고등어 순살 필렛", std: "수산 › 고등어", price: 6000, qty: 40 },
    { raw: "오징어 링 냉동", std: "수산 › 오징어", price: 8000, qty: 25 },
  ] },
  { school: "경기 D초", source: "LLM 폴백", group: "축산", cost: 628400, items: [
    { raw: "우사태 (장조림)", std: "쇠고기 › 사태", price: 16000, qty: 25 },
    { raw: "돈 목살-구이", std: "돼지고기 › 목심", price: 14000, qty: 20 },
  ] },
  { school: "서울 E초", source: "구조화 데이터", group: "축산", cost: 651200, items: [
    { raw: "한우 불고기감", std: "쇠고기 › 불고기", price: 20000, qty: 15 },
    { raw: "닭다리살 정육", std: "닭고기 › 다리살", price: 8000, qty: 40 },
    { raw: "돈등심 돈까스용", std: "돼지고기 › 등심", price: 11000, qty: 20 },
  ] },
  { school: "경기 F중", source: "엑셀 규칙 파서", group: "농산", cost: 0, items: [
    { raw: "감자(특) 10kg", std: "농산 › 감자", price: 21000, qty: 6 },
    { raw: "깐양파", std: "농산 › 양파", price: 3000, qty: 30 },
  ] },
];

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
function judge(notice: Notice) {
  const total = notice.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const floor = Math.round(total * RATE);
  const profit = floor - notice.cost;
  const handled = notice.group === HANDLED;
  return { total, floor, profit, pick: handled && profit > 0, reason: !handled ? "취급 품목 아님" : profit > 0 ? "검토 대상" : "예상이익 마이너스" };
}
const results = notices.map(judge);
const picks = results.filter((result) => result.pick).length;
const peakCounts = [2, 4, notices.length, 5, 3, 2];
const sheets = [
  { heading: "현품설명서", columns: ["No.", "품명/규격", "단가", "수량"], numbered: true },
  null,
  { heading: "수산물 발주 내역", columns: ["식품명", "예정 단가", "신청량"], numbered: false },
  { heading: "급식실 요청자료", columns: ["가", "나", "다"], numbered: false },
  null,
  { heading: "농산물 납품 목록", columns: ["순번", "품목", "단가(원)", "수량"], numbered: true },
];
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

export default function BidRoom() {
  const [opened, setOpened] = useState(false);
  const [read, setRead] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => true);
  const notice = selected === null ? null : notices[selected];
  const result = selected === null ? null : results[selected];
  const sheet = selected === null ? null : sheets[selected];
  const fallback = notice?.source === "LLM 폴백";
  const shown = selected !== null && read.includes(selected);
  const finished = read.length === notices.length;

  function focusHeading() {
    const target = heading.current;
    target?.focus({ preventScroll: true });
    // On phones the sheet sits under the inbox; "nearest" would leave only its title peeking at the bottom.
    if (target) target.scrollIntoView({ block: target.getBoundingClientRect().top > window.innerHeight * .6 ? "start" : "nearest" });
  }
  useEffect(() => {
    if (opened) focusHeading();
  }, [opened, selected]);
  // When reading finishes the 읽기 button vanishes (focus falls to body); leave focus alone if the visitor moved on.
  useEffect(() => {
    if (shown && (!document.activeElement || document.activeElement === document.body)) focusHeading();
  }, [shown]);

  useEffect(() => {
    if (!step || selected === null || shown) return;
    const lastStep = fallback ? 4 : 3;
    const timer = window.setTimeout(() => {
      if (reduced || step === lastStep) {
        setRead((previous) => [...previous, selected]);
        setStep(0);
      } else {
        setStep(step + 1);
      }
    }, reduced ? 0 : 850);
    return () => window.clearTimeout(timer);
  }, [fallback, reduced, selected, shown, step]);

  function openNotice(index: number) {
    if (index === selected) return;
    setStep(0);
    setSelected(index);
    if (!sheets[index] && !read.includes(index)) setRead([...read, index]);
  }

  const steps = fallback
    ? ["머리글 줄을 찾지 못했습니다", "표준 열을 연결하지 못했습니다", "번호 열을 판별하지 못했습니다", "마지막 수단: LLM에게 넘김"]
    : ["머리글 줄을 찾았습니다", "열 이름을 품목·단가·수량에 연결했습니다", sheet?.numbered ? "번호 열을 품목에서 제외했습니다" : "번호 열이 없는 양식입니다"];

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {!opened && <button type="button" onClick={() => setOpened(true)}>바로 분류대 보기</button>}
        <Link href="/projects/bid-master" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>입찰 분류대</p>
        <h1 id="project-preview-title">Bid Master</h1>
        <p>{opened ? "공고를 골라 학교마다 다른 첨부 양식을 읽어 보세요." : "18일부터 23일까지, 이 6일에 학교급식 공고가 몰립니다."}</p>
        <p><strong>{finished ? "공고 검토 3~4시간 → 30분" : "공고 검토 3~4시간"}</strong></p>
        <p>샘플 데이터</p>
      </div>

      {!opened ? <section className={styles.calendar} aria-labelledby="calendar-title">
        <h2 id="calendar-title">11월 공고 달력</h2>
        <ol>
          {Array.from({ length: 30 }, (_, index) => {
            const day = index + 1;
            const count = peakCounts[day - 18];
            return <li key={day} data-peak={Boolean(count)}>
              {day === 20
                ? <button type="button" aria-label={`11월 20일 공고 ${count}건`} onClick={() => setOpened(true)}>
                    {day}<small>{count}건</small>
                  </button>
                : <span>{day}{count && <small>{count}건</small>}</span>}
            </li>;
          })}
        </ol>
      </section> : <>
      <section className={styles.inbox} aria-labelledby="inbox-title">
        <h2 id="inbox-title" ref={selected === null ? heading : undefined} tabIndex={-1}>11월 20일 공고 {notices.length}건 · 취급: {HANDLED}</h2>
        <ol>
          {notices.map((item, index) => {
            const state = !read.includes(index) ? "wait" : results[index].pick ? "pick" : "drop";
            return <li key={item.school}>
              <button type="button" data-state={state} aria-pressed={selected === index}
                onClick={() => openNotice(index)}>
                <span className={styles.school}>{item.school} <small>{item.group}</small></span>
                <span className={styles.source} data-source={item.source}>{item.source}</span>
                <span className={styles.verdict}>{state === "wait" ? "대기" : results[index].reason}</span>
              </button>
            </li>;
          })}
        </ol>
        <p className={styles.mail} data-on={finished} aria-live="polite">
          {finished ? `✉ 검토 대상 ${picks}건을 담당자 메일로 보냈습니다` : "분류가 끝나면 검토 대상만 메일로 보냅니다"}
        </p>
      </section>

      {notice && result && <section className={styles.sheet} aria-labelledby="sheet-title">
        <h2 id="sheet-title" ref={heading} tabIndex={-1}>{shown ? "분류 결과" : "첨부 현품설명서"} · {notice.school}{shown && ` · ${result.reason}`}</h2>
        {!shown && sheet && <>
          <div className={styles.tableScroll} role="region" aria-label="학교 첨부 엑셀" tabIndex={0}>
            <table className={styles.excel}>
              <tbody>
                <tr><td colSpan={sheet.columns.length}>{notice.school} · {sheet.heading}</td></tr>
                <tr><td colSpan={sheet.columns.length}>11월 20일</td></tr>
                <tr data-mark={step === 1 && !fallback}>
                  {sheet.columns.map((column, index) => <th key={column} scope="col" data-mark={!fallback && (step === 2 ? !sheet.numbered || index > 0 : step === 3 && sheet.numbered && index === 0)}>{column}</th>)}
                </tr>
                {notice.items.map((item, index) => <tr key={item.raw}>
                  {sheet.numbered && <td data-mark={step === 3}>{index + 1}</td>}
                  <td>{item.raw}</td><td>{item.price.toLocaleString("ko-KR")}</td><td>{item.qty}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <div className={styles.readActions}>
            <button type="button" className={styles.start} aria-disabled={step > 0} onClick={() => {
              if (step) return;
              if (reduced && selected !== null) setRead([...read, selected]);
              else setStep(1);
            }}>읽기</button>
            <p role="status" data-failed={fallback && step > 0 && step < 4}>
              {step > 0 ? steps[step - 1] : "첨부 양식에서 머리글과 품목 열을 찾습니다."}
            </p>
          </div>
        </>}
        {shown && <>
          {fallback && <p className={styles.placeholder}>머리글·표준 열·번호 열을 규칙으로 판별하지 못했습니다. 마지막 수단인 LLM으로 읽었습니다.</p>}
          <div className={styles.tableScroll} role="region" aria-label="표준 품목" tabIndex={0}><table>
            <thead><tr><th scope="col">학교가 쓴 표기</th><th scope="col">표준 품목</th><th scope="col">금액</th></tr></thead>
            <tbody>
              {notice.items.map((item) => <tr key={item.raw}>
                <td>{item.raw}</td>
                <td><span className={styles.code} data-handled={notice.group === HANDLED}>{item.std}</span></td>
                <td>{won(item.price * item.qty)}</td>
              </tr>)}
            </tbody>
          </table></div>
          {notice.group === HANDLED ? <dl className={styles.calc}>
            <div><dt>품목 합계</dt><dd>{won(result.total)}</dd></div>
            <div><dt>하한가 (× 사정률 {RATE * 100}%)</dt><dd>{won(result.floor)}</dd></div>
            <div><dt>내 물품가</dt><dd>− {won(notice.cost)}</dd></div>
            <div data-profit={result.profit > 0 ? "plus" : "minus"}><dt>예상이익</dt><dd>{result.profit > 0 ? "+" : "−"} {won(Math.abs(result.profit))}</dd></div>
          </dl> : <p className={styles.skip}>표준 품목이 {notice.group}이라 계산 전에 제외했습니다.</p>}
          {/* The sheet comes after the inbox in tab order, so give keyboard users a way on to the next notice. */}
          {!finished && <button type="button" className={styles.start} onClick={() => openNotice(notices.findIndex((_, index) => !read.includes(index)))}>다음 공고 보기 →</button>}
        </>}
      </section>}
      </>}
    </div>
  </div>;
}
