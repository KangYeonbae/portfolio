"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./making-room.module.css";

const MakingFigure = dynamic(() => import("./making-figure"), { ssr: false });

// The same story as /projects/portfolio-gallery, shown with the real pieces instead of told.
const scenes = [
  {
    id: "space", when: "8월 → 11월", tab: "목록이 공간이 되다",
    text: "프로젝트가 20개를 넘자, 글과 이미지만으로는 무엇을 왜 풀었는지 전해지지 않았습니다. 그래서 읽는 목록을 걸어 다니는 전시관으로 바꿨습니다.",
    tech: [["Next.js", "프로젝트 글과 이미지 목록"], ["Three.js · React Three Fiber", "그 목록을 걸어 두는 3D 공간"]],
  },
  {
    id: "rooms", when: "11월", tab: "액자가 방이 되다",
    text: "벽에 건 그림을 누르면 그 작품의 방이 열립니다. 별자리와 Dubby로 처음 만들었고, 지금은 전시관에 걸린 작품마다 방이 있습니다. 액자를 눌러 보세요.",
    tech: [["별자리 관측실", "실제 별 위치 자료로 그린 밤하늘"], ["Dubby 라운지", "친구 목록과 채팅을 눌러 보는 앱 화면"]],
  },
  {
    id: "talk", when: "12월", tab: "그림이 말하다",
    text: "작품을 글로 설명하는 대신, 캐릭터가 직접 소개합니다. 그림 한 장에 목소리와 표정, 입 모양을 더했습니다.",
    tech: [["Qwen3-TTS", "본인 목소리를 본뜬 음성"], ["LivePortrait", "눈과 볼, 고개의 움직임"], ["한글 입 모양", "모음과 받침마다 다르게 그린 입"]],
  },
  {
    id: "model", when: "12월", tab: "그림이 3D가 되다",
    text: "평면 그림을 어느 쪽에서나 볼 수 있는 3D 모델로 만들었습니다. 앞·옆·뒤 그림에서 모양을 만들고, 표면에 얼굴과 옷의 색을 입혔습니다. 끌어서 돌려 보세요.",
    tech: [["TRELLIS", "그림 세 장에서 3D 모양 만들기"], ["Blender", "표면을 펼쳐(UV) 얼굴과 옷의 색 입히기"], ["GLB 0.74MB", "웹에서 바로 열리는 가벼운 3D 파일"]],
  },
  {
    id: "walk", when: "12월", tab: "걸어 나오다",
    text: "완성한 3D 모델에 뼈대를 넣자 걷기 시작했습니다. 전시관에서는 바닥을 누르면 그곳까지 의자와 벽을 돌아서 갑니다.",
    tech: [["뼈대 연결(리깅)", "공개된 걷기 동작을 새 몸에 맞춤"], ["A* 길 찾기", "누른 곳까지 돌아가는 길 계산"]],
  },
  {
    id: "now", when: "지금", tab: "지금 이 전시관",
    text: "공간과 사람, 직접 해 보는 방이 하나로 합쳐졌습니다. 방을 닫으면 방금 본 캐릭터가 그 자리에서 기다립니다.",
    tech: [["Octree 충돌 검사", "벽과 의자를 뚫고 지나가지 않게"], ["카메라 거리 조절", "벽이 시야를 가리면 앞으로 당기기"], ["필요할 때 불러오기", "체험방은 액자를 누를 때만"]],
  },
] as const;

// The first two rooms, as they look when their frame is pressed.
const firstRooms = [
  { name: "별자리", cover: "/project-media/byeoljari.png", room: "/project-media/making-room-byeoljari.webp", alt: "별자리 관측실: 별자리 세 개가 떠 있는 밤하늘" },
  { name: "Dubby", cover: "/project-media/gallery-dubby.webp", room: "/project-media/making-room-dubby.webp", alt: "Dubby 라운지: 친구 목록이 열린 휴대폰과 손 흔드는 캐릭터" },
] as const;

