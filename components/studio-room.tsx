"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./studio-room.module.css";

// Sample product invented for the demo. Slot names and purposes follow Snap-p's Amazon slot table.
type Market = "us" | "jp";
type Target = "commute" | "camp";
type Source = "target" | "points" | "tone";
const copy: Record<Market, { usp: string; before: string; after: string; steps: string }> = {
  us: { usp: "Leak-proof lid.\nIce for 24 hours.", before: "Before", after: "After", steps: "Twist · Lock · Go" },
  jp: { usp: "漏れないフタ。\n24時間ひんやり。", before: "以前", after: "以後", steps: "回す・ロック・出発" },
};
// Copy that comes from the brief's target line: change the target and only these slots change.
const targetCopy: Record<Market, Record<Target, { size: string; life: string; close: string }>> = {
  us: {
    commute: { size: "20 oz · fits cup holders", life: "Your commute, cold till evening", close: "Ready to gift" },
    camp: { size: "20 oz · fits bottle pockets", life: "Still icy at the campfire", close: "Packs into any bag" },
  },
  jp: {
    commute: { size: "590ml・カップホルダー対応", life: "通勤中もずっと冷たい", close: "ギフトにも最適" },
    camp: { size: "590ml・ボトルポケット対応", life: "キャンプの夜まで冷たい", close: "どんなバッグにも入る" },
  },
};
const slots: readonly (readonly [string, string, Source])[] = [
  ["Main Image", "검색 결과 클릭", "tone"], ["USP Hero", "핵심 장점", "points"], ["Infographic", "스펙 정리", "points"],
  ["Before/After", "문제와 해결", "points"], ["Size/Scale", "실제 크기감", "target"], ["How to Use", "사용 순서", "points"],
  ["Lifestyle", "사용 장면", "target"], ["Trust", "인증·소재", "tone"], ["Closing", "선물·포장", "target"],
];
const targets: Record<Target, string> = { commute: "차로 출퇴근하는 직장인", camp: "주말마다 캠핑 가는 사람" };
const briefRows: [Source, string, string][] = [
  ["target", "타깃", ""],
  ["points", "판매 포인트", "새지 않는 잠금 뚜껑 · 24시간 보냉 · 한 손 크기"],
  ["tone", "톤", "깔끔하고 실용적으로 · 메인은 흰 배경"],
];

type Phase = "idle" | "brief" | "shoot" | "gate" | "done";

function Tumbler({ size = 46 }: { size?: number }) {
  return <svg className={styles.tumbler} width={size} height={size * 1.6} viewBox="0 0 40 64" aria-hidden="true">
    <rect x="9" y="2" width="22" height="7" rx="2" fill="#2f2a3a" />
    <path d="M7 10h26l-3 50a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#8fc7c1" />
    <path d="M10 22h20" stroke="#ffffff70" strokeWidth="2" />
    <rect x="13" y="13" width="3" height="40" rx="1.5" fill="#ffffff45" />
  </svg>;
}

function Shot({ index, market, target, flagged }: { index: number; market: Market; target: Target; flagged: boolean }) {
  const text = { ...copy[market], ...targetCopy[market][target] };
  const scenes: ReactNode[] = [
    flagged ? <><span className={styles.badge}>BEST</span><Tumbler size={52} /></> : <Tumbler size={52} />,
    <><Tumbler size={30} /><strong>{text.usp}</strong></>,
    <><Tumbler size={30} /><ul><li>Steel · 2 layer</li><li>BPA free</li><li>24h cold</li></ul></>,
    <><span data-side="before">{text.before}<i className={styles.drop} aria-hidden="true" /></span><span data-side="after">{text.after}<Tumbler size={20} /></span></>,
    <><Tumbler size={40} /><span className={styles.ruler} /><small>{text.size}</small></>,
    <><ol><li>1</li><li>2</li><li>3</li></ol><small>{text.steps}</small></>,
    <><span className={styles.sun} /><Tumbler size={22} /><small>{text.life}</small></>,
    <><span className={styles.seal}>BPA<br />FREE</span><span className={styles.seal}>FOOD<br />GRADE</span><Tumbler size={26} /></>,
    <><span className={styles.box} /><Tumbler size={28} /><small>{text.close}</small></>,
  ];
  return <div className={styles.shot} data-slot={index} data-flagged={flagged} data-target={target}>{scenes[index]}</div>;
}

