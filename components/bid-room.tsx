"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { districts, mapSize } from "./bid-map";
import styles from "./bid-room.module.css";

// Sample notices with made-up schools, places and prices. Rules follow Bid Master:
// floor price = item total × assessment rate, expected profit = floor price − our cost.
const RATE = 0.88;
const HANDLED = "축산";
// side: where the speech bubble sits around the pin, chosen so that no bubble covers another pin, name or bubble.
type Notice = { school: string; hour: number; gu: string; side: "above" | "below" | "left" | "right"; group: string; cost: number; total: number; parse: string };
const notices: Notice[] = [
  { school: "서울 A초", hour: 8.2, gu: "마포구", side: "above", group: "축산", cost: 980000, total: 1250000, parse: "엑셀 규칙 파서" },
  { school: "서울 B중", hour: 9.7, gu: "노원구", side: "left", group: "축산", cost: 606000, total: 740000, parse: "구조화 데이터" },
  { school: "서울 C고", hour: 11.3, gu: "강서구", side: "below", group: "수산", cost: 0, total: 440000, parse: "엑셀 규칙 파서" },
  { school: "서울 D초", hour: 13.1, gu: "동작구", side: "below", group: "축산", cost: 628400, total: 680000, parse: "LLM 폴백" },
  { school: "서울 E초", hour: 15.5, gu: "송파구", side: "below", group: "축산", cost: 651200, total: 840000, parse: "구조화 데이터" },
  { school: "서울 F중", hour: 17.8, gu: "종로구", side: "right", group: "농산", cost: 0, total: 216000, parse: "엑셀 규칙 파서" },
];
const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const results = notices.map((notice) => {
  const floor = Math.round(notice.total * RATE);
  const profit = floor - notice.cost;
  const handled = notice.group === HANDLED;
  return { floor, profit, pick: handled && profit > 0, reason: !handled ? `${notice.group} · 취급 품목 아님` : profit > 0 ? `예상이익 +${won(profit)}` : "예상이익 마이너스" };
});
const picks = results.filter((result) => result.pick).length;
// The map lies back like a slab: squash it vertically and leave room for its thickness.
const TILT = .72;
const DEPTH = 20;
const mapHeight = mapSize.height * TILT + DEPTH;
const spot = (gu: string) => {
  const district = districts.find((item) => item.name === gu)!;
  return { left: `${district.x / mapSize.width * 100}%`, top: `${(district.y * TILT - 13) / mapHeight * 100}%` };
};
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
          <p><b>내 조건(서울 · 축산 · 남는 공고)</b>에 맞는 공고만 메일로 날아옵니다. 하루를 빨리 감아 보세요.</p>
        </div>

        <div className={styles.map} role="img" aria-label={`서울 지도: ${clock(hour)}까지 공고 ${posted.length}건, 메일 ${mailed}건`}>
          <svg viewBox={`0 0 ${mapSize.width} ${mapHeight}`} aria-hidden="true">
            <g className={styles.slab} transform={`translate(0 ${DEPTH}) scale(1 ${TILT})`}>{districts.map((district) => <path key={district.name} d={district.d} />)}</g>
            <g className={styles.land} transform={`scale(1 ${TILT})`}>{districts.map((district) => <path key={district.name} d={district.d} />)}</g>
            {districts.map((district) => <text key={district.name} x={district.x} y={district.y * TILT}
              data-posted={posted.some((notice) => notice.gu === district.name)}>{district.name}</text>)}
          </svg>
          {posted.map((notice) => {
            const { pick, reason } = results[notices.indexOf(notice)];
            return <div key={notice.school} className={styles.spot} style={spot(notice.gu)} data-pick={pick}>
              <svg className={styles.pin} viewBox="0 0 24 32" aria-hidden="true">
                <ellipse cx="17" cy="31" rx="10" ry="2.6" transform="rotate(-12 12 32)" />
                <g><path className={styles.edge} d="M14 32 4.4 19.2a12 12 0 1 1 19.2 0Z" /><path d="M12 32 2.4 19.2a12 12 0 1 1 19.2 0Z" /><circle cx="12" cy="12" r="5" /></g>
              </svg>
              <p className={styles.bubble} data-side={notice.side}><b>{clock(notice.hour)} {notice.school}</b>{pick ? "✉ " : ""}{reason}</p>
            </div>;
          })}
        </div>

        <div className={styles.controls}>
          <div className={styles.timebar}>
            <button type="button" className={styles.primary} onClick={() => { if (dayOver) setHour(START); setPlaying(true); }}>
              {moving ? "흐르는 중…" : dayOver ? "↺ 다시 보기" : "▶ 하루 빨리 감기"}
            </button>
            <label>
              <span>{clock(hour)}</span>
              <input type="range" min={START} max={END} step={.25} value={hour} aria-label="시간"
                aria-valuetext={clock(hour)} onChange={(event) => { setPlaying(false); setHour(Number(event.target.value)); }} />
            </label>
          </div>
          <div className={styles.status}>
            <p className={styles.mailbox} aria-live="polite">✉ 받은 메일 <b>{mailed}</b>건 · 올라온 공고 {posted.length}건</p>
            {dayOver && <button type="button" className={styles.primary} onClick={() => setStage("race")}>사람이 직접 찾으면? →</button>}
          </div>
        </div>

        <ol className={styles.feed} aria-label="올라온 공고">
          {posted.map((notice) => {
            const result = results[notices.indexOf(notice)];
            return <li key={notice.school} data-pick={result.pick}>
              <span>{clock(notice.hour)}</span><b>{notice.gu} · {notice.school}</b><small>{result.pick ? "✉ " : ""}{result.reason}</small>
            </li>;
          })}
        </ol>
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
