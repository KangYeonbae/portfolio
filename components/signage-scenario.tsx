"use client";

import { useRef, useState } from "react";
import styles from "./signage-scenario.module.css";

const floors = [
  { number: 3, location: "회의실 앞", connected: true },
  { number: 2, location: "엘리베이터 앞", connected: false },
  { number: 1, location: "로비", connected: true },
] as const;

type Floor = (typeof floors)[number];

export function SignageScenario() {
  const [selected, setSelected] = useState<Floor | null>(null);
  const [reconnected, setReconnected] = useState(false);
  const [sent, setSent] = useState(false);
  const sendButton = useRef<HTMLButtonElement>(null);
  const connected = Boolean(selected && (selected.connected || reconnected));

  return (
    <section className={`${styles.section} shell`} aria-labelledby="signage-scenario-title">
      <header>
        <h2 id="signage-scenario-title">안내 화면 한 대가 멈췄습니다</h2>
        <p>운영자가 되어 화면을 찾고 새 안내 재생을 요청해 보세요. 체험용 건물과 단말입니다.</p>
      </header>

      <div className={styles.layout}>
        <div className={styles.building} role="group" aria-label="층별 안내 화면">
          {floors.map((floor) => (
            <button key={floor.number} type="button" className={styles.floor}
              aria-pressed={selected?.number === floor.number} onClick={() => {
                setSelected(floor);
                setSent(false);
              }}>
              <span className={styles.floorLabel}>
                <strong>{floor.number}층</strong>
                <span>{floor.location}</span>
              </span>
              <span className={styles.floorModel} aria-hidden="true">
                <span className={styles.screen} data-state={selected?.number === floor.number
                  ? connected ? "online" : "offline"
                  : "unknown"}
                />
              </span>
            </button>
          ))}
        </div>

        <div className={styles.result}>
          <div role="status">
            {selected ? (
              <>
                <h3>{selected.number}층 {selected.location} · {connected ? "연결 정상" : "응답 없음"}</h3>
                {sent ? <p>{connected
                  ? "선택한 단말에 새 안내 재생 명령이 도착했습니다."
                  : "재생 명령을 보냈지만 단말이 연결돼 있지 않습니다. 이 층에서 연결을 복구한 뒤 다시 보내 보세요."}</p>
                  : <p>{connected
                    ? "연결된 단말에 재생 명령을 보내거나 다른 층을 확인할 수 있습니다."
                    : "현장 점검은 이 단말부터 시작하면 됩니다. 재생 명령을 보내면 어디까지 전달되는지 확인할 수 있습니다."}</p>}
              </>
            ) : (
              <>
                <h3>어디부터 확인할까요?</h3>
                <p>층을 선택하면 운영 화면에서 해당 단말의 연결 상태를 확인할 수 있습니다.</p>
              </>
            )}
          </div>
          {selected && <div className={styles.actions}>
            <button ref={sendButton} type="button" onClick={() => setSent(true)}>새 안내 재생 요청</button>
            {!connected && <button type="button" onClick={() => {
              setReconnected(true);
              setSent(false);
              sendButton.current?.focus();
            }}>현장에서 연결 복구</button>}
          </div>}
        </div>
      </div>

      <div className={styles.trace}>
        <h3>재생 요청은 어디까지 갔을까?</h3>
        <ol>
          <li data-state={sent ? "reached" : undefined}><strong>관리 화면</strong><span>운영자가 층을 선택하고 재생을 요청합니다.</span></li>
          <li data-state={sent ? "reached" : undefined}><strong>FastAPI</strong><span>요청을 받아 대상 단말에 보낼 재생 명령을 처리합니다.</span></li>
          <li data-state={sent ? "reached" : undefined}><strong>MQTT 브로커</strong><span>내부망에서 재생 명령을 단말로 전달합니다.</span></li>
          <li data-state={sent ? connected ? "reached" : "blocked" : undefined}>
            <strong>{selected ? `${selected.number}층 안내 단말` : "안내 단말"}</strong>
            <span>{sent ? connected ? "재생 명령 도착" : "연결이 끊겨 전달되지 않음" : "재생 명령이 도착하면 재생을 시작합니다."}</span>
          </li>
        </ol>
        <p>영상 파일은 MinIO에, 편성 정보는 PostgreSQL에 저장됩니다. MQTT는 재생 명령과 단말 상태를 전달합니다.</p>
      </div>
    </section>
  );
}