// "Just make 9 good images": every frame says the same thing, and the BEST text breaks the main-image policy.
function SameShot({ index }: { index: number }) {
  return <div className={styles.shot} data-same style={{ rotate: `${(index % 3 - 1) * 2}deg` }}>
    {index % 2 === 0 && <span className={styles.badge}>BEST</span>}
    <Tumbler size={48 + (index % 3) * 3} />
  </div>;
}

export default function StudioRoom() {
  const [mode, setMode] = useState<"plain" | "studio">("plain");
  const [plain, setPlain] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [shots, setShots] = useState(0);
  const [market, setMarket] = useState<Market>("us");
  const [target, setTarget] = useState<Target>("commute");
  const [picked, setPicked] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const grid = useRef<HTMLOListElement>(null);

  function changeTarget(option: Target) {
    setTarget(option);
    // On phones the grid sits below the brief: bring the first changed photo (Size/Scale) into view only if it is off screen.
    const first = grid.current?.children[slots.findIndex(([, , from]) => from === "target")];
    if (!first) return;
    const box = first.getBoundingClientRect();
    if (box.top < 0 || box.top > window.innerHeight - 80) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      first.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
      // Focus follows the scroll so keyboard users are not left on an off-screen option.
      first.querySelector("button")?.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    if (plain === null || plain >= slots.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setPlain(reduced ? slots.length : plain + 1), reduced ? 0 : 180);
    return () => window.clearTimeout(timer);
  }, [plain]);

  useEffect(() => {
    if (phase === "idle" || phase === "done") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      if (phase === "brief") setPhase("shoot");
      else if (phase === "shoot" && shots < slots.length) setShots(reduced ? slots.length : shots + 1);
      else setPhase(phase === "shoot" ? "gate" : "done");
    }, reduced ? 0 : phase === "shoot" ? 260 : 1100);
    return () => window.clearTimeout(timer);
  }, [phase, shots]);

  function start() {
    setMode("studio");
    setPicked(null);
    setShots(0);
    setPhase("brief");
    // The button that started this disappears or disables, so hand focus to the room heading.
    requestAnimationFrame(() => heading.current?.focus());
  }

  const flagged = phase === "shoot" || phase === "gate";
  const done = phase === "done";
  const plainDone = plain === slots.length;
  const source = picked === null ? null : slots[picked][2];

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {mode === "plain" && <button type="button" onClick={start}>바로 Snap-p 보기</button>}
        <Link href="/projects/snap-p" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <section className={styles.side}>
        <p className={styles.roomName}>상품 촬영 스튜디오</p>
        <h1 id="project-preview-title" ref={heading} tabIndex={-1}>Snap-p</h1>
        {mode === "plain" ? <>
          <p className={styles.lead}>아마존 상품 페이지에는 이미지를 여러 장 올립니다. <strong>먼저 9장을 AI에게 그냥 맡겨 보세요.</strong></p>
          <p className={styles.prompt}>“텀블러 상품 이미지 9장 만들어 줘”</p>
          <button type="button" className={styles.start} onClick={() => setPlain(0)} disabled={plain !== null}>
            {plain === null ? "그냥 생성" : plainDone ? "생성 완료" : "생성 중…"}
          </button>
          <div aria-live="polite">
            {plainDone && <ul className={styles.problems}>
              <li>9장이 모두 같은 말을 합니다 — 정면 사진만 9번</li>
              <li>아마존 반려 — 메인 이미지에 글자(BEST)가 있음, 처음부터 다시</li>
            </ul>}
          </div>
          {plainDone && <button type="button" className={styles.start} onClick={start}>Snap-p로 다시 만들기 →</button>}
        </> : <>
          <p className={styles.lead}>이미지를 바로 만들지 않습니다. <strong>기획서를 먼저 쓰고, 9장마다 역할을 정해 둡니다.</strong></p>

          <div className={styles.market} role="group" aria-label="판매 국가">
            {(["us", "jp"] as const).map((key) => <button key={key} type="button" aria-pressed={market === key}
              onClick={() => setMarket(key)}>{key === "us" ? "미국" : "일본"}</button>)}
          </div>
          <button type="button" className={styles.start} onClick={start} disabled={!done}>
            {done ? "다시 촬영" : "촬영 중…"}
          </button>

          <article className={styles.brief} data-on={phase !== "idle"} aria-live="polite">
            <h2>크리에이티브 기획서</h2>
            {phase === "idle" ? <p>촬영을 시작하면 상품을 분석해 기획서부터 씁니다.</p>
              : <dl>{briefRows.map(([key, term, value]) => <div key={key} data-hit={source === key}>
                <dt>{term}</dt>
                <dd>{key === "target" ? done ? <span className={styles.targets} role="group" aria-label="타깃 바꾸기">
                  {(Object.keys(targets) as Target[]).map((option) => <button key={option} type="button" aria-pressed={target === option}
                    onClick={() => changeTarget(option)}>{targets[option]}</button>)}
                </span> : targets[target] : value}</dd>
              </div>)}</dl>}
          </article>
          <p className={styles.gate} data-state={phase === "gate" ? "fail" : done ? "pass" : "wait"} aria-live="polite">
            {phase === "gate" ? "✗ 정책 검수: 메인 이미지는 흰 배경·글자 없음 → 다시 촬영"
              : done ? "✓ 정책·품질 검수 통과 · 9장 완성" : "정책 검수 대기"}
          </p>
          {done && <p className={styles.trace} aria-live="polite">
            {picked === null ? "사진을 누르면 기획서의 어느 줄에서 나왔는지 보여 줍니다. 타깃을 바꾸면 그 줄에서 나온 사진만 바뀝니다."
              : `${slots[picked][0]} ← 기획서 '${briefRows.find(([key]) => key === source)?.[1]}' 줄에서 나왔습니다.`}
          </p>}
        </>}
      </section>

      <ol ref={grid} className={styles.grid} aria-label="리스팅 이미지 9장">
        {slots.map(([name, purpose, from], index) => <li key={name} data-ready={mode === "plain" ? plain !== null && index < plain : index < shots}>
          {mode === "plain" ? <>
            {plain !== null && index < plain ? <SameShot index={index} /> : <div className={styles.empty} aria-hidden="true" />}
            <p><b>이미지 {index + 1}</b> {plain !== null && index < plain ? "정면 사진" : ""}</p>
          </> : <>
            {/* Same button before and after the gate, so only the retaken main image (new key) replays its flash. */}
            {index < shots ? <button type="button" className={styles.pick} aria-pressed={picked === index} data-hit={source === from}
                disabled={!done} onClick={() => setPicked(picked === index ? null : index)}>
                <span className={styles.srOnly}>{name}: {purpose}, 어느 기획서 줄에서 나왔는지 보기. 이미지 문구: </span>
                <Shot key={index === 0 ? String(done) : from === "target" ? target : "fixed"} index={index} market={market} target={target} flagged={index === 0 && flagged} />
              </button>
              : <div className={styles.empty} aria-hidden="true" />}
            <p><b>{name}</b> {purpose}{picked === index && <> · 기획서 &apos;{briefRows.find(([key]) => key === from)?.[1]}&apos; 줄</>}</p>
          </>}
        </li>)}
      </ol>
    </div>
  </div>;
}
