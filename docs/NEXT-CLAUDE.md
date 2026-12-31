# 다음 Claude에게: 다른 컴퓨터에서 이어서 하기 (2026-12-31)

이전 대화 기록이 없는 Claude가 이 문서만 읽고 이어서 할 수 있게 적었다. **이 저장소는 누구나 볼 수 있다.** 목소리 원본, 실제 사진, 비밀번호·토큰, 회사 내부 숫자와 이름은 여기에 넣지 않는다.

## 1. 처음 할 일
```bash
git clone https://github.com/KangYeonbae/portfolio.git
cd portfolio
npm ci
npx next dev -p 3111      # http://localhost:3111/explore
```
- 읽는 순서: `AGENTS.md`(이 Next.js는 예전과 다르니 `node_modules/next/dist/docs/`를 먼저 볼 것) → 이 문서 → 필요할 때 `docs/HANDOFF.md`의 해당 항목.
- **사이트 코드만 고칠 때는 이것으로 충분하다.** 새 목소리나 영상을 만들 때만 5번의 비공개 묶음이 필요하다. 묶음이 어디 있는지는 사용자에게 묻는다.
- `main`에 푸시하면 Vercel이 바로 공개한다(약 1분). 커밋·푸시는 사용자가 말했을 때만 한다.
- `next dev`가 `next-env.d.ts`를 바꾼다. 커밋하지 말고 `git checkout -- next-env.d.ts`로 되돌린다.

## 2. 지금 상태
| 일 | 상태 |
|---|---|
| 전시관을 걷는 사람을 사용자 캐릭터로 교체 | 공개함 |
| 문이 열리며 들어가는 입장 장면 | 공개함 |
| 문 앞에서 캐릭터가 목소리로 인사 | 공개함(상반신, 임시로 넣은 첫 버전) |
| 새 작품 "걸어 들어가는 포트폴리오": 상세 글, 여섯 장면 방, 10번째 액자(전체 15개) | 공개함. 액자 자리는 사용자가 확정 |
| 방의 "말 걸어 보기" 새 목소리 | 공개함 |
| 부서 AI 소개 영상(34초) 새 목소리 | **목소리만 만듦. 입 모양·합치기 남음**(3번 가) |

## 3. 다음 할 일 (사용자가 정한 것)
**가. 부서 AI 소개 영상의 목소리 바꾸기.** 지금 공개된 `public/project-media/department-ai-talk.mp4`는 예전 목소리다. 새 영상은 먼저 보여 주고 승인받은 뒤 바꾼다.
1. 묶음의 `department-ai-talk-v5/`에 새 목소리 `assets/v1~v7.wav`와 첫 장면 앞 90장이 있다. 모든 문장이 원래 시간 안에 들어가서 `index.html`의 시간은 그대로 쓴다.
2. 3번 문장은 끝을 조금 일찍 잘랐다. `voice/dept_cut.py`에서 `3: 2.84`를 `2.92` 정도로 늘리고 다시 자른 뒤 들어 본다.
3. 입 모양(약 40분): `python liveportrait/scenes_v5.py 0 2`와 `1 2`를 동시에. 이미 만든 그림은 건너뛴다.
4. 몸 움직임: `department-ai-talk-v5`에서 `clips.py` → 합치기와 줄이기는 `docs/making/character-video-guide.md`의 6·7번.

**나. 입장 인사 고도화.** 사용자 생각: "캐릭터를 **전신**으로 해서 **문 옆에서 걸어오고**, 인사하고, 말하기 시작". 말 사이에 **쉬어 가는 부분과 손동작**도 넣는다. 전신 그림과 걷는 동작이 새로 필요하다. 코드를 바꾸기 전에 할 일과 방법을 먼저 보여 주고 승인받는다.

**다. 그다음 후보:** 마케팅 작품 액자(그림 승인과 회사 공개 허락을 기다림, 후보 벽은 안쪽 방 칸막이), 인사 작품, 아직 방이 없는 작품, 홈 문구와 PDF 갱신, 실제 휴대폰 확인.

## 4. 사용자와 일하는 법
- 한국어로 짧고 쉽게 말한다. 전문 용어를 줄인다.
- 고도화는 ① 할 일 목록 ② 무엇을 어떻게 바꿀지 ③ 승인 ④ 하나씩 수정 순서. 결과물은 하나씩 보여 주고 확인받는다.
- 필요한 만큼만 고친다. 새 라이브러리, 새 디자인 체계, 부탁하지 않은 기능은 넣지 않는다.
- 인사말은 사용자가 정한 문장 그대로 쓴다: "안녕하세요, AI 프로덕트 엔지니어 강연배입니다!! 번거롭던 일들을 쉽게 풀어낸 이야기, 저와 함께 둘러보실까요~?"
- **좋아하지 않은 것:** 퀴즈로 된 방, 너무 자잘한 제작 이야기, "나를 닮은"을 앞세우는 글(중요한 것은 3D 모델을 만든 것), 음을 억지로 높인 목소리(힘 있는 것과 높은 것은 다르다), 치마 정장, 팔 길이를 숫자로 지정한 그림, 화면 가운데 작은 상자(화면 전체를 쓸 것).
- 작품 대표 그림은 별자리(`byeoljari.png`)가 기준이다. 글씨가 크고, 보자마자 무슨 작품인지 알아야 한다.

