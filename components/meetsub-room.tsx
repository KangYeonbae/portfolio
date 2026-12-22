"use client";

import Link from "next/link";
import { useState } from "react";
import { frames } from "./meetsub-scenario";
import styles from "./meetsub-room.module.css";

const last = frames.length - 1;

export default function MeetSubRoom() {
  const [step, setStep] = useState(0);
  const { transcript, translation } = frames[step];
  const finished = step === last;

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <Link href="/projects/meetsub" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
    </header>
    <div className={styles.body}>
      <div className={styles.intro}>
        <p className={styles.roomName}>영어 회의실</p>
        <h1 id="project-preview-title">MeetSub</h1>
        <p>영어 회의에 들어왔습니다. 상대가 말을 시작합니다. 자막을 읽으며 끝까지 들어 보세요.</p>
        <p className={styles.note}>지어낸 회의와 예시 번역 · 소리는 나지 않습니다</p>
      </div>

      <section className={styles.meeting} aria-label="회의 화면">
        <div className={styles.speaker}>
          <span className={styles.avatar} aria-hidden="true">A</span>
          <span className={styles.wave} data-talking={!finished} aria-hidden="true"><i /><i /><i /><i /></span>
          <p lang="en">{transcript}</p>
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.next} onClick={() => setStep(finished ? 0 : step + 1)}>
            {finished ? "처음부터 다시 듣기" : "다음 말 듣기 →"}
          </button>
          <div role="group" aria-label="발화 위치로 되감기">
            {frames.map((frame, index) => <button key={frame.label} type="button" aria-pressed={index === step}
              onClick={() => setStep(index)}>{frame.label}</button>)}
          </div>
        </div>
        <div className={styles.captions} aria-live="polite">
          <article data-changed={finished}>
            <h2>들리는 대로 바로 번역</h2>
            <p>{translation}</p>
            {finished && <small>방금 전까지 “{frames[last - 1].translation}”였습니다.</small>}
          </article>
          <article data-final={finished}>
            <h2>MeetSub</h2>
            <p>{finished ? translation : "듣는 중…"}</p>
            {finished && <small>말이 끝난 뒤 한 번만 보여 줍니다.</small>}
          </article>
        </div>
      </section>

      {finished && <details className={styles.how}>
        <summary>왜 조금 기다렸을까요?</summary>
        <p>‘push’는 뒤에 오는 말에 따라 뜻이 달라집니다. MeetSub은 회의 탭의 소리를 받아 적으며 문장을 모으고, 말이 끝나면 번역합니다. 자막은 조금 늦지만, 이미 읽은 문장이 바뀌지 않습니다.</p>
        <ol>
          <li><b>브라우저 탭</b> 설치 없이 회의 소리를 받습니다.</li>
          <li><b>Deepgram</b> 영어를 받아 적습니다.</li>
          <li><b>Gemini</b> 끝난 문장을 번역합니다.</li>
        </ol>
      </details>}
    </div>
  </div>;
}
