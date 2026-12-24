"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./review-room.module.css";

// Invented reviews of one knit. "model" is what the small model answers; it misses one sarcastic complaint on purpose.
type Label = "긍정" | "중립" | "부정";
const reviews: { text: string; truth: Label; model: Label }[] = [
  { text: "색감이 사진이랑 똑같아요", truth: "긍정", model: "긍정" },
  { text: "예쁜데 두 번 빨았더니 실밥이 다 풀렸어요", truth: "부정", model: "부정" },
  { text: "배송 빠르고 포장도 꼼꼼해요", truth: "긍정", model: "긍정" },
  { text: "사이즈는 딱 정사이즈예요", truth: "중립", model: "중립" },
  { text: "교환 요청했는데 일주일째 답이 없네요", truth: "부정", model: "부정" },
  { text: "엄마 선물로 샀는데 정말 좋아하세요", truth: "긍정", model: "긍정" },
  { text: "받자마자 보풀이 일어났어요", truth: "부정", model: "부정" },
  { text: "그냥 무난한 니트예요", truth: "중립", model: "중립" },
  { text: "참 빨리도 왔네요, 2주 만에", truth: "부정", model: "긍정" },
  { text: "따뜻하고 가벼워요", truth: "긍정", model: "긍정" },
  { text: "단추가 하나 떨어진 채로 왔어요", truth: "부정", model: "부정" },
  { text: "회색도 있으면 좋겠어요", truth: "중립", model: "중립" },
];
const complaints = reviews.filter((review) => review.truth === "부정");
const alerts = reviews.filter((review) => review.model === "부정");
const missed = complaints.filter((review) => review.model !== "부정");
// Cost figures are the project's own (100k reviews a month, API price at the time).
const MONTH = 100000;
const LLM_WON = 8;
const SMALL_WON = 0.01;
const MODEL_MS = 10;
// First try: trained on one category only, then tested on food reviews it never saw.
const foodTest: { text: string; truth: Label; narrow: Label }[] = [
  { text: "맛이 진하고 양도 많아요", truth: "긍정", narrow: "중립" },
  { text: "유통기한이 얼마 안 남았네요", truth: "부정", narrow: "중립" },
  { text: "그냥 평범한 맛", truth: "중립", narrow: "중립" },
];
const training = {
  narrow: { label: "한 카테고리 리뷰만", accuracy: "40%", note: "배운 적 없는 상품군의 말투는 읽지 못했습니다. 실제로 겪은 실패입니다." },
  wide: { label: "5개 카테고리 10만 건", accuracy: "86%", note: "여러 상품군의 말투를 배우자 정확도가 올랐습니다. (고정 테스트 분할 기준)" },
};
const titles = {
  hunt: ["새 리뷰 12개, 화난 고객을 찾아 주세요", "불만이 담긴 리뷰만 모두 누르세요. 칭찬처럼 보이는 불만도 섞여 있습니다."],
  check: ["모델도 같은 리뷰를 읽었습니다", "1.2MB짜리 자체 모델이 긍정·중립·부정으로 나눈 결과입니다."],
  month: ["이 리뷰가 한 달에 10만 건이라면?", "막대를 끝까지 밀어 보세요."],
  train: ["싸도 잘 맞힐까요?", "모델에게 무엇을 읽혀서 가르칠지 골라 보세요. 처음 보는 식품 리뷰로 시험합니다."],
  end: ["리뷰 읽기는 작은 모델에게, 사람은 불만 고객에게", "모두 읽는 일은 모델이 하고, 담당자는 알림이 온 고객부터 챙깁니다."],
};
type Step = keyof typeof titles;

const won = (value: number) => `₩${Math.round(value).toLocaleString("ko-KR")}`;
const duration = (seconds: number) => seconds >= 3600 ? `약 ${Math.round(seconds / 3600).toLocaleString("ko-KR")}시간` : `약 ${Math.max(1, Math.round(seconds / 60))}분`;
// The slider is logarithmic so that the first reviews are as easy to feel as the last ones.
const countAt = (slide: number) => Math.round(reviews.length * (MONTH / reviews.length) ** (slide / 100));

