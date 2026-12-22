# 포트폴리오 인수인계

새 항목은 맨 위에 `## 제목 (날짜)`로 적는다.

## 현 직장 AI 디렉터 작품 추가 + SpacePlace 중복 해결 (2026-12-22, 로컬·커밋 안 함)

- 한 일: `department-ai`(부서 AI 업무 시스템)를 `data/` 4개 파일에 추가, `/portfolio` 경력(허들러스 ~2026.09, 교육 기업 AI Director 2026.10~)·사례 1쪽·실무 프로젝트 수 자동 계산. `app/projects/[id]/page.tsx`의 SpacePlaceScene 중복 import·렌더 제거.
- 확인: tsc·eslint 통과. 브라우저에서 상세(1280·390), `/portfolio` 12쪽 넘침 없음, SpacePlace 방·시간 6조합·예약 2가지·재시작.
- 남은 일: 회사 공개 허락·회사명·역할 구분 사용자 확인, 체험 장면(요청을 AI·코드·사람 중 어디에 맡길지 고르기), `public/Kang-Yeonbae-Portfolio.pdf` 재생성.
- 주의: 회사명·직원과 학생 이름·퇴원율 등 내부 수치는 넣지 않는다. 교육 발표자료 원본에는 직원 실명이 있어 링크하지 않고, 실명 17곳을 XXX로 바꾸고 발표자 메모를 뺀 사본 HTML 슬라이드 `public/project-media/ai-education-workshop.html`(34장)·`ai-education-developers.html`(53장)만 쓴다. 상세 페이지는 `links`의 `/project-media/*.html`을 iframe으로 바로 보여 준다. 이미지가 든 2장(office·esdeep1)과 숨긴 장은 뺐다.

## 프로젝트 소개방 게임화 시범: bid-master (2026-12-17, 보류)

**결론:** 두 번 만들어 봤지만 둘 다 포트폴리오에 붙이지 않는다. 포트폴리오 코드(`portfolio/`)는 한 줄도 바뀌지 않았다.

| 버전 | 위치 (포트폴리오 밖) | 결과 |
|---|---|---|
| 1차 카드형 (Game-Anything) | `C:\tsAiWorkspace\game-lab\bid-master\game\web\index.html` | 버튼 두 개짜리 퀴즈. 사용자 판단: 기존 bid-room보다 못함 |
| 2차 픽셀 거리 (pixelcore) | `C:\tsAiWorkspace\game-lab\bid-master\pixel\` (단일 파일 `dist\bid-master-street.html`, 2.66MB) | 보기는 좋음. Intel 내장 그래픽에서 첫 로드 약 98초라 못 씀 |

**2차 버전 내용** (다시 쓸 때 참고)
- 저녁 거리에 가상 학교 6곳이 있다. 게시판 앞에서 ↑/E를 누르면 학교별 첨부 양식을 읽는 단계가 나오고(LLM 폴백 포함), 초록(검토)·빨강(제외) 도장이 찍힌다. 우체통에 가면 검토 대상 3건 메일과 "3~4시간 → 30분"이 나온다.
- 데이터와 규칙은 `components/bid-room.tsx`와 같다. 사정률 0.88이고, 판정은 검토·검토·제외·제외·검토·제외.
- 파일
  - `brief.cjs`: 장면 계획. `node brief.cjs` → `refkit plan`
  - `main.js`: 학교를 직접 칠하는 단계, 판독·도장, 한글 HUD(DOM)
  - `index.html`
  - `DECISIONS.md`
  - `TYPING-GUIDE.md`: 낡음. 학교 칠하기 단계를 넣기 전 버전

**알게 된 것**
- 먼저 기존 방을 끝까지 읽어야 한다. 1차는 bid-room의 핵심("학교마다 양식이 달라서 사람이 하면 3~4시간")을 빼고 방문자에게 계산을 시켜서 메시지가 거꾸로 됐다.
- pixelcore를 Intel UHD 730(ANGLE D3D11)에서 돌리면 `link failed for composite`가 난다. 원인은 셰이더의 `rimLight` 본문이다. 프로젝트 엔진 사본에서 그 함수만 `return vec3(0.0)`로 바꾸면 돌아가지만, 첫 셰이더 컴파일이 약 98초 걸린다(재방문은 0.9초). 2.66MB 엔진 전체가 들어가는 것도 부담이다.
- 98초는 headless Chrome에서 잰 값이다. 사용자 Chrome에서는 직접 재지 않았지만, 사용자가 너무 오래 걸린다고 확인했다.
- 자동 캡처는 `PX_GPU=swiftshader`와 `CHROME` 경로를 지정해야 된다. 배치(`r.batch`)에서 emis 값을 크게 주면 도장이 안 보인다.

**다시 한다면**
- 무거운 WebGL 엔진은 쓰지 않는다. 기존 방처럼 가벼운 React 화면에 픽셀아트 느낌만 CSS나 이미지로 입히는 쪽이 현실적이다.
- 소개방 내용(공고가 몰리는 날, 양식이 제각각, 규칙 → LLM 폴백, 메일 발송)은 그대로 살린다.
