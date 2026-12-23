"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./voc-room.module.css";

// Invented conversations; most real ones were ChannelTalk phone calls, a few were chats, from several
// stores, so wording varied. Summaries stand in for the LLM. Classification: keyword rules first; a chat
// no rule catches goes to the LLM, which may only pick from the fixed category list (`ai` below).
const rules = [
  { category: "환불·반품", words: ["환불", "반품"] },
  { category: "배송 문의", words: ["안 왔", "송장", "배송"] },
  { category: "제품 불량", words: ["충전이 안", "고장"] },
  { category: "상품 문의", words: ["재고", "사이즈 문의"] },
  { category: "이벤트", words: ["쿠폰", "이벤트"] },
];
const chats = [
  {
    time: "09:12", customer: "고객 010-****-6789", channel: "📞 통화 3분 12초", store: "네이버 쇼핑",
    lines: [
      ["고객", "주문한 지 5일째인데 아직 안 왔어요. 송장 조회도 안 되고요."],
      ["상담원", "불편을 드려 죄송합니다. 확인해 보니 택배사 집하가 늦어져 내일 출고 예정입니다."],
      ["고객", "내일은 꼭 보내 주세요. 선물이라 급해요."],
    ],
    summary: "택배사 집하 지연으로 5일째 미도착. 내일 출고를 안내했고, 선물이라 빠른 발송을 원함.",
    status: "출고 안내",
  },
  {
    time: "10:47", customer: "고객 010-****-2210", channel: "📞 통화 1분 48초", store: "자사몰",
    lines: [
      ["고객", "사이즈가 안 맞아서 환불하고 싶어요. 상자는 버렸는데 괜찮을까요?"],
      ["상담원", "상자가 없어도 상품만 상하지 않았다면 반품 접수가 가능합니다."],
    ],
    summary: "사이즈 불만으로 환불 요청. 상자 없이도 반품 가능하다고 안내하고 접수함.",
    status: "처리 완료",
  },
  {
    time: "14:05", customer: "고객 010-****-0423", channel: "💬 채팅", store: "팝업스토어",
    lines: [
      ["고객", "충전기를 꽂으면 불만 깜빡이고 아무 반응이 없어요."],
      ["상담원", "사용 중 불편을 드려 죄송합니다. 새 제품으로 교환해 드리겠습니다."],
    ],
    summary: "충전 불량(표시등만 깜빡임). 새 제품 교환을 접수함.",
    status: "교환 접수",
    ai: "제품 불량",
  },
];

function classify(text: string, ai?: string) {
  for (const rule of rules) {
    const word = rule.words.find((candidate) => text.includes(candidate));
    if (word) return { category: rule.category, word };
  }
  return { category: ai ?? "기타", word: "" };
}
const results = chats.map((chat) => classify(chat.lines.filter(([who]) => who === "고객").map(([, text]) => text).join(" "), "ai" in chat ? chat.ai : undefined));
// Why a fixed list: asked three times with no list, an LLM names the same delivery chat three different ways,
// so this month's 122 delivery chats split across three labels and no trend can be read.
const llmLabels = ["배송 지연", "물류 관련", "출고 문의"];
const monthTotal = 122;
const llmSplit: [string, number][] = [["배송 지연", 47], ["물류 관련", 38], ["출고 문의", 37]];

function Highlight({ text, word }: { text: string; word: string }) {
  if (!word || !text.includes(word)) return text;
  const [before, ...rest] = text.split(word);
  return <>{before}<mark>{word}</mark>{rest.join(word)}</>;
}

const categories = [...rules.map((rule) => rule.category), "기타"];
// Sheet cells in typing order; offsets let one counter type them in one by one.
const cells = chats.map((chat, index) => [chat.time, results[index].category, chat.summary, chat.status]);
const rowEnds = cells.map((_, index) => cells.slice(0, index + 1).flat().join("").length);
const total = rowEnds[rowEnds.length - 1];