export default function ReviewRoom() {
  const [step, setStep] = useState<Step>("hunt");
  const [marked, setMarked] = useState<string[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [slide, setSlide] = useState(0);
  const [train, setTrain] = useState<keyof typeof training | null>(null);
  const startedAt = useRef(0);
  const shownStep = useRef<Step>("hunt");
  const title = useRef<HTMLDivElement>(null);
  const count = countAt(slide);
  const found = complaints.filter((review) => marked.includes(review.text)).length;
  const extra = marked.length - found;

  // The pressed button disappears with its step, so focus moves to the next step's title.
  useEffect(() => {
    if (step === "hunt") startedAt.current = performance.now();
    if (shownStep.current === step) return;
    shownStep.current = step;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const toggle = (text: string) => setMarked(marked.includes(text) ? marked.filter((item) => item !== text) : [...marked, text]);
  const finishHunt = () => { setSeconds((performance.now() - startedAt.current) / 1000); setStep("check"); };
  const restart = () => { setMarked([]); setSeconds(0); setSlide(0); setTrain(null); setStep("hunt"); };

  return <div className={styles.room}>
    <header className={styles.toolbar}>
      <form method="dialog"><button type="submit" autoFocus>← 전시관으로 돌아가기</button></form>
      <div className={styles.toolbarActions}>
        {step !== "end" && <button type="button" onClick={() => setStep("end")}>바로 결론 보기</button>}
        <Link href="/projects/review-classifier" prefetch={false}>프로젝트 자세히 보기 ↗</Link>
      </div>
    </header>
    <div className={styles.body}>
      <div>
        <p className={styles.roomName}>리뷰 판독실 · 지어낸 상품과 리뷰</p>
        <h1 id="project-preview-title">Review Sentiment Classifier</h1>
      </div>
      <div ref={title} tabIndex={-1} className={styles.title}>
        <h2>{titles[step][0]}</h2>
        <p>{titles[step][1]}</p>
      </div>

      {(step === "hunt" || step === "check") && <section className={styles.shop} aria-label="상품 리뷰">
        <div className={styles.product}>
          <Image src="/project-media/review-knit.webp" alt="나무 옷걸이에 걸린 크림색 니트 가디건" width={800} height={800} sizes="(max-width: 760px) 6rem, 18rem" />
          <div><b>데일리 니트 가디건</b><span>리뷰 {reviews.length}개</span></div>
        </div>
        {step === "hunt" ? <ul className={styles.reviews}>
          {reviews.map((review) => <li key={review.text}>
            <button type="button" aria-pressed={marked.includes(review.text)} onClick={() => toggle(review.text)}>{review.text}</button>
          </li>)}
        </ul> : <ul className={styles.reviews}>
          {reviews.map((review) => {
            const mine = marked.includes(review.text);
            const complaint = review.truth === "부정";
            const note = review.model !== review.truth ? "모델이 놓친 불만" : complaint && !mine ? "내가 놓친 불만" : !complaint && mine ? "불만 아님" : null;
            return <li key={review.text} className={styles.result} data-complaint={complaint}>
              <span>{review.text}{note && <small>{note}</small>}</span>
              <b data-label={review.model}>{review.model}</b>
            </li>;
          })}
        </ul>}
      </section>}

      {step === "hunt" && <button type="button" className={styles.primary} onClick={finishHunt}>{marked.length ? `${marked.length}개 골랐어요 · 모델과 비교하기` : "못 찾겠어요 · 모델과 비교하기"}</button>}

      {step === "check" && <>
        <div className={styles.versus}>
          <div><span>나</span><b>불만 {complaints.length}개 중 {found}개</b><p>{Math.max(1, Math.round(seconds))}초 걸림{extra > 0 && ` · 불만 아닌 것 ${extra}개`}</p></div>
          <div data-model="true"><span>자체 모델 1.2MB</span><b>불만 {complaints.length}개 중 {alerts.length}개</b><p>한 건에 약 {MODEL_MS}ms · “{missed[0].text}”는 비꼬는 말이라 놓침</p></div>
        </div>
        <button type="button" className={styles.primary} onClick={() => setStep("month")}>한 달치로 늘려 보기</button>
      </>}

      {step === "month" && <>
        <section className={styles.panel}>
          <label className={styles.slider}>
            <span>리뷰 <b>{count.toLocaleString("ko-KR")}건</b></span>
            <input type="range" min={0} max={100} value={slide} aria-valuetext={`${count.toLocaleString("ko-KR")}건`} onChange={(event) => setSlide(Number(event.target.value))} />
          </label>
          <div className={styles.meters}>
            {[{ name: "범용 LLM API", price: LLM_WON }, { name: "자체 모델 1.2MB", price: SMALL_WON }].map((meter) => <div key={meter.name} data-small={meter.price === SMALL_WON}>
              <span>{meter.name}</span>
              <b>{won(count * meter.price)}</b>
              <i aria-hidden="true"><em style={{ width: `${count * meter.price / (MONTH * LLM_WON) * 100}%` }} /></i>
              <small>{count.toLocaleString("ko-KR")}건 × 약 {meter.price}원</small>
            </div>)}
          </div>
          <p className={styles.note}>{seconds > 0 && `방금 내 속도로 읽으면 ${duration(seconds / reviews.length * count)}, `}모델은 {duration(count * MODEL_MS / 1000)}. 비용은 당시 API 단가 기준입니다.</p>
        </section>
        {slide === 100
          ? <button type="button" className={styles.primary} onClick={() => setStep("train")}>한 달 80만 원이 1천 원으로 · 그런데 잘 맞힐까?</button>
          : <button type="button" className={styles.primary} onClick={() => setSlide(100)}>한 달치 10만 건으로</button>}
      </>}

      {step === "train" && <>
        <div className={styles.choices} role="group" aria-label="학습 자료">
          {(Object.keys(training) as (keyof typeof training)[]).map((key) => <button key={key} type="button" aria-pressed={train === key} onClick={() => setTrain(key)}>{training[key].label}</button>)}
        </div>
        <section className={styles.panel} aria-live="polite">
          <ul className={styles.reviews}>
            {foodTest.map((review) => {
              const answer = train && (train === "narrow" ? review.narrow : review.truth);
              return <li key={review.text} className={styles.result}>
                <span>{review.text}{answer && answer !== review.truth && <small>틀림 · 정답은 {review.truth}</small>}</span>
                <b data-label={answer ?? undefined}>{answer ?? "?"}</b>
              </li>;
            })}
          </ul>
          <p className={styles.accuracy}>{train ? <><b>정확도 {training[train].accuracy}</b> {training[train].note}</> : "위에서 학습 자료를 고르면 시험 결과가 나옵니다."}</p>
        </section>
        {train === "narrow" && <button type="button" className={styles.primary} onClick={() => setTrain("wide")}>더 넓게 가르쳐 보기</button>}
        {train === "wide" && <button type="button" className={styles.primary} onClick={() => setStep("end")}>결론 보기</button>}
      </>}

      {step === "end" && <>
        <div className={styles.facts}>
          <div><span>한 달 10만 건 읽는 비용</span><b>99.9% 절감</b><p>LLM API 약 80만 원 → 자체 모델 약 1천 원 (당시 단가 기준)</p></div>
          <div><span>정확도</span><b>86%</b><p>100건 중 약 14건은 틀리니, 알림은 사람이 확인합니다</p></div>
        </div>
        <section className={styles.panel}>
          <h3>담당자가 받는 알림: {reviews.length}개 중 {alerts.length}개만</h3>
          <ul className={styles.alerts}>{alerts.map((review) => <li key={review.text}><b data-label="부정">부정</b>{review.text}</li>)}</ul>
          <p className={styles.note}>지금 할 일: 확인하고 답글부터. 모델이 놓친 “{missed[0].text}” 같은 말은 재학습이 필요합니다.</p>
        </section>
        <div className={styles.closing}>
          <p>리뷰마다 LLM을 부르던 일을 1.2MB 모델로 바꾸고, 부정 리뷰를 담당자 알림까지 이었습니다.</p>
          <button type="button" onClick={restart}>처음부터 다시</button>
        </div>
      </>}
    </div>
  </div>;
}
