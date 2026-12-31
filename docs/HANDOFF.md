# 포트폴리오 인수인계

**가장 최근 상태와 다음 할 일은 [NEXT-CLAUDE.md](NEXT-CLAUDE.md)에 있다 (2026-12-31).** 아래는 그 전의 기록이다.

새 항목은 맨 위에 `## 마케팅 작품 "마케팅 운영 시스템" 상세 글·체험방 (2026-12-30, 로컬·커밋 안 함, 체험방 승인·대표 이미지 승인 대기)

- 사용자 승인(12-30): 마케팅·인사를 별도 작품 2개로 추가. 순서는 마케팅 → 인사, 각각 상세 글 → 체험방 → 대표 이미지(장면 먼저 제안) → 전시관. 홈 문구와 PDF는 두 작품이 끝난 뒤 한 번에.
- 상세 글: id `marketing-ops`, `data/` 4개 파일.
- 대표 이미지: `public/project-media/gallery-marketing-ops.webp`(1800×945), 상세·목록에 연결. 바탕은 Codex Sol Low, 글씨는 코드로 얹음.
- 체험방: `components/creator-room.tsx`·css. 가상 계정 6개 중 2명 고르기 → AI가 업체 거르기 → 코드가 팀 기준 판정 → AI 근거가 원문에 있는지 확인 → 결론. 임시 주소 `app/creator-preview/`는 전시관에 연결하면 지울 것.
- 숫자 근거: 45개→12명·제안 25개 중 개인 7명은 루트 `docs/HANDOFF.md`와 업무일지(12-22), 800자/2,200자·나쁜 예 3명은 `mkt/docs/influencer-criteria.md`. 협업 성과가 아니라고 화면에 표시. 실제 계정명·광고비·신청 수·회사명은 넣지 않음.
- 확인: tsc·eslint, 헤드리스 크롬 1280·390에서 방 전체 흐름과 상세·목록 넘침 0, 버튼 44px 이상, 오류 0. 실제 휴대폰은 확인 안 함.
- 남은 일: 이미지 승인 → 전시관(15번째) → 인사 작품. `/portfolio`(PDF)에는 아직 안 넣음. 배포 전 회사 공개 허락 확인.

## 제목 (날짜)`로 적는다.

## 전시관 걷는 사람을 사용자 캐릭터로 교체 (2026-12-31, 로컬·커밋 안 함, 화면 확인 대기)

- `gallery-nathan.glb` → `gallery-visitor.glb`(738KB). 뼈대 이름과 걷기 동작은 Nathan(CC BY 4.0) 것이라 출처 표시를 유지할 것. 만드는 순서와 남은 일은 루트 `docs/HANDOFF.md`의 같은 제목.

## 현 직장 작품 체험방 "영수증 확인" (2026-12-30, 로컬·커밋 안 함, 체험방·대표 이미지 승인, 전시관 연결함)

- 사용자 승인한 순서: ① 체험방(만듦) → ② 대표 이미지 한 장(구겨진 영수증이 빛나는 장부에 맞춰지고 한 장만 주황색, 글씨는 "부서 AI 업무 시스템"·"영수증 79% 자동 확인") → ③ 전시관 14번째(기존 액자는 옮기지 않고 빈 벽) → ④ 상세 설명(성과의 "받아쓰기 2배"는 본문으로, 그 자리에 영수증 79%) → ⑤ 홈 문구 "제품을 직접 만들고, 회사의 AX를 이끕니다."(직함은 그대로) → ⑥ 확인·PDF 다시 만들기.
- 방: `components/receipt-room.tsx`·css. 손으로 3건 → AI가 총액, 코드가 비교 → 확인 필요 2건 처리 → 결론(415/524건 79%, 틀린 금액 7,110번 중 16번 잘못 통과). 숫자 근거는 루트 `docs/support-receipt-review-plan.md`. 가게·금액은 지어낸 값, 시험 결과이며 실사용 성과가 아니라고 표시.
- 대표 이미지: `public/project-media/gallery-department-ai.webp`(1800×945). 바탕은 Codex Sol Low, 글씨는 코드로 얹음. 상세·목록·PDF 화면에도 연결.
- 상세 설명(④): 영수증 사례·한계·성과 79% 추가, 받아쓰기는 상담 지원 본문으로, 경험 4칸을 지키려고 "사내 AI 교육" 칸은 뺌(성과에는 있음). 1280·390·`/portfolio` 넘침 0. PDF 파일은 아직 다시 만들지 않음.
- 사용자 확인(12-30): 마케팅팀·인사팀 사이트는 사용자가 전부 만듦 → "직접 만든 것"에 반영. 두 팀을 별도 작품 2개로 추가하는 안을 제안함(승인 대기).
- 전시관: 2번째 순서(별자리 다음), 북쪽 벽 x=1.6 `northEntryWall`. 기존 13개 위치 그대로. 임시 `app/receipt-preview/`는 지움. 1280·390 실제 3D에서 1→2→3→2→1 걷기, 방 열기·닫기 통과. 3D 자동 점검은 크롬 창 하나에 탭 하나만(탭 여러 개면 3D가 멈춤).
- 확인: tsc·eslint, 헤드리스 크롬 1280·390에서 전체 흐름(정답·오답·되돌리기·마감 잠금·다시·건너뛰기), 넘침 0, 버튼 44px 이상, 오류 0. 실제 휴대폰은 확인 안 함.
- 배포 전: 회사 공개 허락 확인.