## 5. 비공개 묶음 (GitHub에 없음)
파일 이름 `portfolio-making-bundle.zip`. `C:\tsAiWorkspace\` 아래에 풀면 `github-test\`와 `voice-clone\`이 생긴다. 스크립트가 이 경로를 쓰므로 다른 곳에 풀면 경로를 고친다. 없으면 사용자에게 묻는다.
- 들어 있는 것: 캐릭터 그림, 녹음과 고른 목소리(`voice/listen/2.wav`), 입 모양·영상·3D 원본, 확인 도구, Claude 설정과 기억(`claude-settings/`).
- 다시 받아야 하는 것:
  - 목소리 모델: Hugging Face `Qwen/Qwen3-TTS-12Hz-1.7B-Base` → `voice-clone/models/1.7B-Base`(약 4GB)
  - 입 모양: `https://github.com/KlingAIResearch/LivePortrait` → `liveportrait/repo`, 모델 파일은 그 저장소 안내대로 받아 `liveportrait/weights`(약 600MB)
  - 파이썬 3.12 환경: `requirements/`의 목록 세 개. ffmpeg, Node, Chrome, 3D 작업에는 Blender

## 6. 만드는 방법
스크립트 사본은 `docs/making/`에 있다(읽기용. 실행은 묶음 안의 같은 파일로 한다). 말하는 영상의 자세한 팁은 `docs/making/character-video-guide.md`.

**목소리** `voice/own.py`
- 사용자 녹음 한 문장(`ref-5.wav`)과 그 문장의 글을 함께 넣는다. 그래야 음색뿐 아니라 **말투와 힘**까지 따라 한다. 고른 것은 시드 2.
- 문장 끝에 "감사합니다"를 붙여 만들고 쉬는 곳에서 자른다. 안 그러면 끝 음절이 끊긴다.
- 음 높이는 건드리지 않는다(갈라진다). 크기만 맞춘다.
- `voice/hear.py`(faster-whisper, 이 컴퓨터 안에서만)로 빠진 말이 없는지 본다.

**입 모양과 표정** `lips/`
- `python liveportrait/hello.py check`로 글자와 소리 시간이 맞는지 먼저 본다 → `0 2`와 `1 2`를 동시에(215장에 약 15분) → `clip`.
- 입은 소리보다 0.08초 먼저 움직인다(영상 0.35초, 소리 0.43초에 시작).
- 문 앞에 세울 때는 `greet_alpha.py`로 배경을 지운다. 투명 영상을 못 쓰는 브라우저를 위해 색은 문과 같은 갈색 위에 얹었다. 결과는 webm(투명)과 mp4 두 개.

**3D 캐릭터** `model3d/`
- 앞·옆·뒤 전신 그림 → TRELLIS(무료, 그림 세 장) → `unwrap.py`(표면 펼치기) → `paint.py`(얼굴 색) → `dress.py` → `rig.py`(뼈대와 걷기) → `gallery-visitor.glb`.
- 걷기 동작과 뼈대 이름은 Nathan(CC BY 4.0)의 것이다. **전시관의 출처 표시를 지우지 않는다.** `gallery-walker.tsx`가 뼈대 이름을 쓰므로 이름도 바꾸지 않는다.
- 쓰지 말 것: Hunyuan3D 2.0(한국 제외), NVIDIA build 체험판(공개 사용 금지), InsightFace 모델(비상업).

**액자 그림** `check/deep.mjs`
- 실제 전시관에서 액자 앞을 찍고, 그 사진을 액자에 넣어 다시 찍기를 반복한다. 제목은 `title.html`로 얹는다.
- `START=사진.png STOP=1 node deep.mjs walk 2 900 90 100 1340`. 컴퓨터가 바쁘면 걷는 거리가 달라지니 결과를 보고 고른다.

## 7. 관련 코드
| 파일 | 하는 일 |
|---|---|
| `components/project-exploration.tsx` | 작품 순서(`modernStories`), 방 연결(`customRooms`, `rooms`), 입장 문과 인사 |
| `components/modern-gallery-scene.tsx` | 액자 자리(`stops`, `frameSizes`). **`modernStories`와 순서가 같아야 한다** |
| `components/gallery-walker.tsx` | 걷기, 길 찾기, 카메라 |
| `components/making-room.tsx`, `making-figure.tsx` | 여섯 장면 방, 돌려 보는 3D 캐릭터 |
| `components/experience.module.css` | 전시관·문·인사 모양. 방의 그림 높이를 42svh로 막는 규칙이 있어 새 방에서는 풀어야 한다 |
| `data/project-*.ts`, `data/projects.ts` | 상세 글 |

입장 인사의 규칙
- 처음 온 사람에게만 한다(`localStorage`의 `gallery-greeted`). **다시 보려면 이 값을 지운다.** 움직임 줄이기를 켠 사람에게는 하지 않는다.
- 홈에서 눌러 들어오면 소리가 나고, 주소로 바로 오면 브라우저가 소리를 막아 자막과 "소리 켜기"로 시작한다.
- 전시관이 준비되면 말하던 문장까지만 하고 문이 열린다. 문장이 끝나는 시간은 `firstSentenceEnd`, `greetingEnd`. 영상을 바꾸면 이 두 값과 자막도 고친다.

## 8. 확인하는 법
- `npx tsc --noEmit`, `npx eslint components data app`, `npx next build --webpack`.
- 실제 화면: `docs/making/check/`의 스크립트가 화면 없는 Chrome으로 걸어 보고 찍는다. `hang.mjs walk`(액자까지 걷기, 방 여닫기), `greet.mjs walk 1280 760 이름`(인사), `making.mjs 390 844 이름`(여섯 장면). 1280과 390 두 크기로 본다. Chrome 창은 한 번에 하나씩, 결과 폴더 `shots/`가 있어야 한다.
- 개발 서버의 "N" 표시가 사진에 찍히지 않게 한다.
- 아직 확인하지 않은 것: 실제 휴대폰, Safari에서의 인사 영상, 느린 인터넷에서 인사 영상이 전시관 로딩을 늦추는지.
