"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { frames } from "./meetsub-scenario";
import styles from "./meetsub-room.module.css";

const words = frames[frames.length - 1].transcript.split(" ");
// How many words must be heard before each live translation appears (push / release / Friday).
const reveal = [2, 4, words.length];
const WORD_MS = 420;

export default function MeetSubRoom() {
  const [joined, setJoined] = useState(false);
  const [cam, setCam] = useState<MediaStream | null>(null);
  const [mic, setMic] = useState<MediaStream | null>(null);
  const [voice, setVoice] = useState(0);
  const [deviceError, setDeviceError] = useState("");
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const callHeading = useRef<HTMLHeadingElement>(null);
  const finished = shown === words.length;
  const talking = playing && !finished;
  const step = reveal.findLastIndex((count) => shown >= count);
  const live = step < 0 ? "…" : frames[step].translation;

  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => setShown((count) => count + 1), WORD_MS);
    return () => clearTimeout(timer);
  }, [talking, shown]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  // Turning a device off, or leaving the room, releases it so the camera light goes out.
  useEffect(() => () => cam?.getTracks().forEach((track) => track.stop()), [cam]);
  useEffect(() => () => mic?.getTracks().forEach((track) => track.stop()), [mic]);

  // Microphone: only the loudness is measured, nothing is recorded or sent.
  useEffect(() => {
    if (!mic) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(mic).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    let frame = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let power = 0;
      for (const sample of samples) power += ((sample - 128) / 128) ** 2;
      setVoice(Math.min(4, Math.floor(Math.sqrt(power / samples.length) * 40)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); context.close(); setVoice(0); };
  }, [mic]);

  async function toggle(kind: "video" | "audio") {
    const current = kind === "video" ? cam : mic;
    const set = kind === "video" ? setCam : setMic;
    setDeviceError("");
    if (current) { set(null); return; }
    try {
      set(await navigator.mediaDevices.getUserMedia({ [kind]: true }));
    } catch {
      setDeviceError(kind === "video" ? "카메라를 쓸 수 없어요. 없거나 허용되지 않았습니다." : "마이크를 쓸 수 없어요. 없거나 허용되지 않았습니다.");
    }
  }

  const showVideo = (element: HTMLVideoElement | null) => { if (element && element.srcObject !== cam) element.srcObject = cam; };
  const me = <>
    {cam ? <video ref={showVideo} className={styles.video} autoPlay muted playsInline /> : <span className={styles.avatar}>나</span>}
    {mic && <span className={styles.level} aria-hidden="true">{[1, 2, 3, 4].map((bar) => <i key={bar} data-on={voice >= bar} />)}</span>}
  </>;
  const devices = <div className={styles.devices}>
    <button type="button" aria-pressed={!!cam} onClick={() => toggle("video")}>{cam ? "📷 카메라 켜짐" : "📷 카메라 켜기"}</button>
    <button type="button" aria-pressed={!!mic} onClick={() => toggle("audio")}>{mic ? "🎙 마이크 켜짐" : "🎙 마이크 켜기"}</button>
    {deviceError && <span role="alert">{deviceError}</span>}
  </div>;
  useEffect(() => { if (joined) callHeading.current?.focus(); }, [joined]);

  function listen() {
    setShown(0);
    setPlaying(true);
    const voice = window.speechSynthesis;
    if (!voice) return;
    voice.cancel();
    const line = new SpeechSynthesisUtterance(words.join(" "));
    line.lang = "en-US";
    line.rate = .85;
    voice.speak(line);
  }

  function seek(count: number) {
    window.speechSynthesis?.cancel();
    setPlaying(false);
    setShown(count);
  }

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <Link href="/projects/meetsub" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
    </header>

    {!joined ? <section className={styles.lobby} aria-labelledby="project-preview-title">
      <div className={styles.preview} data-talking={voice > 0} aria-hidden="true">
        {me}
        {!cam && <span className={styles.camOff}>카메라 꺼짐</span>}
      </div>
      <div className={styles.lobbyCopy}>
        <p className={styles.roomName}>MeetSub · 영어 회의실</p>
        <h1 id="project-preview-title">Weekly Release Sync</h1>
        <p>참여자 1명이 먼저 들어와 있습니다. 영어로만 진행되는 회의예요.</p>
        {devices}
        <p className={styles.sound}>🔊 입장하면 상대의 영어 음성이 나옵니다</p>
        <button type="button" className={styles.join} onClick={() => setJoined(true)}>회의 입장</button>
        <p className={styles.note}>지어낸 회의와 예시 번역 · 카메라·마이크는 이 화면에서만 쓰고 저장·전송하지 않습니다</p>
      </div>
    </section>

    : <section className={styles.call} aria-labelledby="call-title">
      <h1 id="project-preview-title" className={styles.srOnly}>MeetSub</h1>
      <h2 id="call-title" ref={callHeading} tabIndex={-1}>Weekly Release Sync <span>· 진행 중</span></h2>
      <div className={styles.stage}>
        <div className={styles.tile} data-talking={talking}>
          <span className={styles.avatar}>A</span>
          <span className={styles.name}>Alex · 영어</span>
          <span className={styles.wave} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </div>
        <div className={styles.self} data-talking={voice > 0} aria-hidden="true">{me}</div>
        <p className={styles.heard} lang="en" aria-live="off">{shown ? words.slice(0, shown).join(" ") : "\u00a0"}</p>
      </div>

      <div className={styles.captions} aria-live="polite">
        <article data-changed={finished}>
          <h3>들리는 대로 바로 번역</h3>
          <p>{live}</p>
          {finished && <small>방금 전까지 “{frames[frames.length - 2].translation}”였습니다.</small>}
        </article>
        <article data-final={finished}>
          <h3>MeetSub 자막</h3>
          <p>{finished ? live : shown ? "듣는 중…" : "\u00a0"}</p>
          {finished && <small>말이 끝난 뒤 한 번만 보여 줍니다.</small>}
        </article>
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.join} onClick={listen}>
          {talking ? "Alex가 말하는 중…" : shown ? "▶ 다시 듣기" : "▶ Alex의 말 듣기"}
        </button>
        <div role="group" aria-label="소리 없이 한 단계씩 보기">
          {frames.map((frame, index) => <button key={frame.label} type="button" aria-pressed={!talking && shown === reveal[index]}
            onClick={() => seek(reveal[index])}>{frame.label}</button>)}
        </div>
      </div>

      {devices}

      {finished && <details className={styles.how}>
        <summary>왜 조금 기다렸을까요?</summary>
        <p>‘push’는 뒤에 오는 말에 따라 뜻이 달라집니다. MeetSub은 회의 탭의 소리를 받아 적으며 문장을 모으고, 말이 끝나면 번역합니다. 자막은 조금 늦지만, 이미 읽은 문장이 바뀌지 않습니다.</p>
        <ol>
          <li><b>브라우저 탭</b> 설치 없이 회의 소리를 받습니다.</li>
          <li><b>Deepgram</b> 영어를 받아 적습니다.</li>
          <li><b>Gemini</b> 끝난 문장을 번역합니다.</li>
        </ol>
      </details>}
    </section>}
  </div>;
}