export default function VocRoom() {
  const [stage, setStage] = useState<"inbox" | "desk">("inbox");
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState(0);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState<string[]>([]);
  const [ruled, setRuled] = useState(false);
  const ruleButton = useRef<HTMLButtonElement>(null);
  const appHeading = useRef<HTMLHeadingElement>(null);
  const finished = typed >= total;
  const typing = running && !finished;
  const test = results[0];

  useEffect(() => {
    if (stage !== "desk") return;
    appHeading.current?.focus({ preventScroll: true });
    appHeading.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);

  useEffect(() => {
    if (!typing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setTyped((count) => reduced ? total : count + 2), 40);
    return () => window.clearTimeout(timer);
  }, [typing, typed]);

  function start() {
    setTyped(0);
    setRunning(true);
  }
  // The rule button appears after the third try, so hand focus to it.
  function askLlm() {
    setRuns([...runs, llmLabels[runs.length]]);
    if (runs.length === 2) requestAnimationFrame(() => ruleButton.current?.focus());
  }

  function cell(row: number, column: number) {
    const before = (row ? rowEnds[row - 1] : 0) + cells[row].slice(0, column).join("").length;
    return cells[row][column].slice(0, Math.max(0, typed - before));
  }

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {stage === "inbox" && <button type="button" onClick={() => setStage("desk")}>바로 분석기 보기</button>}
        <Link href="/projects/voc-analyzer" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>CS 상담 데스크</p>
        <h1 id="project-preview-title">VOC Counseling Analyzer</h1>
        <p>{stage === "inbox"
          ? "채널톡으로 전화가 걸려 옵니다. 통화가 끝나면 그 내용을 정리해 시트에 옮겨 적는 게 CS 담당자의 일이었습니다."
          : <>네이버 쇼핑, 자사몰, 팝업스토어… 판매처도 여러 곳이고 배송·상품·환불·이벤트까지 문의 종류도 많아서, 표현이 제각각이라 키워드 규칙만으로는 다 잡히지 않았습니다. 그래서 <strong>규칙에 걸리면 규칙으로, 안 걸리는 상담은 AI가 정해 둔 분류 목록 안에서</strong> 고르게 했습니다. 먼저 첫 상담을 직접 분류해 보세요.</>}</p>
      </div>

      {stage === "inbox" ? <section className={styles.inbox} aria-labelledby="inbox-title">
        <div className={styles.ringing}>
          <span className={styles.ring} aria-hidden="true">📞</span>
          <div>
            <h2 id="inbox-title">채널톡 전화가 왔습니다</h2>
            <p>{chats[0].customer} · 오늘 상담 {chats.length}건 중 통화 {chats.filter((chat) => chat.channel.startsWith("📞")).length}건</p>
          </div>
          <button type="button" className={styles.answer} onClick={() => setStage("desk")}>전화 받기</button>
        </div>
      </section>

      : <div className={styles.app}>
        <div className={styles.titlebar}>
          <span aria-hidden="true">● ● ●</span>
          <h2 ref={appHeading} tabIndex={-1}>VOC Analyzer.exe</h2>
          <button type="button" className={styles.start} onClick={start} disabled={typing}>
            {typing ? "분석 중…" : finished ? "다시 분석" : picked ? "나머지는 분석기에게 →" : "분석 실행"}
          </button>
        </div>
        {!running && <div className={styles.pick} role="group" aria-label="첫 상담 직접 분류하기">
          <span>첫 상담(09:12)은 어떤 분류일까요?</span>
          {categories.map((category) => <button key={category} type="button" aria-pressed={picked === category}
            onClick={() => setPicked(category)}>{category}</button>)}
        </div>}
        <div className={styles.panes}>
          <section className={styles.chats} aria-label="오늘 상담 3건">
            {chats.map((chat, index) => {
              const result = results[index];
              const analyzed = typed >= rowEnds[index];
              const reading = typing && !analyzed && (index === 0 || typed >= rowEnds[index - 1]);
              return <article key={chat.time} data-analyzed={analyzed}>
                <header><span><b>{chat.channel}</b> · {chat.store} · {chat.time} · {chat.customer}</span><small>개인정보 가림</small></header>
                {analyzed ? <div className={styles.card}>
                  <p><span className={styles.tag} data-kind="llm">요약 · LLM</span> {chat.summary}</p>
                  <p>{result.word
                    ? <><span className={styles.tag} data-kind="rule">분류 · 규칙</span> <b>{result.category}</b> <small>“{result.word}” 포함</small></>
                    : <><span className={styles.tag} data-kind="llm">분류 · AI</span> <b>{result.category}</b> <small>규칙에 안 걸려 AI가 분류 목록 안에서 고름</small></>}</p>
                </div> : <ul className={styles.lines}>
                  {chat.lines.map(([who, text]) => <li key={text} data-who={who}><b>{who}</b> {who === "고객" ? <Highlight text={text} word={reading ? result.word : ""} /> : text}</li>)}
                </ul>}
              </article>;
            })}
          </section>

          <section className={styles.sheet} aria-labelledby="sheet-title">
            <h2 id="sheet-title"><span aria-hidden="true">▦</span> CS 상담일지 · Google Sheets</h2>
            <div className={styles.grid} role="table" aria-label="CS 상담일지" aria-busy={typing}>
              <div role="row" className={styles.head}>
                {["시간", "분류", "요약", "처리"].map((name) => <span role="columnheader" key={name}>{name}</span>)}
              </div>
              {chats.map((chat, row) => {
                const started = typed > (row ? rowEnds[row - 1] : 0);
                if (!started && !(row === 0 && picked)) return null;
                return <div role="row" key={chat.time} className={styles.row}>
                  <span role="cell">{started ? cell(row, 0) : chat.time}</span>
                  <span role="cell">{row === 0 && picked && (!started || picked !== results[0].category && cell(0, 1))
                    ? <>{started && <>{cell(0, 1)} </>}<s data-mine={!started}>{picked} (직접)</s></> : cell(row, 1)}</span>
                  <span role="cell">{started ? cell(row, 2) : <i>요약하려면 상담을 다시 읽어야 해요</i>}</span>
                  <span role="cell">{cell(row, 3)}</span>
                </div>;
              })}
              {!typed && !picked && <p className={styles.empty}>분석 결과가 팀이 이미 쓰는 시트로 쌓입니다.</p>}
            </div>
          </section>
        </div>
      </div>}

      {finished && <details className={styles.why}>
        <summary>분류를 AI에게 기준 없이 맡기면? 같은 상담을 세 번 맡겨 보세요</summary>
        <div className={styles.test}>
          <div className={styles.testActions}>
            <button type="button" className={styles.start} onClick={askLlm} disabled={runs.length === llmLabels.length}>
              AI에게 기준 없이 맡기기 ({runs.length}/{llmLabels.length})
            </button>
            {runs.length === llmLabels.length && <button ref={ruleButton} type="button" className={styles.start} data-kind="rule" onClick={() => setRuled(true)} disabled={ruled}>
              기준 적용하기
            </button>}
          </div>
          <ol className={styles.runs} aria-live="polite">
            {runs.map((label, index) => <li key={label}>
              <span>{index + 1}번째</span>
              <span className={styles.tag} data-kind="llm">AI</span> <b data-off={ruled}>{label}</b>
              {ruled && <>→ <span className={styles.tag} data-kind="rule">기준</span> <b>{test.category}</b> <small>규칙 “{test.word}” 포함</small></>}
            </li>)}
          </ol>
          {runs.length === llmLabels.length && <figure className={styles.month}>
            <figcaption aria-live="polite">{ruled
              ? `규칙에 걸리면 규칙으로, 애매한 상담만 AI가 정해 둔 분류 목록 안에서 고릅니다. 이번 달 배송 상담 ${monthTotal}건이 한 칸에 모여 지난달과 비교할 수 있습니다.`
              : `이번 달 배송 상담 ${monthTotal}건이 세 칸으로 쪼개져, 늘었는지 줄었는지 알 수 없습니다.`}</figcaption>
            <ul data-ruled={ruled}>
              {(ruled ? [[test.category, monthTotal] as [string, number]] : llmSplit).map(([label, count]) => <li key={label}>
                <span>{label}</span><i style={{ width: `${count / monthTotal * 100}%` }} /><b>{count}건</b>
              </li>)}
            </ul>
          </figure>}
        </div>
      </details>}

      <dl className={styles.facts}>
        <div><dt>반복 업무</dt><dd>약 40% 절감</dd></div>
        <div><dt>배포</dt><dd>설치 없이 실행 파일 하나</dd></div>
        <div><dt>결과 위치</dt><dd>팀의 Google Sheets</dd></div>
      </dl>
    </div>
  </div>;
}
