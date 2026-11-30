"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./agent-room.module.css";

// A fake shop page; positions are percentages of the browser viewport.
type Element = { id: number; label: string; x: number; y: number; w: number; h: number; kind?: string; selector: string };
type Page = "list" | "detail";
const pages: Record<Page, Element[]> = {
  list: [
    { id: 1, label: "SAMPLE SHOP", x: 4, y: 5, w: 22, h: 9, kind: "logo", selector: "a.logo" },
    { id: 2, label: "검색", x: 34, y: 5, w: 34, h: 9, kind: "search", selector: "input#q" },
    { id: 3, label: "로그인", x: 82, y: 5, w: 14, h: 9, selector: "a.login" },
    { id: 4, label: "흰 티셔츠", x: 4, y: 22, w: 28, h: 64, kind: "product", selector: "a.product[data-sku=tee-white]" },
    { id: 5, label: "청바지", x: 36, y: 22, w: 28, h: 64, kind: "product", selector: "a.product[data-sku=denim]" },
    { id: 6, label: "모자", x: 68, y: 22, w: 28, h: 64, kind: "product", selector: "a.product[data-sku=cap]" },
  ],
  detail: [
    { id: 1, label: "← 목록", x: 4, y: 5, w: 16, h: 9, selector: "a.back" },
    { id: 2, label: "S", x: 52, y: 40, w: 9, h: 11, kind: "size", selector: "button.size[value=S]" },
    { id: 3, label: "M", x: 63, y: 40, w: 9, h: 11, kind: "size", selector: "button.size[value=M]" },
    { id: 4, label: "L", x: 74, y: 40, w: 9, h: 11, kind: "size", selector: "button.size[value=L]" },
    { id: 5, label: "장바구니 담기", x: 52, y: 60, w: 31, h: 12, kind: "primary", selector: "button.add-to-cart" },
    { id: 6, label: "바로 구매", x: 52, y: 76, w: 31, h: 11, selector: "button.buy-now" },
  ],
};
const plan = ["흰 티셔츠 상품 찾기", "사이즈 M 고르기", "장바구니에 담기"];
const actions = [
  { page: "list", target: 4 },
  { page: "detail", target: 3 },
  { page: "detail", target: 5 },
] as const;
const fallbacks = ["학습된 셀렉터", "Vision (LLaVA)", "텍스트 매칭", "좌표 클릭"];
// Made-up order rows with masked names; the point is that this screen cannot leave the PC.
const orders = [
  ["#10231", "김○○", "010-****-1234", "서울 마포구 ○○로"],
  ["#10232", "이○○", "010-****-5678", "경기 성남시 ○○길"],
  ["#10233", "박○○", "010-****-9012", "부산 해운대구 ○○로"],
];
// "Where is the white tee?" asked as coordinates: the model guesses pixels and misses (viewport is 1280×800).
const misses = [{ x: 18, y: 14 }, { x: 52, y: 74 }, { x: 84, y: 40 }];
const tee = pages.list[3];
const center = (item: Element): CSSProperties => ({ left: `${item.x + item.w / 2}%`, top: `${item.y + item.h / 2}%` });

// step: 0 idle, 1 plan, then per action: mark → click (2 sub-steps), last = saved
const LAST = 2 + actions.length * 2;
type Stage = "gate" | "ask" | "run";

