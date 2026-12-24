"use client";

import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Heading, Text } from "@astryxdesign/core/Text";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import styles from "./insta-room.module.css";

// Two invented posts with the same comment count. Sample comments are classified the project's way:
// clear phrases by regex, emoji-only separately, and only ambiguous ones go to the model (KcBERT; result is fixed here).
type Label = "구매 의도" | "단순 반응" | "공유";
type Comment = { text: string; model?: Label };
const posts: { id: string; title: string; caption: string; alt: string; likes: string; intent: number; comments: Comment[] }[] = [
  { id: "A", title: "데일리룩 사진", caption: "해 질 때 걷기 좋은 동네 🍂", alt: "노을 지는 카페 거리에서 베이지 코트를 입고 웃는 인플루언서", likes: "8.2천", intent: 38, comments: [
    { text: "❤️❤️❤️" }, { text: "@minji 이거 봐" }, { text: "사진 어디서 찍었어요?", model: "단순 반응" }, { text: "와 분위기 미쳤다", model: "단순 반응" },
  ] },
  { id: "B", title: "사용 후기 릴스", caption: "한 달 써 본 텀블러, 솔직 후기", alt: "분홍 텀블러를 카메라 앞에 들고 이야기하는 인플루언서", likes: "7.9천", intent: 176, comments: [
    { text: "얼마예요?" }, { text: "지난번에 품절돼서 놓쳤는데 이번엔 꼭…", model: "구매 의도" }, { text: "@jun 너 이거 필요하다며" }, { text: "링크 주세요" },
  ] },
];
const [postA, postB] = posts;
const TOTAL = 1000;
const total = TOTAL.toLocaleString("ko-KR");
// The visitor sorts these six: two per basket, including one that no rule catches.
const queue = [postB.comments[0], postA.comments[0], postA.comments[1], postA.comments[2], postB.comments[1], postB.comments[2]];
const baskets: { label: Label; hint: string; badge: "pink" | "purple" | "teal" }[] = [
  { label: "구매 의도", hint: "사고 싶어서 묻는 말", badge: "pink" },
  { label: "단순 반응", hint: "감탄, 이모지, 잡담", badge: "purple" },
  { label: "공유", hint: "친구를 부르는 말", badge: "teal" },
];
const badgeOf = (label: Label) => baskets.find((basket) => basket.label === label)!.badge;
const intentRule = /얼마|어디서 ?사|링크|구매|가격/;

