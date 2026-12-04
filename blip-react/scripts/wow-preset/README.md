# 블립 3 · 데모 사물 프리셋 만들기

데모 사진에서 "누르면 이 사물이 깔끔하게 잘리도록" 미리 마스크를 구워 두는 도구.
결과는 `public/wow-demo/<이름>.json` — 앱의 이미지 편집창이 이 영역 안을 누르면 AI 대신 이 마스크를 쓴다.

1. 데모 사진(편집창이 쓰는 1024px 잘라낸 이미지)을 jpg로 저장
2. 포함할 점(pos) / 뺄 점(neg)을 픽셀 좌표로 주고 분할 (SAM ViT-base, 1분 내외)
   `node scripts/wow-preset/segment.mjs demo.jpg out.json '{"pos":[[395,450],[440,570]],"neg":[[330,420]]}'`
3. 후보 3개 미리보기: `node scripts/wow-preset/preview.mjs demo.jpg out.json m` → m0.jpg m1.jpg m2.jpg
4. 고른 후보 정리(작은 조각 제거·구멍 메우기·가장자리 다듬기) 후 저장
   `MIN=4000 node scripts/wow-preset/clean.mjs out.json 2 public/wow-demo/dress.json demo.jpg check.jpg`
   (이름표·검색어·설명은 환경변수 `LABEL` `QUERY` `DESC`, 미리보기 영역은 `CROP=x,y,w,h` / preview는 `CL CT CW CH`)

번진 곳은 `ERASE='x,y,w,h;…'`로 지운 뒤 정리한다 (예: 재킷 — 얼굴·뒷사람 양복 영역).
