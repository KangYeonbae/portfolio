"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./creator-room.module.css";

// Invented accounts. The order of work is the real one: AI drops businesses, code applies the team's rules, code checks AI's quotes, a person decides.
type Account = { id: string; name: string; bio: string; followers: number; likes: number; dropped?: string; facts?: string; propose?: boolean; reason?: string };
const accounts: Account[] = [
  { id: "academy", name: "반짝 잉글리시", bio: "아이 영어, 재미있게 시작해요. 상담은 프로필 링크", followers: 52000, likes: 410, dropped: "업체 · 상담 신청을 받는 영어 교육 서비스" },
  { id: "cart", name: "하루네 장바구니", bio: "두 아이 엄마가 써 본 초등 살림", followers: 48000, likes: 1150,
    facts: "교육 글 3개 · 협찬·공구 글 15개", propose: false, reason: "반응은 좋지만 글 대부분이 협찬·공구입니다." },
  { id: "cafe", name: "골목 카페 지도", bio: "주말마다 새로운 카페를 찾아요", followers: 36000, likes: 980, dropped: "관련 없음 · 육아나 교육을 다루지 않음" },
  { id: "study", name: "초등 공부 기록", bio: "엄마표 영어와 수학, 매일 기록", followers: 8400, likes: 215,
    facts: "교육 글 16개 · 협찬·공구 글 1개", propose: false, reason: "좋아요가 글마다 거의 똑같습니다. 서로 눌러 주는 계정일 수 있습니다." },
  { id: "book", name: "한 권 읽는 저녁", bio: "초2 아이와 영어 그림책 읽기", followers: 3200, likes: 140,
    facts: "교육 글 17개 · 협찬·공구 글 2개", propose: true, reason: "주제가 뚜렷하고, 반응이 좋은 글이 꾸준히 있습니다." },
  { id: "diary", name: "느린 영어 일기", bio: "초3 아이와 집에서 하루 한 문장", followers: 1300, likes: 95,
    facts: "교육 글 19개 · 협찬·공구 글 0개", propose: true, reason: "규모는 작지만 주제가 가장 뚜렷합니다." },
];
const PICKS = 2;
const people = accounts.filter((item) => !item.dropped);
const posts = [
  "자기 전에 영어 그림책 한 권. 모르는 단어는 그림을 보고 맞혀 봐요.",
  "오늘은 아이가 책을 고른 날. 공룡 책을 세 번이나 읽었어요.",
  "영어책이 처음이라면 글이 한 줄인 책부터 시작해 보세요.",
];
const claims = [
  { id: "english", question: "영어 학습을 다루나요?", quote: "자기 전에 영어 그림책 한 권", real: true },
  { id: "effect", question: "아이가 달라진 모습이 있나요?", quote: "두 달 만에 영어로 술술 말해요", real: false },
];

const titles = {
  pick: ["누구에게 먼저 연락할까요?", "초등 아이가 집에서 하는 영어 수업을 함께 알릴 사람을 찾고 있습니다. 2명을 골라 주세요."],
  judge: ["이번에는 순서대로 걸러 봅니다", "AI가 업체를 먼저 빼고, 남은 사람은 코드가 마케팅팀의 기준으로 판정합니다."],
  quote: ["AI의 추천, 믿어도 될까요?", "AI가 '한 권 읽는 저녁'을 추천하며 두 문장을 근거로 들었습니다. 게시물에 정말 있는지 찾아보세요."],
  end: ["많이 찾는 것보다, 잘 거르는 것", "담당자는 연락할 만한 사람과 그 이유부터 봅니다."],
};
type Step = keyof typeof titles;
const count = (value: number) => value.toLocaleString("ko-KR");

