"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./insta-room.module.css";

// Two invented posts with the same comment count. Sample comments are classified the project's way:
// clear phrases by regex, emoji-only separately, and only ambiguous ones go to the model (KcBERT; result is fixed here).
type Label = "구매 의도" | "단순 반응" | "공유";
type Comment = { text: string; model?: Label };
const posts = [
  { id: "A", title: "화보 사진", likes: "8.2천", intent: 38, comments: [
    { text: "❤️❤️❤️" }, { text: "와 분위기 미쳤다", model: "단순 반응" }, { text: "@minji 이거 봐" },
    { text: "🔥🔥" }, { text: "사진 어디서 찍었어요?", model: "단순 반응" }, { text: "좋다", model: "단순 반응" },
  ] as Comment[] },
  { id: "B", title: "사용 후기 릴스", likes: "7.9천", intent: 176, comments: [
    { text: "얼마예요?" }, { text: "링크 주세요" }, { text: "지난번에 품절돼서 놓쳤는데 이번엔 꼭…", model: "구매 의도" },
    { text: "❤️" }, { text: "@jun 너 이거 필요하다며" }, { text: "어디서 사요?" },
  ] as Comment[] },
];
const TOTAL = 1000;
const intentRule = /얼마|어디서 ?사|링크|구매|가격/;

function classify(comment: Comment): { label: Label; by: string; word?: string } {
  const word = comment.text.match(intentRule)?.[0];
  if (word) return { label: "구매 의도", by: "규칙", word };
  if (!/[\p{L}\p{N}]/u.test(comment.text)) return { label: "단순 반응", by: "이모지만" };
  if (/@\S+/.test(comment.text)) return { label: "공유", by: "규칙", word: "@" };
  return { label: comment.model ?? "단순 반응", by: "KcBERT" };
}
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const per = posts[0].comments.length;

export default function InstaRoom() {
  const [guess, setGuess] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const done = shown >= per;

  useEffect(() => {
    if (!guess) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [guess]);

  useEffect(() => {
    if (!guess || done) return;
    const timer = window.setTimeout(() => setShown(motion() ? per : shown + 1), motion() ? 0 : 450);
    return () => window.clearTimeout(timer);
  }, [guess, shown, done]);

  const winner = posts[1];
  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {!guess && <button type="button" onClick={() => setGuess("skip")}>바로 분류 보기</button>}
        <Link href="/projects/instagram-insight" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>댓글 분류대</p>
        <h1 id="project-preview-title">Instagram Purchase-intent Analyzer</h1>
        <p>두 게시물 모두 <strong>댓글 {TOTAL.toLocaleString("ko-KR")}개</strong>. 어느 쪽이 더 많이 팔았을까요?</p>
        <p className={styles.note}>지어낸 게시물·댓글</p>
      </div>

      <div className={styles.posts}>
        {posts.map((post) => <article key={post.id} className={styles.post} data-win={done && post === winner}>
          <div className={styles.photo} data-post={post.id} aria-hidden="true" />
          <h2>{post.id} · {post.title}</h2>
          <p className={styles.counts}>♥ {post.likes} · 💬 {TOTAL.toLocaleString("ko-KR")}</p>
          {!guess && <button type="button" className={styles.start} onClick={() => setGuess(post.id)}>{post.id}가 더 팔았다</button>}
          {guess && <ul className={styles.comments}>
            {post.comments.slice(0, shown).map((comment) => {
              const result = classify(comment);
              return <li key={comment.text} data-label={result.label}>
                <span>{comment.text}</span>
                <small><b>{result.label}</b> · {result.by}{result.word && result.by === "규칙" ? ` “${result.word}”` : ""}</small>
              </li>;
            })}
          </ul>}
          {done && <p className={styles.rate}>구매 의도 <b>{(post.intent / TOTAL * 100).toFixed(1)}%</b> <small>({post.intent}/{TOTAL.toLocaleString("ko-KR")})</small></p>}
        </article>)}
      </div>

      {guess && <section className={styles.verdict} aria-live="polite">
        <h2 ref={heading} tabIndex={-1}>{done ? `${winner.id}가 구매 의도 ${(winner.intent / posts[0].intent).toFixed(1)}배` : "댓글을 종류별로 나누는 중…"}</h2>
        {done && <p>{guess === "skip" ? "" : guess === winner.id ? "맞혔습니다. 하지만 댓글 수로는 근거를 댈 수 없었습니다. " : "댓글 수는 같았습니다. 숫자만 보면 고를 근거가 없습니다. "}
          “얼마예요?”처럼 분명한 말은 규칙이, 이모지만 있는 댓글은 따로, <strong>애매한 말만 KcBERT</strong>가 판단합니다.</p>}
      </section>}
    </div>
  </div>;
}