## 직함·Amazon 설명 정리 + PDF 교체 (2026-12-29, 로컬·커밋 안 함)

- 한 일: `/portfolio` 직함 4곳을 "AI Product Engineer"로 통일(경력란 AI Director는 유지). Amazon 설명 5곳의 "검수 Agent"를 "코드가 대조"로 수정. `public/Kang-Yeonbae-Portfolio.pdf` 교체(12쪽, 예전 파일의 틀린 정확도 95%+ 제거, 현 직장 사례 포함은 사용자 결정).
- 표지의 kangyeonbae.com은 등록되지 않은 도메인이라 Vercel 주소로 가는 "웹 포트폴리오" 링크로 바꿈.
- PDF 만드는 법: `next build` → `next start -p 3111` → 크롬 headless `--print-to-pdf --no-pdf-header-footer`로 `/portfolio` 출력 → PDF 안의 localhost 링크를 실제 주소로 바꿈(pymupdf). 내용이나 직함을 바꾸면 PDF도 다시 만들 것.
- 확인: eslint·build, PDF 12쪽 눈으로 확인(잘림·넘침 없음), localhost 링크 0.
- 남은 일: 직함에 AX를 넣을지 사용자 고민 중. 회사 공개 허락 여부는 답을 못 받음. 현 직장 작품은 대표 이미지·체험·전시관 자리가 없음(다음 작업 후보).

## Review 방 다시 만듦 (2026-12-24, 로컬·커밋 안 함)

- 사용자 승인: 끌어다 나누기는 Instagram 방과 겹쳐 "불만 리뷰 찾기"로 바꿈. 결론을 먼저 정하고 짬.
- 흐름(`review-room.tsx`·css): 니트 리뷰 12개에서 불만 고르기 → 모델과 비교(모델은 비꼬는 말 1개를 일부러 놓침) → 막대로 10만 건까지, 80만 원 vs 1천 원 → 학습 자료 고르기 40%/86% → 결론 "리뷰 읽기는 작은 모델에게, 사람은 불만 고객에게".
- 사진 `public/project-media/review-knit.webp`는 Codex Sol Low. Astryx는 쓰지 않음. 액자 그림과 같은 검정+연두.
- "화장품 리뷰만"은 자료 근거가 없어 "한 카테고리 리뷰만"으로 바꿈(사용자 확인 전).
- 확인: tsc·eslint·build, 헤드리스 크롬 1280·390(고르기·되돌리기·막대 키보드·다시·건너뛰기, 넘침 0, 버튼 44px 이상). 실제 휴대폰은 확인 안 함.
- 다음: GA4 → BigQuery → Local Browser Agent(각 방 결론부터 계획하고 승인받기).

## Instagram 방 다시 만듦 (Astryx 사용) (2026-12-24, 로컬·커밋 안 함)