function classify(comment: Comment): { label: Label; by: string } {
  const word = comment.text.match(intentRule)?.[0];
  if (word) return { label: "구매 의도", by: `규칙 “${word}”` };
  if (!/[\p{L}\p{N}]/u.test(comment.text)) return { label: "단순 반응", by: "이모지만 있음" };
  if (/@\S+/.test(comment.text)) return { label: "공유", by: "규칙 “@”" };
  return { label: comment.model ?? "단순 반응", by: "KcBERT가 문맥으로 판단" };
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const basketAt = (event: PointerEvent) => document.elementsFromPoint(event.clientX, event.clientY)
  .map((element) => element.closest<HTMLElement>("[data-basket]")?.dataset.basket).find(Boolean) as Label | undefined;

// Photos of an invented influencer, generated for this room.
function Photo({ post }: { post: (typeof posts)[number] }) {
  return <div className={styles.photo} data-post={post.id}>
    <Image src={`/project-media/insta-post-${post.id.toLowerCase()}.webp`} alt={post.alt} width={800} height={800} sizes="24rem" />
    {post === postB && <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="#0009" /><path d="m13 9 14 9-14 9Z" fill="#fff" /></svg>}
  </div>;
}
const Avatar = () => <Image className={styles.avatar} src="/project-media/insta-avatar.webp" alt="" width={96} height={96} sizes="2rem" />;

function Rate({ post, found }: { post: (typeof posts)[number]; found: number }) {
  return <>
    <p className={styles.rate}><b>{(found / TOTAL * 100).toFixed(1)}%</b> {found}개 / {total}개</p>
    <ProgressBar label={`게시물 ${post.id} 구매 의도 댓글 비율`} isLabelHidden value={found} max={TOTAL} variant={post === postB ? "accent" : "neutral"} />
  </>;
}

export default function InstaRoom() {
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Label[]>([]);
  const [finished, setFinished] = useState(false);
  const [read, setRead] = useState(0);
  const [drag, setDrag] = useState<{ x: number; y: number; over?: Label } | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const stepTitle = useRef<HTMLDivElement>(null);
  const step = finished ? "result" : picked ? "sort" : "pick";
  const current = queue[answers.length];
  const last = answers.length ? { mine: answers[answers.length - 1], comment: queue[answers.length - 1] } : null;
  const same = answers.filter((answer, index) => answer === classify(queue[index]).label).length;
  const done = finished && read >= TOTAL;

  // The pressed button disappears with its step, so focus moves to the next step's title.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    stepTitle.current?.focus({ preventScroll: true });
    // On a phone the comments and baskets only fit together when the step starts at the top.
    stepTitle.current?.scrollIntoView({ block: window.innerWidth <= 760 ? "start" : "nearest" });
  }, [step]);

  useEffect(() => {
    if (!finished || done) return;
    const timer = window.setTimeout(() => setRead(reducedMotion() ? TOTAL : read + 20), reducedMotion() ? 0 : 45);
    return () => window.clearTimeout(timer);
  }, [finished, read, done]);

  const place = (label: Label) => { if (current) setAnswers([...answers, label]); };
  const restart = () => { setPicked(null); setAnswers([]); setFinished(false); setRead(0); };
  const drop = (event: PointerEvent) => {
    if (!drag) return;
    const label = basketAt(event);
    setDrag(null);
    if (label) place(label);
  };

  const phone = posts.find((post) => post.id === picked);
  // The theme is set on this element only: Astryx's <Theme> would also put it on <html> and restyle the other rooms.
  return <div className={styles.room} data-astryx-theme="neutral" data-theme="light">
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {!finished && <button type="button" onClick={() => setFinished(true)}>바로 분류 보기</button>}
        <Link href="/projects/instagram-insight" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>

    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>댓글 분류대 · 지어낸 게시물과 댓글</p>
        <h1 id="project-preview-title">Instagram Purchase-intent Analyzer</h1>
      </div>

      <div ref={stepTitle} tabIndex={-1} className={styles.stepTitle} aria-live="polite">
        <Heading level={2} type={done ? "display-3" : undefined} weight="bold">{step === "pick" ? "살 사람이 더 많은 쪽은?"
          : step === "sort" ? "댓글을 바구니에 나눠 담아 보세요"
          : done ? "다음 협찬은 B처럼, 써 본 후기로" : "나머지 댓글까지 읽는 중…"}</Heading>
        <Text as="p" color="secondary">{step === "pick" ? `두 게시물 모두 댓글이 ${total}개입니다. 숫자만 보고 골라 보세요.`
          : step === "sort" ? "두 게시물에서 섞어 뽑은 6개입니다. 댓글을 끌어다 놓거나 바구니를 누르세요."
          : done ? `댓글 수는 같았지만, 구매 의도 댓글은 B가 ${(postB.intent / postA.intent).toFixed(1)}배였습니다.${picked === "B" ? " 처음 고른 쪽이 맞았습니다." : picked === "A" ? " 처음에는 A를 골랐습니다." : ""}` : `게시물마다 ${total}개를 같은 기준으로 나눕니다.`}</Text>
      </div>

      {step === "pick" && <div className={styles.phones}>
        {posts.map((post) => <article key={post.id} className={styles.phone}>
          <p className={styles.account}><Avatar />게시물 {post.id}</p>
          <Photo post={post} />
          <div className={styles.caption}>
            <Heading level={3}>{post.title}</Heading>
            <Text as="p">{post.caption}</Text>
            <Text as="p" color="secondary">좋아요 {post.likes} · 댓글 {total}개</Text>
            <Button label={`${post.id}에 더 많다`} variant="primary" size="lg" width="100%" onClick={() => setPicked(post.id)} />
          </div>
        </article>)}
      </div>}

      {step === "sort" && phone && <div className={styles.sort}>
        <article className={styles.phone} data-zoom="true">
          <p className={styles.account}><Avatar />게시물 {phone.id} · 내가 고른 쪽</p>
          <Photo post={phone} />
          <ol className={styles.sheet} aria-label="나눌 댓글 6개">
            {queue.map((comment, index) => {
              const result = classify(comment);
              const active = index === answers.length;
              return <li key={comment.text} data-state={active ? "active" : index < answers.length ? "sorted" : "waiting"}
                data-dragging={active && drag !== null} aria-current={active || undefined}
                style={active && drag ? { translate: `${drag.x}px ${drag.y}px` } : undefined}
                onPointerDown={active ? (event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  start.current = { x: event.clientX, y: event.clientY };
                  setDrag({ x: 0, y: 0 });
                } : undefined}
                onPointerMove={active && drag ? (event) => setDrag({ x: event.clientX - start.current.x, y: event.clientY - start.current.y, over: basketAt(event) }) : undefined}
                onPointerUp={active ? drop : undefined}
                onPointerCancel={active ? () => setDrag(null) : undefined}>
                <span>{comment.text}</span>
                {index < answers.length && <Badge variant={badgeOf(result.label)} label={result.label} />}
              </li>;
            })}
          </ol>
        </article>

        <div className={styles.side}>
          <div className={styles.baskets}>
            {baskets.map((basket) => <button key={basket.label} type="button" className={styles.basket} data-basket={basket.label} data-tone={basket.badge}
              data-over={drag?.over === basket.label} aria-disabled={!current} onClick={() => place(basket.label)}>
              <b>{basket.label}</b><small>{basket.hint}</small>
              <span className={styles.count}>{answers.filter((answer) => answer === basket.label).length}개</span>
            </button>)}
          </div>
          <Card>
            <div className={styles.answer} role="status">
              {last ? <>
                <Text as="p" color="secondary">“{last.comment.text}”</Text>
                <p className={styles.pair}>나 <Badge variant={badgeOf(last.mine)} label={last.mine} /> 분석기 <Badge variant={badgeOf(classify(last.comment).label)} label={classify(last.comment).label} /></p>
                <Text as="p" weight="semibold">{last.mine === classify(last.comment).label ? "같은 답" : "다른 답"} · {classify(last.comment).by}</Text>
              </> : <Text as="p" color="secondary">하나 담을 때마다 분석기의 답과 이유가 여기에 나옵니다.</Text>}
            </div>
          </Card>
          {!current && <Button label={`${same}개가 분석기와 같은 답 · 나머지 댓글도 나누기`} variant="primary" size="lg" width="100%" onClick={() => setFinished(true)} />}
        </div>
      </div>}

      {step === "result" && !done && <div className={styles.phones}>
        {posts.map((post) => {
          const found = Math.round(post.intent * read / TOTAL);
          return <article key={post.id} className={styles.phone}>
            <p className={styles.account}><Avatar />게시물 {post.id} · {post.title}</p>
            <ul className={styles.stream}>
              {post.comments.map((comment) => {
                const { label } = classify(comment);
                return <li key={comment.text}><span>{comment.text}</span><Badge variant={badgeOf(label)} label={label} /></li>;
              })}
            </ul>
            <div className={styles.caption}><Rate post={post} found={found} /></div>
          </article>;
        })}
      </div>}

      {/* Ends on what the marketer does next, not on the number. */}
      {done && <>
        <Card>
          <table className={styles.compare}>
            <caption>같은 두 게시물, 무엇을 보느냐에 따라 달라지는 판단</caption>
            <thead><tr><td />{posts.map((post) => <th key={post.id} scope="col"><Photo post={post} />{post.id} · {post.title}</th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">좋아요·댓글 수<small>비슷해서 못 고름</small></th>
                {posts.map((post) => <td key={post.id}>좋아요 {post.likes}<br />댓글 {total}개</td>)}</tr>
              <tr data-decides="true"><th scope="row">구매 의도 댓글<small>B로 결정</small></th>
                {posts.map((post) => <td key={post.id}><Rate post={post} found={post.intent} /></td>)}</tr>
            </tbody>
          </table>
        </Card>
        <Card>
          <div className={styles.next}>
            <Heading level={3}>지금 할 일: 답글과 구매 링크부터</Heading>
            <Text as="p">B에는 구매 의도 댓글이 {postB.intent}개 있습니다. 가격과 구매처를 묻는 댓글부터 답하면 됩니다.</Text>
            <ul>{postB.comments.filter((comment) => classify(comment).label === "구매 의도").map((comment) => <li key={comment.text}>{comment.text}</li>)}</ul>
          </div>
        </Card>
        <div className={styles.verdict}>
          <div>
            <Text as="p" weight="bold">댓글 수만 보던 비교를, 살 마음이 있는 댓글 비교로 바꿨습니다.</Text>
            <Text as="p" type="supporting">분명한 말은 규칙이, 이모지만 있는 댓글은 따로, 애매한 말만 KcBERT가 판단합니다. 게시물과 수치는 예시입니다.</Text>
          </div>
          <Button label="처음부터 다시" size="lg" onClick={restart} />
        </div>
      </>}
    </div>
  </div>;
}