export default function MakingRoom() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const [turn, setTurn] = useState(25);
  const [walking, setWalking] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const shown = useRef(0);
  const title = useRef<HTMLHeadingElement>(null);
  const scene = scenes[index];
  const last = scene.id === "now";
  const figure = scene.id === "model" || scene.id === "walk";

  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    // The pressed button can disappear with its scene, so focus moves to the new title.
    title.current?.focus({ preventScroll: true });
    title.current?.closest("dialog")?.scrollTo({ top: 0 });
    if (index === scenes.length - 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.play().catch(() => {});
  }, [index]);

  function go(next: number) {
    setIndex(next);
    setPlaying(false);
    setOpened(null);
    setWalking(scenes[next].id === "walk" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  const toggle = () => { if (playing) video.current?.pause(); else video.current?.play().catch(() => {}); };
  const follow = { onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => setPlaying(false) };

  return <div className={styles.room} data-scene={scene.id}>
    <div className={styles.stage}>
      {scene.id === "space" && <>
        <Image className={styles.list} src="/project-media/making-list.webp" alt="2026년 8월의 포트폴리오: 글과 이미지 카드가 늘어선 프로젝트 목록" width={748} height={500} unoptimized loading="eager" />
        <Image className={styles.space} src="/project-media/making-gallery.webp" alt="지금의 포트폴리오: 액자가 걸린 3D 전시관을 걷는 캐릭터" fill sizes="100vw" loading="eager" />
      </>}
      {scene.id === "rooms" && <>
        <div className={styles.wall} inert={opened !== null}>
          {firstRooms.map((item, at) => <button key={item.name} type="button" onClick={() => setOpened(at)}>
            <Image src={item.cover} alt="" width={600} height={315} sizes="(max-width: 860px) 45vw, 34vw" /><span>{item.name} 방 열기</span>
          </button>)}
        </div>
        {opened !== null && <Image key={opened} className={styles.opened} src={firstRooms[opened].room} alt={firstRooms[opened].alt} fill sizes="75vw" />}
      </>}
      {scene.id === "talk" && <video key="talk" ref={video} className={styles.talk} src="/project-media/making-talk.mp4" poster="/project-media/making-drawing.webp" preload="none" playsInline aria-label="캐릭터가 인사하는 영상" {...follow} />}
      {figure && <MakingFigure turn={turn} walking={walking} onTurn={setTurn} />}
      {last && <video key="walk" ref={video} className={styles.walk} src="/project-media/making-walk.mp4" poster="/project-media/making-gallery.webp" muted loop playsInline preload="metadata" aria-label="캐릭터가 전시관을 걸어 다음 작품으로 가는 영상" {...follow} />}
    </div>

    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <Link href="/projects/portfolio-gallery" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
    </header>

    <div className={styles.story}>
      <h1 id="project-preview-title">걸어 들어가는 포트폴리오</h1>
      <h2 ref={title} tabIndex={-1}>{scene.tab}</h2>
      <p>{scene.text}</p>
      {scene.id === "talk" && <div className={styles.control}><button type="button" className={styles.primary} onClick={toggle}>{playing ? "멈추기" : "말 걸어 보기"}</button><p>“안녕하세요, AI 프로덕트 엔지니어 강연배입니다.”</p></div>}
      {scene.id === "rooms" && opened !== null && <div className={styles.control}><button type="button" autoFocus onClick={() => setOpened(null)}>벽으로 돌아가기</button></div>}
      {figure && <div className={styles.control}>
        <label>돌리기<input type="range" min={0} max={360} step={5} value={Math.round(turn)} onChange={(event) => setTurn(Number(event.target.value))} /></label>
        {scene.id === "walk" && <button type="button" onClick={() => setWalking(!walking)}>{walking ? "세우기" : "걷게 하기"}</button>}
      </div>}
      {last && <div className={styles.control}><button type="button" onClick={toggle}>{playing ? "영상 멈추기" : "영상 재생"}</button></div>}
      <dl>{scene.tech.map(([name, why]) => <div key={name}><dt>{name}</dt><dd>{why}</dd></div>)}</dl>
      <button type="button" className={scene.id === "talk" ? undefined : styles.primary} onClick={() => go(last ? 0 : index + 1)}>{last ? "처음부터 다시" : `다음 · ${scenes[index + 1].tab}`}</button>
    </div>

    <nav className={styles.steps} aria-label="만들어진 과정"><ol>
      {scenes.map((item, at) => <li key={item.tab}><button type="button" aria-current={at === index ? "step" : undefined} aria-label={`${item.when} ${item.tab}`} onClick={() => go(at)}><span>{item.when}</span><b>{item.tab}</b></button></li>)}
    </ol></nav>
  </div>;
}