- 사용자 결정: Instagram 방은 메타 디자인 시스템 Astryx로 만든다(새 UI 라이브러리 금지 규칙의 이 방만의 예외). 패키지 `@astryxdesign/core`·`@astryxdesign/theme-neutral`·`@stylexjs/stylex` 추가.
- 흐름(`insta-room.tsx`·css): 폰 두 대 "살 사람이 더 많은 쪽은?" → 고른 폰 확대, 댓글 6개를 바구니 3개에 끌기 또는 바구니 누르기 → 담을 때마다 분석기 답·이유 → 1,000개 읽기 → 3.8% vs 17.6%(지어낸 예시). 끝은 숫자가 아니라 마케터의 결정(사용자 지적 "결론이 없어"): "다음 협찬은 B처럼, 써 본 후기로" → 판단 비교표 → 지금 할 일(답글·구매 링크) → 프로젝트가 한 일 한 줄. 남은 방(Review·GA4·BigQuery·Agent)도 결론으로 끝나는지 볼 것.
- 게시물 사진: 사용자 결정으로 SVG 대신 GPT(Codex Sol Low) 그림, 인플루언서가 폰으로 찍어 올린 느낌. `public/project-media/insta-post-a.webp`(데일리룩)·`insta-post-b.webp`(텀블러 후기)·`insta-avatar.webp`, 가상 인물.
- 주의: Astryx `<Theme>`은 `<html>`에 테마를 붙이므로 쓰지 않고 방 div에 `data-astryx-theme`만 단다. `reset.css`도 넣지 않는다. Astryx CSS가 `:root`에 `color-scheme: light dark`를 넣어 `globals.css`에 `color-scheme: normal`을 뒀다(지우면 다크 모드 방문자의 다른 화면이 바뀜). 갤러리 버튼 스타일은 `revert-layer`로 걷어낸다.
- 확인: tsc·eslint·build, 헤드리스 크롬 1280·390(끌기·터치·Enter·바깥에 놓기·다시·건너뛰기, 넘침 0, VOC 방 스타일 전후 동일). 용량은 압축 기준 최대 약 131KB(CSS 60·JS 71)가 방을 열 때만 추가. 실제 휴대폰은 확인 안 함.
- 남은 일: 사용자 화면 승인(Bid 말풍선, Instagram) → Review → GA4 → BigQuery → Local Browser Agent. 미리보기 서버는 3111. 갤러리 자동 검사는 `.glb`를 막아야 화살표가 바로 이동한다.

## 액자 13장 완료 + 이름표 + 전시실 체험 개편 시작 (2026-12-23, 로컬·커밋 안 함)

- 한 일: 액자 대표 이미지 13장 모두 `public/project-media/gallery-*.webp`로 연결. 3D 이름표가 액자마다 프로젝트 이름 + "작품 보기"(`modern-gallery-scene.tsx` createArtworkLabel(name), `names` prop). MeetSub 방(`meetsub-room.tsx`)을 대기실 → 입장 → 브라우저 음성 + 단어별 자막으로 다시 만듦(단계 버튼으로 소리 없이도 가능). 카메라 켜기(getUserMedia, 좌우 반전, 대기실·회의 내 칸)와 마이크 켜기(음량만 측정해 내 칸이 초록으로 빛남, 받아쓰기 안 함, 사용자 결정: 브라우저 받아쓰기는 품질이 떨어지고 라이브 사이트는 가입이 정비 안 돼 링크하지 않음). 끄거나 방을 닫으면 장치 해제.
- 결정: 리뷰 정확도 86%, 비용 99.9% 절감은 "추정" 없이. 액자에는 안 보이는 작은 글씨를 넣지 않음.
- VOC 방(`voc-room.tsx`) 다시 만듦: 채널톡 전화 수신 → 전화 받기 → 첫 상담 직접 분류 → 분석기가 시트 칸을 한 글자씩 채움(직접 고른 분류와 규칙 결과 비교) → 끝나면 "AI 세 번 vs 규칙" 펼치기. 사용자 확인: 채널톡 API로 통화도 연동했고 상담은 거의 통화 → 입장은 "채널톡 전화 · 전화 받기", 상담 3건 중 2건 통화·1건 채팅으로 표시. 사용자 확인: 문의가 여러 판매처(네이버 쇼핑·자사몰·팝업스토어 등)에서 오고 종류도 배송·상품·이벤트 등으로 다양해 표현이 제각각 → 분류는 규칙 먼저 + 안 걸리는 상담만 AI가 분류 목록 안에서 선택. 방에 판매처 표시, 3번째 상담을 AI 분류 예시로, 펼치기를 "기준 없이 맡기면"으로, project-details 결정 문구 수정.
- Bid Master 방(`bid-room.tsx`·css 전부 새로) 사용자 선택 "지도+경주+정리": ① 서울 25개 구 지적도(사용자 결정: 라인아트 대신 사용자 eco-recycle-hub 저장소 `api/서울_시군구.svg` 경계 사용. 색이 많으면 정신없다는 피드백으로 한 색 + 구분선, 눕힌 입체 지도 위에 흰 구멍 있는 물방울 위치 핀이 서 있음(지도를 평평하게 하지 말 것, 핀 모양은 사용자 예시 그림, 빨강=메일·회색=걸러짐) → `components/bid-map.ts`, 핀은 구 이름 바로 위, 공고 내용은 핀 옆 말풍선(사용자 요청, 방향은 notices의 side로 지정, 1200px 이하는 최신 1개 + 목록), 공고 6건 모두 서울 구로)에서 시간 막대(07~19시)로 하루 빨리 감기, 조건 맞는 공고만 ✉ ② 사람 11단계 vs BidMaster 4단계 경주(단계는 예시라고 표기) ③ 오늘의 정리(6→4→3건, 메일 목록, 수집·정리·판별·알림). 흰 바탕+파랑→보라. 예전 엑셀 파서 체험은 정리의 "정리" 줄로 줄임.
- 남은 일(사용자 승인한 계획, 한 곳씩 보여 주고 승인): Bid(메일 알림→입찰/패스), Instagram(폰 확대→댓글 바구니 분류), Review(리뷰 페이지→끌어다 놓기+요금 미터기), GA4(쇼핑몰 직접 클릭→실시간 이벤트 기록), BigQuery(질문 타이핑→SQL·도장·차트, 삭제 질문 차단), Local Browser Agent(커서가 스스로 클릭→번호표·버튼 이동 시 다른 방법).
- 주의: 음성은 speechSynthesis라 기기마다 목소리·속도가 다름, 자막은 420ms/단어 타이머 기준. 미리보기 서버 3111은 이 세션이 켬.

