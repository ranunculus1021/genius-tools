# 지니어스 툴즈 (genius-tools)

자취·세금·쇼핑·연말정산·월급 생활 계산기 8종을 한 사이트에 모은 정적 웹사이트입니다.
GitHub Pages(`main` 브랜치 `/` 루트)로 배포됩니다.

- 배포 주소: https://ranunculus1021.github.io/genius-tools/
- 애드센스 게시자 ID: `ca-pub-9183541622878863` (`ads.txt` 포함)
- 연동 블로그: https://geniuspick.tistory.com · https://blog.naver.com/ahomeof_rosalia

## 구조

```
index.html          허브
rent/               자취방 실부담·월세 세액공제
tax/                3.3% 프리랜서·알바·과외 세금
price/              쿠폰 + 용량당 최저가
card/               신용카드 vs 체크카드
yearend/            연말정산 예상 환급금
insurance/          4대보험료와 실수령액
jobseek/            실업급여(구직급여)
weekly/             주휴수당
about/ privacy/ 404.html
assets/style.css      공통 스타일 (라이트/다크)
assets/calculators.js 순수 계산 로직 (테스트와 페이지가 함께 사용)
assets/app.js         화면 연결·테마·URL 공유·계산 호출
assets/og.png         1200×630 공유 이미지
tests/calculators.test.js  손으로 검산한 기대값과 비교하는 테스트
ads.txt robots.txt sitemap.xml
```

## 계산 기준 (2026년)

- 최저임금: 시간급 10,320원, 월 환산 2,156,880원(209시간) — 고용노동부고시 제2025-47호
- 국민연금: 9.5%(근로자·사업주 각 4.75%), 기준소득월액 410,000~6,590,000원(2026.7~2027.6)
- 건강보험: 7.19%(각 3.595%), 장기요양: 0.9448%(건강보험료의 13.14%)
- 고용보험: 실업급여 1.8%(각 0.9%), 고용안정·직업능력개발 0.25%(150인 미만 사업주)
- 구직급여: 1일 상한 68,100원, 하한 66,048원(최저임금 80%×8시간), 소정급여일수 120~270일
- 소득세율: 6~45% 8단계(소득세법 제55조), 지방소득세 10%
- 근로소득공제: 소득세법 제47조, 근로소득세액공제: 제59조(한도 20~74만 원)
- 표준세액공제: 근로자 13만 원(제59조의4 제9항), 사업소득자는 7만 원
- 신용카드 소득공제: 총급여 25% 문턱, 신용 15%·체크/현금 30%, 기본한도 300/250만 원(자녀 수별 상향)
- 월세 세액공제: 총급여 8,000만 원 이하, 17%/15%, 연 1,000만 원 한도
- 연금계좌 세액공제: 연금저축 600만 원·IRP 합산 900만 원, 15%/12%
- 주휴수당: 주 15시간 이상·소정근로일 개근, 주 40시간 비례(8시간 상한)

## 수정 방법

계산식은 `assets/calculators.js`의 `weekly` / `insurance` / `jobseek` / `yearend` / `settle`에 모여 있고,
화면 연결은 `assets/app.js`의 `calcWeekly` / `calcInsurance` / `calcJobseek` / `calcYearend`가 맡습니다.
기존 4종(월세·세금·최저가·카드)은 `assets/app.js`의 `calcRent` / `calcTax` / `calcPrice` / `calcCard`에 있습니다.
입력 요소는 `data-param`(URL 공유), `data-money`(콤마 포맷), `data-default`(초기화) 속성으로 동작합니다.
광고 슬롯은 각 페이지의 주석 처리된 `<ins class="adsbygoogle">` 블록에 슬롯 ID를 넣으면 됩니다.

## 검증

```bash
node tests/calculators.test.js
```

손으로 계산한 기대값과 실제 함수 결과를 비교합니다. 요율이나 법령이 바뀌면 이 파일의 기대값도 함께 고치세요.

## 배포

```bash
git add -A && git commit -m "..." && git push origin main
```

Pages 반영까지 보통 1~2분 걸립니다. `assets/` 캐시가 남으면 `?v=2` 쿼리를 붙이세요.
