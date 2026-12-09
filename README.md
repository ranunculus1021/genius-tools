# 지니어스 툴즈 (genious-tools)

자취·세금·쇼핑·연말정산 생활 계산기 4종을 한 사이트에 모은 정적 웹사이트입니다.
GitHub Pages(`main` 브랜치 `/` 루트)로 배포됩니다.

- 배포 주소: https://ranunculus1021.github.io/genious-tools/
- 애드센스 게시자 ID: `ca-pub-9183541622878863` (`ads.txt` 포함)
- 연동 블로그: https://geniuspick.tistory.com · https://blog.naver.com/ahomeof_rosalia

## 구조

```
index.html          허브
rent/               자취방 실부담·월세 세액공제
tax/                3.3% 프리랜서·알바·과외 세금
price/              쿠폰 + 용량당 최저가
card/               신용카드 vs 체크카드
about/ privacy/ 404.html
assets/style.css    공통 스타일 (라이트/다크)
assets/app.js       4종 계산 로직 (바닐라 JS, 의존성 없음)
assets/og.png       1200×630 공유 이미지
ads.txt robots.txt sitemap.xml
```

## 계산 기준

- 월세 세액공제: 국세청 안내(총급여 8,000만 원 이하, 17%/15%, 연 1,000만 원 한도)
- 단순경비율: 국세청 2025년 귀속 경비율 고시(제2026-14호), 인적용역 4,000만 원 초과분 초과율 적용
- 소득세율: 6~45% 8단계, 지방소득세 10%, 표준세액공제 7만 원
- 건강보험 피부양자: 합산소득 2,000만 원, 사업소득 500만 원(사업자등록 없음), 재산 5.4억 원
- 신용카드 소득공제: 총급여 25% 문턱, 신용 15%·체크/현금 30%, 기본한도 300/250만 원(자녀 수별 상향)

## 수정 방법

계산식은 `assets/app.js`의 `calcRent` / `calcTax` / `calcPrice` / `calcCard`에 모여 있습니다.
입력 요소는 `data-param`(URL 공유), `data-money`(콤마 포맷), `data-default`(초기화) 속성으로 동작합니다.
광고 슬롯은 각 페이지의 주석 처리된 `<ins class="adsbygoogle">` 블록에 슬롯 ID를 넣으면 됩니다.

## 배포

```bash
git add -A && git commit -m "..." && git push origin main
```

Pages 반영까지 보통 1~2분 걸립니다. `assets/` 캐시가 남으면 `?v=2` 쿼리를 붙이세요.