## MeetSub 전시 추가 + 기획서 대조 (2026-12-22, 로컬·커밋 안 함)

- 한 일: MeetSub을 3D 전시 13번째 작품으로 추가(아래층 남쪽 벽, 순서는 Dubby 다음). 방은 `components/meetsub-room.tsx`, 자막 문장은 `meetsub-scenario.tsx`의 `frames`를 같이 쓴다. 위치는 `modern-gallery-scene.tsx`의 `lowerSouthWall`. `stops`와 `modernStories`는 순서가 같아야 한다.
- 확인: tsc·eslint·`npm run build` 통과. 1280 폭에서 13점 모두 걸어서 도착, 방의 진행·되감기·재시작·닫기(1280·390).
- 주의: 사용자가 12-22 15:39에 커밋 `30938e9`를 올려 교육 자료 HTML 2개도 공개 저장소에 있다. 회사 공개 허락은 아직 확인 못 함.

- 액자 대표 이미지: `gallery-dubby.webp`(앱 시작 화면을 가로로 재구성), `gallery-meetsub.webp`(앱 첫 화면 문구·로고 + 자막 예시), `gallery-snap-p.jpg`(서비스의 정식 OG 이미지), `gallery-exam-forge.webp`(Codex 그림 + 코드로 얹은 글자), `gallery-bid-master.webp`(운영 사이트 첫 화면을 재구성, 운영 사이트에는 OG 이미지 없음), `gallery-amazon-ads-agent.webp`(Amazon 공식 로고 원본 + 리포트 카드, 70% 자동화·동아일보 보도 배지를 크게. 사용자 요청으로 인물 그림은 뺌), `gallery-voc-analyzer.webp`(실체는 "AI가 CS 상담일지를 자동 작성", 40%·뉴스로드 보도, 고객사명 제외), `gallery-review-classifier.webp`(한글 제목 "리뷰 감정 분석", 99.9% 비용 절감·정확도 86%, 사용자 결정: 실제 계산한 값이라 "추정" 표기 쓰지 않음. 사용자 확인: 정확도는 86%가 맞고 포트폴리오 데이터의 95%+는 틀림), `gallery-instagram-insight.webp`(Instagram 공식 로고 원본 + 한글 제목, 성과 수치가 없어 방법 배지, 176/1,000은 체험방 예시 값으로 "예시" 표기), `gallery-ga4-validator.webp`(Google Analytics 공식 로고 + 한글 제목, 화면 ✓ / GA4 기록 ✗ 대비표. 사용자 결정: 액자에서 안 보이는 작은 글씨는 빼고 큰 글씨만), `gallery-text-to-sql.webp`(사용자 지정: 제목 "BigQuery AI Analyst" 그대로 가운데, BigQuery 아이콘(Simple Icons 모양·Google 파랑), 말풍선 좌우, 배경은 흐리고 진한 쿼리문·기호로 입체감), `gallery-local-browser-agent.webp`(로컬 Computer Use 에이전트: 노트북 + ✗ 구름, 외부 AI 호출 0건·GA4 80.5%. 고객사 업종은 넣지 않음)까지 걸었다. 별자리는 지금 그림 유지. 13장 모두 완료, 액자 옆 명판, 링크 공유 이미지. 사용자 기준: 별자리가 최고 예시. 작품을 먼저 파악하고, 보자마자 뭔지 아는 장면으로, 한 장씩. 같은 틀에 색만 바꾸는 방식은 거절됨.

