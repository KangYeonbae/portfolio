"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimationMixer, type AnimationAction, type Group } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { createMotion } from "./gallery-walker";

// The same file and motion the gallery uses, so what turns here is what walks there.
function Figure({ model, turn, walking }: { model: GLTF; turn: number; walking: boolean }) {
  const group = useRef<Group>(null);
  const { mixer, idle, walk } = useMemo(() => {
    const mixer = new AnimationMixer(model.scene);
    const motion = createMotion(model.animations[0]);
    return { mixer, idle: mixer.clipAction(motion.idle), walk: mixer.clipAction(motion.walk) };
  }, [model]);
  const playing = useRef<AnimationAction | null>(null);

  useEffect(() => {
    const next = walking ? walk : idle;
    next.reset().play();
    if (playing.current && playing.current !== next) playing.current.crossFadeTo(next, .35, false);
    playing.current = next;
  }, [walking, walk, idle]);
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);
  useFrame((_, delta) => mixer.update(Math.min(delta, .05)));

  return <group ref={group} rotation={[0, turn * Math.PI / 180, 0]} position={[0, -.88, 0]}>
    <primitive object={model.scene} scale={.01} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.002, 0]}><circleGeometry args={[.42, 40]} /><meshBasicMaterial color="#cdbfa9" /></mesh>
  </group>;
}

export default function MakingFigure({ turn, walking, onTurn }: { turn: number; walking: boolean; onTurn: (turn: number) => void }) {
  const [model, setModel] = useState<GLTF | "failed" | null>(null);
  const drag = useRef<{ x: number; turn: number } | null>(null);

  useEffect(() => {
    let active = true;
    if (!document.createElement("canvas").getContext("webgl2")) {
      queueMicrotask(() => { if (active) setModel("failed"); });
      return () => { active = false; };
    }
    new GLTFLoader().loadAsync("/project-media/gallery-visitor.glb")
      .then((loaded) => { if (active) setModel(loaded); }, () => { if (active) setModel("failed"); });
    return () => { active = false; };
  }, []);

  if (model === null || model === "failed") return <p role="status">{model ? "이 기기에서는 3D를 볼 수 없습니다." : "3D 캐릭터를 불러오는 중"}</p>;
  return <div style={{ position: "absolute", inset: 0, cursor: "grab", touchAction: "pan-y" }}
    onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, turn }; }}
    onPointerMove={(event) => { if (drag.current) onTurn((((drag.current.turn + (event.clientX - drag.current.x) * .6) % 360) + 360) % 360); }}
    onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
    <Canvas camera={{ position: [0, .25, 3.5], fov: 33 }} dpr={[1, 2]} aria-hidden="true">
      <hemisphereLight args={["#ffffff", "#e6d9c6", 2.4]} />
      <directionalLight position={[2, 3, 4]} intensity={1.8} />
      <Figure model={model} turn={turn} walking={walking} />
    </Canvas>
  </div>;
}