function Browser({ page, url, marks, picked, size, added, cursor, clicked, children }: {
  page: Page; url: string; marks: boolean; picked: number | null; size: string | null; added: boolean;
  cursor: CSSProperties; clicked: boolean; children?: ReactNode;
}) {
  return <>
    <div className={styles.bar}><span aria-hidden="true">● ● ●</span><span className={styles.url}>{url}</span></div>
    <div className={styles.viewport} data-page={page} aria-label="에이전트가 조작하는 화면" role="img">
      {pages[page].map((item) => <div key={`${page}-${item.id}`} className={styles.el} data-kind={item.kind}
        data-picked={item.id === picked}
        data-selected={item.kind === "size" && item.label === size}
        style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%`, height: `${item.h}%` }}>
        {item.kind === "product" && <span className={styles.photo} data-sku={item.label} />}
        <span>{item.label}</span>
        {marks && <b className={styles.mark}>{item.id}</b>}
      </div>)}
      {page === "detail" && <div className={styles.hero}><span className={styles.photo} data-sku="흰 티셔츠" /></div>}
      {added && <p className={styles.toast}>장바구니에 담았습니다 ✓</p>}
      {children}
      <span className={styles.cursor} style={cursor} data-click={clicked} aria-hidden="true" />
    </div>
  </>;
}

export default function AgentRoom() {
  const [stage, setStage] = useState<Stage>("gate");
  const [sent, setSent] = useState(false);
  const [ask, setAsk] = useState<"coord" | "mark" | null>(null);
  const [tries, setTries] = useState(0);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [learned, setLearned] = useState<string[]>([]);
  const [usedMemory, setUsedMemory] = useState(false);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  // The button that moved the visitor on disappears, so focus the new stage's heading.
  useEffect(() => {
    if (stage === "gate") return;
    stageHeading.current?.focus({ preventScroll: true });
    stageHeading.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);

  // Coordinates: three wrong guesses in turn. Numbers: marks appear, then one pick that hits.
  const askDone = ask === "coord" ? tries >= misses.length : tries >= 1;
  useEffect(() => {
    if (!ask || askDone) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setTries(reduced ? misses.length : tries + 1), reduced ? 0 : 800);
    return () => window.clearTimeout(timer);
  }, [ask, askDone, tries]);

  useEffect(() => {
    if (!running) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (step >= LAST) {
        setRunning(false);
        setLearned(actions.map((action) => pages[action.page].find((item) => item.id === action.target)!.selector));
        return;
      }
      setStep(reduced ? LAST : step + 1);
    }, reduced ? 0 : usedMemory ? 450 : 1000);
    return () => window.clearTimeout(timer);
  }, [running, step, usedMemory]);

  function send() {
    setSent(true);
    requestAnimationFrame(() => nextButton.current?.focus());
  }
  function askBy(mode: "coord" | "mark") {
    setTries(0);
    setAsk(mode);
  }
  function start() {
    setStage("run");
    setUsedMemory(learned.length > 0);
    setStep(1);
    setRunning(true);
  }

  const index = Math.min(actions.length - 1, Math.max(0, Math.floor((step - 2) / 2)));
  const action = actions[index];
  const clicked = step >= 3 && (step - 2) % 2 === 1;
  const acting = step >= 2 && step < LAST;
  // The click happens on the current page; the next action starts on its own page.
  const page = action.page;
  const size = step >= 5 ? "M" : null;
  const added = step >= LAST - 1 && step > 0;
  const target = pages[action.page].find((item) => item.id === action.target)!;
  const showMarks = acting && !clicked && !usedMemory;
  const idleCursor = { left: "88%", top: "92%" };
  const miss = misses[Math.min(tries, misses.length) - 1];
  const askCursor = ask === "coord" && miss ? { left: `${miss.x}%`, top: `${miss.y}%` } : ask === "mark" && tries ? center(tee) : idleCursor;

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {stage !== "run" && <button type="button" onClick={() => setStage("run")}>바로 실행해 보기</button>}
        <Link href="/projects/local-browser-agent" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <section className={styles.side}>
        <p className={styles.roomName}>로컬 AI 작업실</p>
        <h1 id="project-preview-title">Local Browser Agent</h1>

        {stage === "gate" && <>
          <p className={styles.lead}>브라우저를 대신 조작하는 AI는 화면을 봐야 합니다. <strong>그런데 그 화면이 고객 주문 내역이라면?</strong></p>
          <button type="button" className={styles.start} onClick={send} disabled={sent}>클라우드 AI에 이 화면 보내기</button>
          <p className={styles.say} aria-live="polite">{sent && "막혔습니다. 이름·연락처·주소가 찍힌 화면을 외부 API로 보내는 데 고객 동의를 받을 수 없습니다. 그래서 모델을 이 PC 안에서 돌립니다."}</p>
          {sent && <button ref={nextButton} type="button" className={styles.start} onClick={() => setStage("ask")}>이 PC 안의 모델로 →</button>}
        </>}

        {stage === "ask" && <>
          <h2 ref={stageHeading} tabIndex={-1} className={styles.stageTitle}>모델에게 어떻게 물을까요?</h2>
          <p className={styles.lead}>목표는 <strong>“흰 티셔츠 클릭”</strong>. 같은 로컬 모델에게 두 가지로 물어보세요.</p>
          <div className={styles.askActions} role="group" aria-label="묻는 방법">
            <button type="button" aria-pressed={ask === "coord"} onClick={() => askBy("coord")}>좌표로 묻기</button>
            <button type="button" aria-pressed={ask === "mark"} onClick={() => askBy("mark")}>번호로 묻기</button>
          </div>
          <p className={styles.say} aria-live="polite">
            {ask === "coord" ? `“흰 티셔츠는 화면 어디?” → 좌표 추측 ${misses.slice(0, tries).map((point) => `(${Math.round(point.x * 12.8)}, ${Math.round(point.y * 8)})`).join(", ")} ${askDone ? "모두 빗나감. 흰 티셔츠는 (230, 432) 근처. 화면 전체가 답의 후보라 틀리기 쉽습니다." : "빗나감…"}`
              : ask === "mark" ? (askDone ? "“1~6번 중 몇 번?” → 4번. 후보 6개 중에서 고르니 한 번에 맞힙니다." : "클릭할 수 있는 요소에 번호를 붙여 보여 줍니다…")
              : "같은 모델이라도 묻는 방식에 따라 결과가 달라집니다."}
          </p>
          {ask === "mark" && askDone && <button type="button" className={styles.start} onClick={start}>이 방식으로 끝까지 실행 →</button>}
        </>}

        {stage === "run" && <>
          <p className={styles.lead}>고객 화면을 밖으로 보내지 않습니다. <strong>내 PC의 모델이 화면에 붙인 번호 중 하나를 고릅니다.</strong></p>
          <h2 ref={stageHeading} tabIndex={-1} className={styles.goal}><span>목표</span> 흰 티셔츠 M 사이즈를 장바구니에 담아 줘</h2>
          <button type="button" className={styles.start} onClick={start} disabled={running}>
            {running ? "실행 중…" : learned.length ? "다시 실행 (학습된 경로)" : "실행"}
          </button>

          <ol className={styles.plan} aria-label="Qwen2.5 실행 계획">
            {plan.map((item, i) => <li key={item} data-state={step < 1 ? "wait" : added || i < index ? "done" : i === index && acting ? "active" : "plan"}>{item}</li>)}
          </ol>

          <div className={styles.fallback} aria-label="클릭 대상 찾는 순서">
            {fallbacks.map((item, i) => <span key={item} data-on={acting && (usedMemory ? i === 0 : i === 1)}>{i + 1}. {item}</span>)}
          </div>
        </>}
        <p className={styles.network}><span aria-hidden="true">●</span> {stage === "gate" && sent ? "외부 전송 차단 · 이후 모든 추론은 localhost:11434" : <>localhost:11434 · 외부 API 호출 <b>0건</b></>}</p>
      </section>

      <div className={styles.browser}>
        {stage === "gate" && <>
          <div className={styles.bar}><span aria-hidden="true">● ● ●</span><span className={styles.url}>admin.example.com/orders</span></div>
          <div className={styles.viewport}>
            <table className={styles.orders} aria-label="고객 주문 관리 화면 (가명)">
              <thead><tr><th>주문</th><th>이름</th><th>연락처</th><th>주소</th></tr></thead>
              <tbody>{orders.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
            </table>
            {sent && <p className={styles.stamp}>외부 전송 차단<small>고객 동의 없음 · 개인정보 포함</small></p>}
          </div>
        </>}

        {stage === "ask" && <Browser page="list" url="shop.example.com/" marks={ask === "mark"} picked={ask === "mark" && askDone ? tee.id : null}
          size={null} added={false} cursor={askCursor} clicked={Boolean(ask && tries)}>
          {ask === "coord" && misses.slice(0, tries).map((point) => <span key={point.x} className={styles.miss}
            style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-hidden="true">✕<small>({Math.round(point.x * 12.8)}, {Math.round(point.y * 8)})</small></span>)}
        </Browser>}

        {stage === "run" && <>
          <Browser page={page} url={`shop.example.com/${page === "list" ? "" : "products/tee-white"}`} marks={showMarks}
            picked={acting ? action.target : null} size={size} added={added}
            cursor={acting ? center(target) : idleCursor} clicked={clicked} />
          <p className={styles.say} aria-live="polite">
            {step === 0 ? "실행하면 화면 요소에 번호를 붙여 모델에게 보여 줍니다."
              : step === 1 ? "Qwen2.5가 목표를 세 단계로 나눴습니다."
              : added ? `성공한 클릭에서 셀렉터 ${actions.length}개를 거꾸로 찾아 저장했습니다.`
              : usedMemory ? `학습된 셀렉터 ${target.selector} 로 바로 클릭합니다.`
              : clicked ? `${target.id}번 “${target.label}” 클릭`
              : `LLaVA: 번호 ${pages[action.page].length}개 중 ${target.id}번을 고릅니다.`}
          </p>
          {learned.length > 0 && <ul className={styles.memory} aria-label="학습된 셀렉터 (SQLite)">
            {learned.map((selector) => <li key={selector}><code>{selector}</code><span>신뢰도 0.9</span></li>)}
          </ul>}
        </>}
      </div>
    </div>
  </div>;
}
