"use client";

import { useState } from "react";
import styles from "./meetsub-scenario.module.css";

export const frames = [
  { label: "발화 시작", transcript: "Let’s push…", translation: "추진하죠." },
  { label: "말하는 중", transcript: "Let’s push the release…", translation: "출시를 추진하죠." },
  { label: "발화 종료", transcript: "Let’s push the release to Friday.", translation: "출시를 금요일로 미룹시다." },
] as const;

export function MeetSubScenario() {
  const [step, setStep] = useState(0);
  const current = frames[step];
  const finished = step === frames.length - 1;

  return (
    <section className={`${styles.section} shell`} aria-labelledby="meetsub-scenario-title">
      <header>
        <h2 id="meetsub-scenario-title">회의에서 들은 “push”, 추진일까 연기일까?</h2>
        <p>발화를 한 단계씩 진행하며 두 자막을 비교해 보세요. 번역 동작을 보여주는 예시 문장입니다.</p>
      </header>

      <div className={styles.demo}>
        <div className={styles.controls} role="group" aria-label="회의 발화 진행">
          {frames.map((frame, index) => (
            <button key={frame.label} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>
              {frame.label}
            </button>
          ))}
        </div>

        <div role="status" className={styles.readout}>
          <div className={styles.transcript}>
            <span>들어온 영어 발화</span>
            <p lang="en">{current.transcript}</p>
          </div>

          <div className={styles.comparison}>
            <div className={styles.caption}>
              <h3>중간 인식도 즉시 번역</h3>
              <p>{current.translation}</p>
              <span>{finished ? "앞서 표시한 번역이 새 문장으로 바뀝니다." : "빨리 보이지만, 뒤에 오는 말에 따라 뜻이 바뀔 수 있습니다."}</span>
            </div>
            <div className={styles.caption} data-final={finished}>
              <h3>MeetSub · 발화가 끝나면 번역</h3>
              <p>{finished ? current.translation : "영어 발화를 모으는 중…"}</p>
              <span>{finished ? "문장 뜻이 드러난 뒤 완성된 번역을 표시합니다." : "음성 인식은 계속하고, 번역 자막은 아직 띄우지 않습니다."}</span>
            </div>
          </div>
        </div>
      </div>

      <ol className={styles.flow} aria-label="MeetSub 처리 흐름">
        <li><strong>브라우저 탭</strong><span>회의 소리를 가져옵니다.</span></li>
        <li><strong>Deepgram 음성 인식</strong><span>안정된 영어 단어와 구간을 모읍니다.</span></li>
        <li data-ready={finished}><strong>Gemini 번역</strong><span>{finished ? "발화가 끝나 문맥이 갖춰진 상태에서 한국어 자막을 만듭니다." : "영어 발화가 끝나기를 기다립니다."}</span></li>
      </ol>
    </section>
  );
}