### 기획서(docs/experiences)와 실제 코드의 차이

코드를 읽어 대조했다. 화면에서 직접 확인한 것은 MeetSub 방과 SpacePlace뿐이다. 아래 고치는 일은 사용자 승인 전이다.

| 상태 | 작품 | 기획과 다른 점 |
| --- | --- | --- |
| 체험 없음 | Multilingual CMS | 한국어판 발행 → 독자 화면으로 뒤집기 |
| 체험 없음 | SNS EasyUp | 메모 → 교정 → 퇴근 세 컷 |
| 체험 없음 | Cloud Run Monitor | 알림 → 로그 → 인계 당직 기록 |
| 체험 없음 | Echo Recycle Hub | 물건 뒤집어 보기 → 분류 → 배출 안내. 앞·뒷면 사진과 지역 안내 자료가 먼저 필요 |
| 결말 노출 | 스토리 카드 7장 | 입장 전에 친구 질문·대답·결과를 모두 보여 준다 |
| 결말 노출 | MeetSub 상세 | 제목이 "추진일까 연기일까?"로 답을 알려 준다 |
| 크게 다름 | Instagram | "더 팔았다"로 묻는다. 기획은 구매 의도 댓글로 통일(판매 실적으로 오해됨) |
| 크게 다름 | BigQuery | 날짜 범위가 좁아지는 달력이 없고 SQL이 먼저 나온다 |
| 크게 다름 | Amazon | 방문자가 틀린 숫자를 짚는 단계가 없다. 자동으로 진행되고 대조표는 접힌 상세 안에 있다. 밤 장면을 건너뛰는 버튼도 없다 |
| 크게 다름 | GA4 | 보고서의 빈칸에서 내가 한 쇼핑 단계로 돌아가는 연결이 없고, 답을 문장으로 먼저 말한다 |
| 일부 다름 | Bid Master | 원문 한 줄을 눌러 표준 품목을 따라가는 조작이 없다(표로 나란히만 보임) |
| 일부 다름 | Snap-p | 타깃을 바꾸기 전에 9장 생성 과정을 지나야 한다(건너뛰기 버튼은 있음) |
| 일부 다름 | Review | 한 건이 아니라 네 건에서 시작. "답은 같고"가 두 모델 정확도가 같다는 말로 읽힌다 |
| 일부 다름 | Local Browser Agent | 마지막에 장바구니 내용(색·사이즈)을 확인하는 화면이 없다 |
| 일부 다름 | 별자리 | "어느 쪽 하늘을 볼까요?"가 입구가 아니라 별 관측 도구 안에 있다 |
| 일부 다름 | Dubby | 체험용 친구라는 표시가 화면에 보이지 않는다 |
| 거의 일치 | Exam Forge, VOC, DID CMS, SpacePlace, MeetSub 방 | 큰 차이 없음 |

- 기획서 자체가 없음: `department-ai`(현 회사 작품).
- 그 밖의 미완료: Amazon 설명 5곳이 아직 "검수 Agent"(기획은 코드 검증으로 통일), `public/Kang-Yeonbae-Portfolio.pdf`는 11-20 파일, 배포 환경의 실제 DB 연결 미확인.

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
