/* 계산기 검산: node tests/calculators.test.js
   손으로 계산한 기대값과 실제 계산 결과를 비교합니다. 2026년 기준. */
const C = require('../assets/calculators.js');

let pass = 0, fail = 0;
const won = (n) => (Math.abs(n - Math.round(n)) < 0.001 ? Math.round(n).toLocaleString('ko-KR') : Number(n.toFixed(2)).toLocaleString('ko-KR'));

function check(name, actual, expected) {
  const ok = Math.abs(actual - expected) < 0.5;
  if (ok) pass++; else fail++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: 실제 ${won(actual)} / 기대 ${won(expected)}`);
}

console.log('\n[연말정산]');
let y = C.yearend({ gross: 40000000, dependents: 1, rent: 400000, credit: 12000000, check: 0, pension: 3000000, children: 0 });
check('총급여 4천 근로소득공제', y.now.earnedDed, 11250000);
check('총급여 4천 국민연금 공제', y.now.pensionDed, 1899720);
check('총급여 4천 카드 공제', y.now.cardDed, 300000);
check('총급여 4천 과세표준', y.now.taxBase, 25050280);
check('총급여 4천 산출세액', y.now.calcTax, 2497542);
check('총급여 4천 근로소득세액공제', y.now.laborCredit, 684000);
check('총급여 4천 연금계좌 공제', y.now.pensionCredit, 450000);
check('총급여 4천 월세 공제', y.now.rentCredit, 816000);
check('총급여 4천 표준세액공제 없음', y.now.stdCredit, 0);
check('총급여 4천 결정세액', y.now.decided, 547542);
check('총급여 4천 지방소득세', y.now.localTax, 54750);
check('총급여 4천 기납부 추정', y.before.total, 1901392);
check('총급여 4천 예상 환급', y.diff, 1299100);

y = C.yearend({ gross: 30000000, dependents: 2, rent: 0, credit: 6000000, check: 3000000, pension: 0, children: 1 });
check('총급여 3천 기본공제 2인', y.now.basicDed, 3000000);
check('총급여 3천 카드 공제(체크 절반)', y.now.cardDed, 450000);
check('총급여 3천 과세표준', y.now.taxBase, 15375000);
check('총급여 3천 근로소득세액공제', y.now.laborCredit, 575437.5);
check('총급여 3천 표준세액공제', y.now.stdCredit, 130000);
check('총급여 3천 결정세액', y.now.decided, 340812.5);

console.log('\n[세율·한도]');
check('과세표준 2,000만 산출세액(84만+15%)', C.progressiveTax(20000000), 1740000);
check('과세표준 6,000만 산출세액(계단식)', C.progressiveTax(60000000), 8640000);
check('근로소득공제 5,000만', C.earnedDeduction(50000000), 12250000);
check('근로소득공제 1억2천', C.earnedDeduction(120000000), 15150000);
check('근로소득세액공제 한도 3,300만', C.laborCreditCap(33000000), 740000);
check('근로소득세액공제 한도 5,000만', C.laborCreditCap(50000000), 660000);
check('근로소득세액공제 한도 8,000만', C.laborCreditCap(80000000), 500000);

console.log('\n[4대보험]');
let i = C.insurance({ monthly: 3000000, dependents: 1 });
check('월 300만 국민연금', i.pensionEmp, 142500);
check('월 300만 건강보험', i.healthEmp, 107850);
check('월 300만 장기요양', i.ltcEmp, 14170);
check('월 300만 고용보험', i.eiEmp, 27000);
check('월 300만 근로자 합계', i.empSum, 291520);
check('월 300만 사업주 합계', i.emprSum, 299020);
check('월 300만 소득세(월)', i.incomeTax, 101250);
check('월 300만 지방소득세(월)', i.localTax, 10120);
check('월 300만 실수령', i.net, 3000000 - 291520 - 101250 - 10120);
i = C.insurance({ monthly: 8000000, dependents: 1 });
check('월 800만 국민연금 상한 적용', i.pensionEmp, 313020);
check('월 800만 건강보험', i.healthEmp, 287600);
check('월 800만 장기요양', i.ltcEmp, 37790);
check('월 800만 근로자 합계', i.empSum, 710410);

console.log('\n[구직급여]');
let j = C.jobseek({ mode: 'month', amount: 3000000, years: '5to10', age: 35, hours: 8 });
check('월 300만 기초일액', j.base, 100000);
check('월 300만 60%', j.raw, 60000);
check('월 300만 하한 적용', j.day, 66048);
check('월 300만 지급일수', j.days, 210);
check('월 300만 총액', j.total, 66048 * 210);
j = C.jobseek({ mode: 'month', amount: 4500000, years: 'gte10', age: 52, hours: 8 });
check('월 450만 1일 상한 적용', j.day, 68100);
check('월 450만 50세 이상 지급일수', j.days, 270);
check('월 450만 총액', j.total, 68100 * 270);
j = C.jobseek({ mode: 'month', amount: 1500000, years: '1to3', age: 28, hours: 4 });
check('월 150만 4시간 하한', j.floor, 33024);
check('월 150만 4시간 1일액', j.day, 33024);
check('월 150만 지급일수', j.days, 150);
j = C.jobseek({ mode: 'day', amount: 112000, years: 'lt1', age: 45, hours: 8 });
check('1일 112,000 직접 입력 60%', j.day, 67200);
check('1일 112,000 범위 안', j.applied === 'normal' ? 1 : 0, 1);
j = C.jobseek({ mode: 'day', amount: 80000, years: 'lt1', age: 45, hours: 8 });
check('1일 8만은 하한 적용', j.day, 66048);

console.log('\n[주휴수당]');
let w = C.weekly({ wage: 10320, hours: 15, days: 5 });
check('시급 10,320 주 15시간 주휴수당', w.pay, 30960);
check('시급 10,320 주 15시간 주휴시간', w.paidHours, 3);
check('시급 10,320 주 15시간 월 환산', w.monthPay, Math.floor(30960 * 365 / 7 / 12));
check('시급 10,320 주 15시간 이번 주 합계', w.weekTotal, 154800 + 30960);
w = C.weekly({ wage: 12000, hours: 25, days: 4 });
check('시급 12,000 주 25시간 주휴수당', w.pay, 60000);
check('시급 12,000 주 25시간 하루 시간', w.dayHours, 6.25);
w = C.weekly({ wage: 10320, hours: 40, days: 5 });
check('주 40시간 주휴수당(8시간 상한)', w.pay, 82560);
w = C.weekly({ wage: 10320, hours: 12, days: 3 });
check('주 12시간은 15시간 미만', w.pay, 0);
check('주 12시간 지급 대상 여부', w.eligible ? 1 : 0, 0);

console.log(`\n통과 ${pass} · 실패 ${fail}`);
process.exit(fail ? 1 : 0);