export default function CreatorRoom() {
  const [step, setStep] = useState<Step>("pick");
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const shownStep = useRef<Step>("pick");
  const title = useRef<HTMLDivElement>(null);

  const matched = people.filter((item) => item.propose && picked.includes(item.id)).length;
  const checked = claims.every((claim) => answers[claim.id] === claim.real);

  // The pressed button disappears with its screen, so focus moves to the new title.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((value) => value !== id) : [...picked, id]);
  function restart() {
    setPicked([]); setStage(0); setAnswers({});
    setStep("pick");
  }

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {step !== "end" && <button type="button" onClick={() => setStep("end")}>바로 결론 보기</button>}
        <Link href="/projects/marketing-ops" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div>
        <p className={styles.roomName}>인플루언서 섭외 회의{step !== "end" && " · 지어낸 계정과 숫자"}</p>
        <h1 id="project-preview-title">마케팅 운영 시스템</h1>
      </div>
      <div ref={title} tabIndex={-1} className={styles.title}>
        <h2>{titles[step][0]}</h2>
        <p>{titles[step][1]}</p>
      </div>

      {step === "pick" && <>
        <div className={styles.accounts} role="group" aria-label="후보 계정 6개">
          {accounts.map((item) => {
            const on = picked.includes(item.id);
            return <button key={item.id} type="button" aria-pressed={on} disabled={!on && picked.length === PICKS} onClick={() => toggle(item.id)}>
              <b>{item.name}</b>
              <span>{item.bio}</span>
              <span className={styles.numbers}><span>팔로워 <strong>{count(item.followers)}</strong></span><span>평균 좋아요 <strong>{count(item.likes)}</strong></span></span>
              <span className={styles.pickMark}>{on ? "✓ 골랐어요" : "고르기"}</span>
            </button>;
          })}
        </div>
        <div className={styles.feedback}>
          <p role="status">{picked.length === PICKS ? "2명을 골랐습니다. 바꾸려면 고른 사람을 다시 누르세요." : `${PICKS}명 중 ${picked.length}명 골랐습니다.`}</p>
          <button type="button" className={styles.primary} disabled={picked.length < PICKS} onClick={() => setStep("judge")}>이 2명, 괜찮은지 보기</button>
        </div>
      </>}

      {step === "judge" && <>
        <ul className={styles.results}>
          {accounts.map((item) => {
            const out = stage > 0 && item.dropped;
            const judged = stage > 1 && !item.dropped;
            return <li key={item.id} data-state={out ? "out" : judged ? (item.propose ? "propose" : "review") : undefined}>
              <div><b>{item.name}</b><span>팔로워 {count(item.followers)}</span>{picked.includes(item.id) && <em>내가 고름</em>}</div>
              <p>{out ? item.dropped : judged ? <>{item.reason}<small>최근 글 20개 중 {item.facts}</small></> : item.bio}</p>
              <strong>{out ? "후보에서 뺌" : judged ? (item.propose ? "✓ 섭외 제안" : "! 검토 필요") : "대기"}</strong>
            </li>;
          })}
        </ul>
        <div className={styles.feedback}>
          <p role="status">{stage === 0 ? "먼저 AI가 이름과 소개글을 읽습니다." : stage === 1 ? `업체와 관련 없는 계정 ${accounts.length - people.length}개를 뺐습니다. 이제 ${people.length}명의 최근 글을 봅니다.`
            : <><strong>고른 2명 중 {matched}명이 섭외 제안입니다.</strong> 이번에는 팔로워가 가장 적은 두 사람이 남았습니다.</>}</p>
          <button type="button" className={styles.primary} onClick={() => stage < 2 ? setStage(stage + 1) : setStep("quote")}>{["AI로 업체 거르기", "팀 기준으로 판정하기", "AI의 추천 이유 보기"][stage]}</button>
        </div>
      </>}

      {step === "quote" && <>
        <div className={styles.compare}>
          <section aria-labelledby="creator-posts">
            <h3 id="creator-posts">게시물 원문</h3>
            <ol>{posts.map((post) => <li key={post}>{post}</li>)}</ol>
          </section>
          <section aria-labelledby="creator-claims">
            <h3 id="creator-claims">AI가 든 근거</h3>
            {claims.map((claim) => {
              const answer = answers[claim.id];
              const right = answer === claim.real;
              return <article key={claim.id} data-state={right ? (claim.real ? "real" : "fake") : undefined}>
                <p>{claim.question}</p>
                <blockquote>“{claim.quote}”</blockquote>
                <div className={styles.choices} role="group" aria-label={`${claim.question} 근거 확인`}>
                  <button type="button" aria-pressed={answer === true} onClick={() => setAnswers({ ...answers, [claim.id]: true })}>원문에 있어요</button>
                  <button type="button" aria-pressed={answer === false} onClick={() => setAnswers({ ...answers, [claim.id]: false })}>원문에 없어요</button>
                </div>
                <p role="status">{answer === undefined ? "" : right ? (claim.real ? "✓ 첫 번째 글에 있습니다. 근거로 남깁니다." : "맞습니다. 없는 문장이라 근거에서 빼고 '직접 확인'으로 표시합니다.")
                  : claim.real ? "첫 번째 글을 다시 읽어 보세요." : "그럴듯하지만, 세 글 어디에도 없는 문장입니다."}</p>
              </article>;
            })}
          </section>
        </div>
        <div className={styles.feedback}>
          <p>{checked ? "방금 하신 확인을 실제로는 코드가 모든 근거에 대해 합니다." : "두 근거를 모두 바르게 확인하면 다음으로 갑니다."}</p>
          <button type="button" className={styles.primary} disabled={!checked} onClick={() => setStep("end")}>연락할 사람으로 저장</button>
        </div>
      </>}

      {step === "end" && <>
        <div className={styles.facts}>
          <div><span>거르기 전, 섭외 제안 25개 중 개인</span><b>7명</b><p>숫자만 보고 판정하니 나머지는 교육 업체 같은 계정이었습니다.</p></div>
          <div><span>거른 뒤, &lsquo;초등영어&rsquo; 검색 한 번</span><b>45개 → 12명</b><p>AI가 업체와 관련 없는 계정을 빼고 개인 크리에이터만 후보로 남겼습니다.</p></div>
        </div>
        <ul className={styles.roles}>
          <li><b>AI</b>업체와 개인 구분, 추천 이유 정리</li>
          <li><b>코드</b>팀 기준으로 판정, 없는 근거 빼기</li>
          <li><b>사람</b>스토리와 댓글 분위기 확인, 연락 결정</li>
        </ul>
        <p className={styles.note}>실제 검색 결과로 확인한 숫자이며, 협업 성과는 아닙니다.</p>
        <div className={styles.closing}>
          <p>블로그 일정과 원고 준비, 검색 노출, 광고 성과도 같은 사이트에서 이어집니다.</p>
          <button type="button" onClick={restart}>처음부터 다시</button>
        </div>
      </>}
    </div>
  </div>;
}
