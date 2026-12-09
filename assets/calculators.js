/* 지니어스 툴즈 계산 로직 (순수 계산) — 2026년 기준
   화면과 분리해 두어 같은 식을 테스트와 페이지가 함께 씁니다.
   구역은 계산기별로 나눠 두었습니다. 요율을 고칠 때는 해당 구역만 보면 됩니다. */
(function (root) {
  'use strict';

  /* ── 공통 ───────────────────────────────────────────────
     2026년 기준값과 누진세 계산. 모든 계산기가 함께 씁니다. */
  var C = {};

  /* 2026년 적용 최저임금: 시간급 10,320원, 월 환산 2,156,880원(209시간)
     출처: 고용노동부고시 제2025-47호 (2026.1.1~12.31) */
  C.MIN_WAGE = 10320;

  /* 국민연금 기준소득월액 상한·하한: 2026.7~2027.6 상한 6,590,000원 / 하한 410,000원
     출처: 보건복지부고시 제2026-31호 */
  C.PENSION_MAX = 6590000;
  C.PENSION_MIN = 410000;

  /* 소득세 기본세율 8단계 (소득세법 제55조, 2026.7.1 시행) */
  C.BRACKETS = [
    [14000000, 0.06], [50000000, 0.15], [88000000, 0.24], [150000000, 0.35],
    [300000000, 0.38], [500000000, 0.40], [1000000000, 0.42], [Infinity, 0.45]
  ];

  /* 근로자 표준세액공제 13만원 (소득세법 제59조의4 제9항, 2025.12.23 개정) */
  C.STD_CREDIT = 130000;

  /* 국민연금 보험료율 9.5% 중 근로자 부담 4.75%
     출처: 국민연금법 부칙(법률 제20903호), 2026.1.1 시행 */
  C.PENSION_HALF = 0.0475;

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function progressiveTax(base) {
    var tax = 0, lower = 0;
    for (var i = 0; i < C.BRACKETS.length; i++) {
      var upper = C.BRACKETS[i][0], rate = C.BRACKETS[i][1];
      if (base > lower) {
        tax += (Math.min(base, upper) - lower) * rate;
        lower = upper;
      } else break;
    }
    return tax;
  }
  function marginalRate(base) {
    for (var i = 0; i < C.BRACKETS.length; i++) if (base <= C.BRACKETS[i][0]) return C.BRACKETS[i][1];
    return 0.45;
  }
  C.progressiveTax = progressiveTax;
  C.marginalRate = marginalRate;

  /* ── 연말정산 ───────────────────────────────────────────
     근로소득공제, 카드·월세·연금계좌 공제, 결정세액까지. */
  C.earnedDeduction = function (gross) {
    var d;
    if (gross <= 5000000) d = gross * 0.7;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.4;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    return Math.min(d, 20000000, gross);
  };

  C.laborCreditCap = function (gross) {
    if (gross <= 33000000) return 740000;
    if (gross <= 70000000) return Math.max(660000, 740000 - (gross - 33000000) * 0.008);
    if (gross <= 120000000) return Math.max(500000, 660000 - (gross - 70000000) * 0.5);
    return Math.max(200000, 500000 - (gross - 120000000) * 0.5);
  };

  C.cardDeduction = function (gross, credit, check, children) {
    var threshold = gross * 0.25;
    var ded = 0;
    if (credit >= threshold) ded = (credit - threshold) * 0.15 + check * 0.30;
    else ded = Math.max(0, check - (threshold - credit)) * 0.30;
    var kids = Math.min(Math.max(0, Math.round(children || 0)), 2);
    var limit = gross <= 70000000
      ? [3000000, 3500000, 4000000][kids]
      : [2500000, 2750000, 3000000][kids];
    return { threshold: threshold, amount: Math.min(ded, limit), limit: limit, raw: ded };
  };

  /* 카드·월세·연금 공제를 0으로 두면 회사가 매달 떼는 세금(간이세액) 추정이 됩니다. */
  C.settle = function (opts) {
    var gross = Math.max(0, opts.gross || 0);
    var dependents = Math.max(1, Math.round(opts.dependents || 1));
    var credit = Math.max(0, opts.credit || 0);
    var check = Math.max(0, opts.check || 0);
    var pension = Math.max(0, opts.pension || 0);
    var rent = Math.max(0, opts.rent || 0);
    var children = Math.max(0, opts.children || 0);

    var earnedDed = C.earnedDeduction(gross);
    var laborIncome = Math.max(0, gross - earnedDed);
    var basicDed = 1500000 * dependents;
    var pensionBase = clamp(Math.floor(gross / 12 / 1000) * 1000, C.PENSION_MIN, C.PENSION_MAX);
    var pensionDed = floor10(pensionBase * C.PENSION_HALF) * 12;
    var card = C.cardDeduction(gross, credit, check, children);
    var taxBase = Math.max(0, laborIncome - basicDed - pensionDed - card.amount);
    var calcTax = progressiveTax(taxBase);

    var laborCreditRaw = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.3;
    var laborCredit = Math.min(laborCreditRaw, C.laborCreditCap(gross));

    var pensionLimit = 9000000;
    var pensionPaid = Math.min(pension, pensionLimit);
    var pensionRate = gross <= 55000000 ? 0.15 : 0.12;
    var pensionCredit = pensionPaid * pensionRate;

    var rentCap = 10000000;
    var rentRate = gross <= 55000000 ? 0.17 : 0.15;
    var rentBase = gross <= 80000000 ? Math.min(rent * 12, rentCap) : 0;
    var rentCredit = rentBase * rentRate;

    var stdCredit = rentCredit > 0 ? 0 : C.STD_CREDIT;
    var creditSum = laborCredit + pensionCredit + rentCredit + stdCredit;
    var decided = Math.max(0, calcTax - creditSum);
    var localTax = floor10(decided * 0.1);

    return {
      gross: gross, dependents: dependents,
      earnedDed: earnedDed, laborIncome: laborIncome,
      basicDed: basicDed, pensionDed: pensionDed,
      cardThreshold: card.threshold, cardLimit: card.limit, cardDed: card.amount,
      taxBase: taxBase, calcTax: calcTax, marginal: marginalRate(taxBase),
      laborCredit: laborCredit, laborCreditRaw: laborCreditRaw, laborCap: C.laborCreditCap(gross),
      pensionPaid: pensionPaid, pensionRate: pensionRate, pensionCredit: pensionCredit,
      rentBase: rentBase, rentRate: rentRate, rentCredit: rentCredit,
      stdCredit: stdCredit, creditSum: creditSum,
      decided: decided, localTax: localTax, total: decided + localTax,
      effective: gross > 0 ? (decided + localTax) / gross : 0
    };
  };

  C.withholding = function (opts) {
    return C.settle({ gross: opts.gross, dependents: opts.dependents, credit: 0, check: 0, pension: 0, rent: 0, children: 0 });
  };

  C.yearend = function (opts) {
    var now = C.settle(opts);
    var before = C.withholding({ gross: opts.gross, dependents: opts.dependents });
    var diff = before.total - now.total;
    return { now: now, before: before, diff: diff, refund: diff > 0 };
  };

  /* ── 4대보험 ────────────────────────────────────────────
     건강보험 7.19%, 장기요양 0.9448%, 고용보험 근로자 0.9%. */
  /* 건강보험료율 7.19%, 장기요양보험료율 0.9448%(건강보험료의 13.14%)
     출처: 보건복지부 2025.8.28 결정, 2026.1.1 적용 / 2025.11.4 장기요양위원회 */
  C.HEALTH_RATE = 0.0719;
  C.LTC_RATIO = 0.1314;

  /* 고용보험 실업급여 1.8%(근로자 0.9%), 고용안정·직업능력개발 0.25%(150인 미만 사업주)
     출처: 고용노동부 「고용보험 안내」 2026년 2월 기준 */
  C.EI_HALF = 0.009;
  C.EI_STABILITY = 0.0025;

  C.insurance = function (opts) {
    var monthly = Math.max(0, opts.monthly || 0);
    var base = clamp(Math.floor(monthly / 1000) * 1000, C.PENSION_MIN, C.PENSION_MAX);

    var pensionEmp = floor10(base * C.PENSION_HALF);
    var pensionEmpr = floor10(base * C.PENSION_HALF);

    var healthTotal = floor10(monthly * C.HEALTH_RATE);
    var healthEmp = floor10(healthTotal / 2);
    var healthEmpr = healthTotal - healthEmp;

    var ltcEmp = floor10(healthEmp * C.LTC_RATIO);
    var ltcEmpr = floor10(healthEmpr * C.LTC_RATIO);

    var eiEmp = floor10(monthly * C.EI_HALF);
    var eiEmpr = floor10(monthly * C.EI_HALF) + floor10(monthly * C.EI_STABILITY);

    var empSum = pensionEmp + healthEmp + ltcEmp + eiEmp;
    var emprSum = pensionEmpr + healthEmpr + ltcEmpr + eiEmpr;

    var tax = C.withholding({ gross: monthly * 12, dependents: opts.dependents || 1 });
    var incomeTax = floor10(tax.decided / 12);
    var localTax = floor10(incomeTax * 0.1);
    var net = Math.max(0, monthly - empSum - incomeTax - localTax);

    return {
      monthly: monthly,
      pensionBase: base,
      pensionEmp: pensionEmp, pensionEmpr: pensionEmpr,
      healthTotal: healthTotal, healthEmp: healthEmp, healthEmpr: healthEmpr,
      ltcTotal: ltcEmp + ltcEmpr, ltcEmp: ltcEmp, ltcEmpr: ltcEmpr,
      eiEmp: eiEmp, eiEmpr: eiEmpr,
      empSum: empSum, emprSum: emprSum,
      incomeTax: incomeTax, localTax: localTax,
      net: net,
      netRatio: monthly > 0 ? net / monthly : 0,
      totalCost: monthly + emprSum,
      pensionCapped: monthly > C.PENSION_MAX,
      pensionFloored: monthly > 0 && monthly < C.PENSION_MIN
    };
  };

  /* ── 구직급여 ───────────────────────────────────────────
     기초일액의 60%, 상한 68,100원과 하한 66,048원(8시간 기준). */
  /* 2026.1.1 이후 이직자 기준
     출처: 고용보험법 제45조·제46조, 같은 법 시행령 제68조, 고용노동부 1350 상담 */
  C.JOBSEEK_CAP = 68100;
  C.JOBSEEK_BASE_CAP = 113500;
  C.JOBSEEK_FLOOR_RATE = 0.8;

  /* 고용보험법 제50조 별표 1 */
  C.JOBSEEK_DAYS = {
    under: { lt1: 120, '1to3': 150, '3to5': 180, '5to10': 210, gte10: 240 },
    over: { lt1: 120, '1to3': 180, '3to5': 210, '5to10': 240, gte10: 270 }
  };

  C.jobseek = function (opts) {
    var amount = Math.max(0, opts.amount || 0);
    var base = opts.mode === 'day' ? Math.floor(amount) : Math.floor(amount / 30);
    var baseCapped = Math.min(base, C.JOBSEEK_BASE_CAP);
    var raw = Math.floor(baseCapped * 0.6);
    var hours = clamp(Math.round(opts.hours || 8), 1, 8);
    var floor = Math.floor(C.MIN_WAGE * C.JOBSEEK_FLOOR_RATE * hours);
    var day = Math.min(C.JOBSEEK_CAP, Math.max(floor, raw));
    var applied = raw >= C.JOBSEEK_CAP ? 'cap' : (raw <= floor ? 'floor' : 'normal');
    var years = opts.years || '1to3';
    var elderly = (opts.age || 0) >= 50 || !!opts.disabled;
    var days = (elderly ? C.JOBSEEK_DAYS.over : C.JOBSEEK_DAYS.under)[years] || 150;
    return {
      base: base, baseCapped: baseCapped, hours: hours,
      raw: raw, floor: floor, cap: C.JOBSEEK_CAP, day: day, applied: applied,
      elderly: elderly, days: days,
      total: day * days,
      month: day * 30
    };
  };

  /* ── 주휴수당 ───────────────────────────────────────────
     주 15시간 이상이면 주 40시간에 비례해 8시간까지. */
  C.weekly = function (opts) {
    var wage = Math.max(0, opts.wage || 0);
    var hours = Math.max(0, opts.hours || 0);
    var days = Math.max(1, Math.round(opts.days || 5));
    var eligible = hours >= 15;
    var paidHours = eligible ? Math.min(8, hours / 40 * 8) : 0;
    var pay = Math.floor(paidHours * wage);
    var weeksPerMonth = 365 / 7 / 12; /* 4.3452주 */
    return {
      eligible: eligible,
      wage: wage,
      paidHours: paidHours,
      pay: pay,
      dayHours: hours / days,
      weekWorkPay: Math.floor(hours * wage),
      weekTotal: Math.floor(hours * wage) + pay,
      monthPay: Math.floor(pay * weeksPerMonth),
      monthTotal: Math.floor((hours + paidHours) * weeksPerMonth * wage),
      monthHours: (hours + paidHours) * weeksPerMonth,
      wageRatio: C.MIN_WAGE > 0 ? wage / C.MIN_WAGE : 0,
      minWage: C.MIN_WAGE
    };
  };

  /* ── 내보내기 ─────────────────────────────────────────── */
  root.GTCalc = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
