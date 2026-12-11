/* 기대값은 KASI 음양력 변환계산과 월력요항의 월별 초하루·월 길이를 사용한다.
 * https://astro.kasi.re.kr/life/pageView/8
 * https://astro.kasi.re.kr/life/pageView/1
 */
function testLunarCalendar(engine, push) {
  var conversions = [
    [1921, 1, 1, false, '1921-02-08'],
    [2012, 3, 1, true, '2012-04-21'],
    [2012, 3, 30, true, '2012-05-20'],
    [2017, 5, 1, true, '2017-06-24'],
    [2020, 4, 1, true, '2020-05-23'],
    [2023, 2, 1, false, '2023-02-20'],
    [2023, 2, 30, false, '2023-03-21'],
    [2023, 2, 1, true, '2023-03-22'],
    [2023, 2, 29, true, '2023-04-19'],
    [2023, 3, 1, false, '2023-04-20'],
    [2023, 12, 30, false, '2024-02-09'],
    [2024, 1, 1, false, '2024-02-10'],
    [2025, 6, 1, false, '2025-06-25'],
    [2025, 6, 1, true, '2025-07-25'],
    [2026, 8, 15, false, '2026-09-25'],
    [2050, 11, 18, false, '2050-12-31']
  ];
  conversions.forEach(function (c) {
    var label = '음력 ' + c[0] + '년 ' + (c[3] ? '윤' : '평') + c[1] + '월 ' + c[2] + '일';
    var value;
    try {
      var solar = engine.lunarToSolar(c[0], c[1], c[2], c[3]);
      value = [solar.year, String(solar.month).padStart(2, '0'), String(solar.day).padStart(2, '0')].join('-');
    } catch (e) { value = e.message; }
    push(label, value === c[4], value + ' (기대 ' + c[4] + ')');
  });

  var invalid = [
    [2023, 2, 30, true, '작은 윤달의 30일'],
    [2024, 2, 1, true, '윤달이 없는 해'],
    [2025, 5, 1, true, '실제 윤달과 다른 달'],
    [2025, 13, 1, false, '13월'],
    [2025, 6, 0, false, '0일'],
    [1920, 1, 1, false, '시작 연도 이전'],
    [2050, 11, 19, false, '마지막 변환일 다음 날'],
    [2051, 1, 1, false, '지원 연도 이후']
  ];
  invalid.forEach(function (c) {
    var error = '';
    try { engine.lunarToSolar(c[0], c[1], c[2], c[3]); } catch (e) { error = e.message; }
    push('음력 입력 거부 · ' + c[4], !!error, error);
  });

  // 양력 환산 → 진태양시 → 조자시 순서와 주문에 쓸 원래 양력 생일을 함께 검산한다.
  [
    { label: '출생 시각 모름', hour: null, minute: 0 },
    { label: '경도 보정으로 날짜가 바뀌는 자정', hour: 0, minute: 5 },
    { label: '조자시 경계', hour: 23, minute: 35 }
  ].forEach(function (c) {
    try {
      var input = { hour: c.hour, minute: c.minute, trueSolar: true, lng: 126.978 };
      var lunar = engine.compute(Object.assign({}, input, { year: 2023, month: 2, day: 1, calendar: 'lunar', isLeapMonth: true }));
      var solar = engine.compute(Object.assign({}, input, { year: 2023, month: 3, day: 22 }));
      var sameChart = lunar.ganji === solar.ganji && JSON.stringify(lunar.adjustedTime) === JSON.stringify(solar.adjustedTime);
      var birth = lunar.input;
      push('음양력 원국 일치 · ' + c.label, sameChart && birth.year === 2023 && birth.month === 3 && birth.day === 22, lunar.ganji);
    } catch (e) { push('음양력 원국 일치 · ' + c.label, false, e.message); }
  });
}
