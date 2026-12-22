"use client";

import { useState, type CSSProperties } from "react";
import styles from "./spaceplace-scene.module.css";

const rooms = [
  { name: "작은 서재", seats: 4, bookedAt: null, wall: "#aeb6a0" },
  { name: "창가 작업실", seats: 8, bookedAt: 16, wall: "#91adb5" },
  { name: "모퉁이 라운지", seats: 8, bookedAt: 14, wall: "#ceac9a" },
] as const;
const partySize = 8;
const sweaters = ["#566981", "#a95742", "#62775b", "#d5a146", "#658f91", "#ad6978", "#887799", "#775b4f"];

export function SpacePlaceScene() {
  const [roomIndex, setRoomIndex] = useState(0);
  const [hour, setHour] = useState(14);
  const [reserved, setReserved] = useState(false);
  const room = rooms[roomIndex];
  const tooSmall = room.seats < partySize;
  const busy = room.bookedAt === hour;
  const available = !tooSmall && !busy;
  const message = reserved ? `좋아, 토요일 ${hour}시에 ${room.name}에서 보자!`
    : tooSmall ? "넷밖에 못 앉겠네. 우리 여덟 명인데, 옆방도 볼까?"
    : busy ? "자리 수는 딱 맞는데 그 시간엔 다른 모임이 있대. 방이나 시간을 바꿔볼까?"
    : "여덟 자리 다 있고 시간도 비었어. 여기로 잡을까?";

  return (
    <section className={`${styles.scene} shell`} id="saturday-room" aria-labelledby="saturday-title">
      <header>
        <h2 id="saturday-title">토요일, 우리 여덟 명 어디서 만나?</h2>
        <p>친구들과 모일 방을 골라 보세요. 포트폴리오 안에서 진행하는 모의 예약입니다.</p>
      </header>
      <div className={styles.spread}>
        <div className={styles.stage} data-lit={reserved} style={{ "--wall": room.wall } as CSSProperties}>
          <div className={styles.model} aria-hidden="true">
            <div className={styles.backWall}><i className={styles.window} /></div>
            <div className={styles.sideWall} />
            <div className={styles.table} />
            {Array.from({ length: room.seats }, (_, index) => {
              const perSide = room.seats / 2;
              const column = index % perSide;
              return <div key={index} className={styles.chair} style={{
                left: `${27 + (column + .5) * 46 / perSide}%`,
                top: index < perSide ? "34%" : "69%",
                "--sweater": sweaters[index],
                "--delay": `${index * 85}ms`,
              } as CSSProperties}>{reserved && <i className={styles.guest} />}</div>;
            })}
          </div>
          <p className={styles.caption}>{room.name} · {reserved ? "여덟 명 모두 도착" : `${room.seats}인실`}</p>
        </div>
        <div className={styles.desk}>
          <div role="status" className={styles.message}><strong>모임 단톡방 · 친구</strong><p>{message}</p></div>
          <fieldset disabled={reserved}>
            <legend>방 둘러보기</legend>
            {rooms.map((item, index) => <button key={item.name} type="button" aria-pressed={roomIndex === index}
              onClick={() => setRoomIndex(index)}>{item.name}</button>)}
          </fieldset>
          <fieldset disabled={reserved}>
            <legend>토요일 모임 시간</legend>
            {[14, 16].map((time) => <button key={time} type="button" aria-pressed={time === hour}
              onClick={() => setHour(time)}>{time}시</button>)}
          </fieldset>
          <button className={styles.reserve} type="button" disabled={!available} onClick={() => {
            if (reserved) {
              setRoomIndex(0);
              setHour(14);
            }
            setReserved(!reserved);
          }}>{reserved ? "다른 모임방 찾아보기" : "이 방으로 모의 예약"}</button>
          {reserved && <details className={styles.receipt}>
            <summary>이 예약이 만들어진 과정</summary>
            <p>공간 서비스에서 {room.name}의 정원 {room.seats}명을 확인하고, 예약 서비스에서 토요일 {hour}시의 빈 시간을 확인했습니다. 두 정보를 합쳐 우리 모임의 장소를 정했습니다.</p>
          </details>}
        </div>
      </div>
    </section>
  );
}
