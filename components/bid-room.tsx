"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./bid-room.module.css";

// Sample notices with made-up schools, places and prices. Rules follow Bid Master:
// floor price = item total × assessment rate, expected profit = floor price − our cost.
const RATE = 0.88;
const HANDLED = "축산";
type Notice = { school: string; hour: number; x: number; y: number; group: string; cost: number; total: number; parse: string };
const notices: Notice[] = [
  { school: "서울 A초", hour: 8.2, x: 47, y: 44, group: "축산", cost: 980000, total: 1250000, parse: "엑셀 규칙 파서" },
  { school: "경기 B중", hour: 9.7, x: 70, y: 26, group: "축산", cost: 606000, total: 740000, parse: "구조화 데이터" },
  { school: "서울 C고", hour: 11.3, x: 56, y: 52, group: "수산", cost: 0, total: 440000, parse: "엑셀 규칙 파서" },
  { school: "경기 D초", hour: 13.1, x: 24, y: 62, group: "축산", cost: 628400, total: 680000, parse: "LLM 폴백" },
  { school: "서울 E초", hour: 15.5, x: 40, y: 36, group: "축산", cost: 651200, total: 840000, parse: "구조화 데이터" },
  { school: "경기 F중", hour: 17.8, x: 66, y: 76, group: "농산", cost: 0, total: 216000, parse: "엑셀 규칙 파서" },
];
const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const results = notices.map((notice) => {
  const floor = Math.round(notice.total * RATE);
  const profit = floor - notice.cost;
  const handled = notice.group === HANDLED;
  return { floor, profit, pick: handled && profit > 0, reason: !handled ? `${notice.group} · 취급 품목 아님` : profit > 0 ? `예상이익 +${won(profit)}` : "예상이익 마이너스" };
});
const picks = results.filter((result) => result.pick).length;
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round(hour % 1 * 60)).padStart(2, "0")}`;
const START = 7;
const END = 19;

// The race: what a person repeats by hand versus one scheduled Bid Master run (illustrative steps).
const manual = [
  "입찰 사이트 접속 · 로그인",
  "지역별 공고 목록 넘겨 보기",
  ...notices.map((notice) => `${notice.school} 첨부 엑셀 열기`),
  "품목·단가·수량 옮겨 적기",
  "단가 × 수량 × 평가율 계산",
  "넣을 공고 골라 메모",
];
const automatic = ["새 공고·첨부 자동 수집", "품목명을 표준 코드로 정리", "취급 품목·예상이익 판별", `검토할 ${picks}건만 메일 발송`];
const MANUAL_MS = 700;
const AUTO_MS = 650;
const autoFinishTick = Math.ceil(automatic.length * AUTO_MS / MANUAL_MS);

export default function BidRoom() {
  const [stage, setStage] = useState<"map" | "race" | "summary">("map");
  const [hour, setHour] = useState(START);
  const [playing, setPlaying] = useState(false);
  const [racing, setRacing] = useState(false);
  const [tick, setTick] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const posted = notices.filter((notice) => notice.hour <= hour);
  const mailed = notices.filter((notice, index) => notice.hour <= hour && results[index].pick).length;
  const dayOver = hour >= END;
  const raceDone = tick >= manual.length;
  const moving = playing && !dayOver;
  const running = racing && !raceDone;

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [stage]);

  useEffect(() => {
    if (!moving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setHour((value) => reduced ? END : Math.min(END, value + .25)), 60);
    return () => clearTimeout(timer);
  }, [moving, hour]);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setTick((value) => value + 1), MANUAL_MS);
    return () => clearTimeout(timer);
  }, [running, tick]);

  const autoDone = Math.min(automatic.length, Math.floor(tick * MANUAL_MS / AUTO_MS));

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {stage !== "summary" && <button type="button" onClick={() => setStage("summary")}>바로 정리 보기</button>}
        <Link href="/projects/bid-master" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>

    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>BidMaster · 입찰 공고 알림</p>
        <h1 id="project-preview-title">Bid Master</h1>
        <ol className={styles.steps} aria-label="진행 단계">
          {["하루 빨리 감기", "사람 vs BidMaster", "오늘의 정리"].map((label, index) => <li key={label}
            aria-current={["map", "race", "summary"][index] === stage ? "step" : undefined}>{index + 1}. {label}</li>)}
        </ol>
      </div>

      {stage === "map" && <section className={styles.mapStage} aria-labelledby="map-title">
        <div className={styles.copy}>
          <h2 id="map-title" ref={heading} tabIndex={-1}>학교 급식 입찰 공고는 하루 종일, 여기저기서 올라옵니다</h2>
          <p>시간 막대를 끌거나 재생해 하루를 빨리 감아 보세요. <b>내 조건(서울·경기 · 축산 · 남는 공고)</b>에 맞는 공고만 메일로 날아옵니다.</p>
          <div className={styles.timebar}>
            <button type="button" className={styles.primary} onClick={() => { if (dayOver) setHour(START); setPlaying(true); }} aria-pressed={moving}>
              {moving ? "흐르는 중…" : dayOver ? "↺ 다시 보기" : "▶ 하루 빨리 감기"}
            </button>
            <label>
              <span>{clock(hour)}</span>
              <input type="range" min={START} max={END} step={.25} value={hour} aria-label="시간"
                aria-valuetext={clock(hour)} onChange={(event) => { setPlaying(false); setHour(Number(event.target.value)); }} />
            </label>
          </div>
          <p className={styles.mailbox} aria-live="polite">✉ 받은 메일 <b>{mailed}</b>건 · 올라온 공고 {posted.length}건</p>
          {dayOver && <button type="button" className={styles.primary} onClick={() => setStage("race")}>사람이 직접 찾으면? →</button>}
        </div>

        <div className={styles.map} role="img" aria-label={`지도 예시: ${clock(hour)}까지 공고 ${posted.length}건, 메일 ${mailed}건`}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path className={styles.gyeonggi} d="M14 30 C10 14 34 6 52 8 C72 6 92 16 90 38 C96 58 88 84 66 90 C44 96 18 90 12 72 C4 58 16 46 14 30Z" />
            <path className={styles.seoul} d="M32 38 C34 30 48 28 58 32 C66 34 68 44 64 52 C60 60 44 62 36 56 C30 52 30 44 32 38Z" />
            <path className={styles.river} d="M8 50 C24 46 36 50 48 47 C60 44 74 48 94 42" />
            <text x="35" y="59">서울</text><text x="16" y="24">경기</text>
          </svg>
          {notices.map((notice, index) => notice.hour <= hour && <span key={notice.school} className={styles.pin}
            data-pick={results[index].pick} style={{ left: `${notice.x}%`, top: `${notice.y}%` } as CSSProperties}>
            <b>{results[index].pick ? "✉" : "•"}</b>
            <span>{notice.school}<small>{clock(notice.hour)} · {results[index].reason}</small></span>
          </span>)}
          <span className={styles.clock} aria-hidden="true">{clock(hour)}</span>
        </div>
      </section>}

      {stage === "race" && <section className={styles.race} aria-labelledby="race-title">
        <div className={styles.copy}>
          <h2 id="race-title" ref={heading} tabIndex={-1}>같은 공고 {notices.length}건, 누가 먼저 고를까요?</h2>
          <p>왼쪽은 사람이 매일 하던 순서, 오른쪽은 BidMaster가 정해진 시간에 혼자 하는 일입니다. 단계는 예시입니다.</p>
          {!racing ? <button type="button" className={styles.primary} onClick={() => setRacing(true)}>출발</button>
            : raceDone && <button type="button" className={styles.primary} onClick={() => setStage("summary")}>오늘의 정리 보기 →</button>}
        </div>
        <div className={styles.lanes}>
          <article data-lane="manual" aria-label="사람이 직접 찾기">
            <h3>🙋 사람이 직접 <small>{Math.min(tick, manual.length)} / {manual.length} 단계</small></h3>
            <ol>{manual.map((step, index) => <li key={step} data-state={index < tick ? "done" : index === tick && running ? "now" : "todo"}>{step}</li>)}</ol>
            <div className={styles.meter}><i style={{ width: `${Math.min(tick, manual.length) / manual.length * 100}%` }} /></div>
          </article>
          <article data-lane="auto" aria-label="BidMaster 자동 알림">
            <h3>⚡ BidMaster <small>{autoDone === automatic.length ? "메일 도착 ✓" : `${autoDone} / ${automatic.length} 단계`}</small></h3>
            <ol>{automatic.map((step, index) => <li key={step} data-state={index < autoDone ? "done" : index === autoDone && running ? "now" : "todo"}>{step}</li>)}</ol>
            <div className={styles.meter}><i style={{ width: `${autoDone / automatic.length * 100}%` }} /></div>
            {autoDone === automatic.length && <p className={styles.arrived}>✉ 검토할 공고 {picks}건이 메일함에 도착했습니다. 그때 사람은 아직 {manual.length - autoFinishTick}단계가 남아 있었습니다.</p>}
          </article>
        </div>
      </section>}

      {stage === "summary" && <section className={styles.summary} aria-labelledby="summary-title">
        <h2 id="summary-title" ref={heading} tabIndex={-1}>오늘의 정리</h2>
        <div className={styles.funnel}>
          <div><b>{notices.length}건</b><span>올라온 공고</span></div>
          <div><b>{notices.filter((notice) => notice.group === HANDLED).length}건</b><span>취급 품목(축산)</span></div>
          <div data-final="true"><b>{picks}건</b><span>남는 공고 → 메일</span></div>
        </div>
        <ul className={styles.mail} aria-label="메일로 받은 공고">
          {notices.map((notice, index) => results[index].pick && <li key={notice.school}>
            <b>{notice.school}</b><span>최저가 {won(results[index].floor)}</span><span className={styles.profit}>{results[index].reason}</span>
          </li>)}
        </ul>
        <ol className={styles.how}>
          <li><b>수집</b> 안정적인 곳은 API로, 파일을 내려받아야 하는 곳만 브라우저 자동화로</li>
          <li><b>정리</b> 학교마다 다른 엑셀 양식은 규칙 파서로 읽고, 안 읽히는 양식만 LLM에게</li>
          <li><b>판별</b> 품목명을 표준 코드로 맞춘 뒤 최저가(품목 합계 × 평가율 {RATE * 100}%)에서 원가를 빼 예상이익 계산</li>
          <li><b>알림</b> 조건에 맞는 공고만 정해진 시간에 이메일로</li>
        </ol>
        <p className={styles.note}>학교·금액·위치는 지어낸 예시입니다. 판별 공식은 실제 서비스와 같습니다.</p>
        <button type="button" onClick={() => { setStage("map"); setHour(START); setPlaying(false); setRacing(false); setTick(0); }}>처음부터 다시</button>
      </section>}
    </div>
  </div>;
}
