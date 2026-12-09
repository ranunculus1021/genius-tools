/* 지니어스 툴즈 — 계산 로직 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function won(n) {
    if (!isFinite(n)) return '—';
    return Math.round(n).toLocaleString('ko-KR');
  }
  function pct(n, digits) {
    if (!isFinite(n)) return '—';
    return (n * 100).toFixed(digits === undefined ? 1 : digits) + '%';
  }
  function num(el) {
    if (!el) return 0;
    var v = String(el.value == null ? '' : el.value).replace(/[^0-9.\-]/g, '');
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }
  function setText(id, text) {
    var el = document.getElementById(id);
    if (!el) return;
    var unit = null;
    for (var i = 0; i < el.children.length; i++) {
      if (el.children[i].tagName === 'SMALL') { unit = el.children[i]; break; }
    }
    el.textContent = text;
    if (unit) el.appendChild(unit);
  }
  function setHTML(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function signed(n, sign) {
    if (!isFinite(n) || Math.round(n) === 0) return '0';
    return sign + won(n);
  }

  /* ── 숫자 입력 콤마 ─────────────────────── */
  function formatMoney(el) {
    var raw = el.value;
    var caret = el.selectionStart == null ? raw.length : el.selectionStart;
    var digitsBefore = raw.slice(0, caret).replace(/[^0-9]/g, '').length;
    var digits = raw.replace(/[^0-9]/g, '').slice(0, 12);
    if (!digits) { el.value = ''; return; }
    digits = String(parseInt(digits, 10));
    var out = Number(digits).toLocaleString('ko-KR');
    el.value = out;
    var pos = 0, count = 0;
    while (pos < out.length && count < digitsBefore) {
      if (/[0-9]/.test(out.charAt(pos))) count++;
      pos++;
    }
    try { el.setSelectionRange(pos, pos); } catch (e) { /* noop */ }
  }

  function initMoneyInputs(root) {
    $$('input[data-money]', root || document).forEach(function (el) {
      if (el.dataset.moneyReady) return;
      el.dataset.moneyReady = '1';
      el.addEventListener('input', function () { formatMoney(el); });
    });
  }

  /* ── 테마 ───────────────────────────────── */
  function initTheme() {
    var root = document.documentElement;
    var saved = null;
    try { saved = localStorage.getItem('gt-theme'); } catch (e) { /* noop */ }
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isDark = root.getAttribute('data-theme') === 'dark' ||
          (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
        var next = isDark ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('gt-theme', next); } catch (e) { /* noop */ }
        btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      });
    });
  }

  /* ── URL 파라미터 ↔ 입력 ────────────────── */
  function readParams() {
    var params = new URLSearchParams(window.location.search);
    var changed = false;
    $$('[data-param]').forEach(function (el) {
      var key = el.getAttribute('data-param');
      if (!params.has(key)) return;
      var v = params.get(key);
      if (el.type === 'radio') {
        var radios = $$('input[name="' + el.name + '"]');
        radios.forEach(function (r) { r.checked = (r.value === v); });
      } else if (el.tagName === 'SELECT') {
        el.value = v;
        if (el.selectedIndex < 0) el.selectedIndex = 0;
      } else {
        el.value = v;
        if (el.hasAttribute('data-money')) formatMoney(el);
      }
      changed = true;
    });
    return changed;
  }
  function buildLink() {
    var params = new URLSearchParams();
    var seen = {};
    $$('[data-param]').forEach(function (el) {
      var key = el.getAttribute('data-param');
      if (!key || seen[key]) return;
      if (el.type === 'radio') {
        if (!el.checked) return;
        params.set(key, el.value);
      } else {
        params.set(key, String(el.value).replace(/,/g, ''));
      }
      seen[key] = true;
    });
    return window.location.origin + window.location.pathname + '?' + params.toString();
  }
  function initShare(calc) {
    $$('[data-share]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var link = buildLink();
        var done = function () {
          var old = btn.getAttribute('data-label') || btn.textContent;
          if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', old);
          btn.textContent = '링크 복사됨';
          setTimeout(function () { btn.textContent = btn.getAttribute('data-label'); }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(done, function () { window.prompt('아래 링크를 복사하세요', link); });
        } else {
          window.prompt('아래 링크를 복사하세요', link);
        }
      });
    });
    $$('[data-reset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var form = document.querySelector('[data-calc]') || btn.closest('form');
        if (!form) return;
        $$('input[data-default]', form).forEach(function (el) {
          if (el.type === 'radio') {
            var radios = $$('input[name="' + el.name + '"]', form);
            radios.forEach(function (r) { r.checked = r.getAttribute('data-default') === 'true'; });
          } else {
            el.value = el.getAttribute('data-default');
            if (el.hasAttribute('data-money')) formatMoney(el);
          }
        });
        $$('select[data-default]', form).forEach(function (el) { el.value = el.getAttribute('data-default'); });
        if (calc) calc();
      });
    });
  }

  function bind(calc, selector) {
    var root = document.querySelector(selector);
    if (!root) return;
    root.addEventListener('input', calc);
    root.addEventListener('change', calc);
  }

  /* ══════════════════════════════════════════
     1. 자취방 실부담·월세 세액공제
     ══════════════════════════════════════════ */
  function calcRent() {
    if (!$('#r-monthly')) return;
    var deposit = num($('#r-deposit'));
    var loan = num($('#r-loan'));
    var rate = num($('#r-rate'));
    var rent = num($('#r-rent'));
    var maint = num($('#r-maint'));
    var util = num($('#r-util'));
    var salary = num($('#r-salary'));
    var house = $('#r-house').value;
    var head = $('#r-head').value;

    var interest = loan * (rate / 100) / 12;
    var monthly = rent + maint + util + interest;
    var annual = monthly * 12;

    setText('r-monthly', won(monthly));
    setText('r-rent-part', won(rent));
    setText('r-maint-part', won(maint));
    setText('r-util-part', won(util));
    setText('r-interest-part', won(interest));
    setText('r-annual', won(annual));
    setText('r-own-deposit', won(Math.max(0, deposit - loan)));
    setText('r-loan-ratio', deposit > 0 ? pct(clamp(loan / deposit, 0, 1), 0) : '—');

    var limit = 10000000;
    var rentYear = Math.min(rent * 12, limit);
    var creditRate = salary <= 55000000 ? 0.17 : 0.15;
    var credit = 0;
    var ok = true;
    var reason = '';
    if (house === 'yes') { ok = false; reason = '유주택 세대는 월세 세액공제 대상이 아닙니다.'; }
    else if (head === 'member-no') { ok = false; reason = '세대주가 이미 주택 관련 공제를 받고 있으면 세대원은 공제받을 수 없습니다.'; }
    else if (salary > 80000000) { ok = false; reason = '총급여 8,000만 원을 넘으면 월세 세액공제 대상에서 빠집니다.'; }
    if (ok) credit = rentYear * creditRate;

    setText('r-credit', won(credit));
    setText('r-credit-month', won(credit / 12));
    setText('r-credit-rate', ok ? (creditRate === 0.17 ? '17%' : '15%') : '—');
    setText('r-credit-base', won(rentYear));
    setText('r-after', won(Math.max(0, monthly - credit / 12)));

    var tag = $('#r-credit-tag');
    if (tag) {
      tag.textContent = ok ? '대상' : '대상 아님';
      tag.className = 'tag' + (ok ? '' : ' warn');
    }
    var note = $('#r-credit-note');
    if (note) {
      if (ok) {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>총급여 ' +
          (creditRate === 0.17 ? '5,500만 원 이하' : '5,500만~8,000만 원') + ' 구간이라 월세의 ' + (creditRate * 100) +
          '%를 세액공제로 돌려받는 계산입니다. 월세 연 ' + won(limit) + '원까지만 반영됩니다.</div>';
      } else {
        note.className = 'notice warn';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg><div>' + reason + '</div>';
      }
    }
    var homely = $('#r-burden-share');
    if (homely) homely.textContent = monthly > 0 ? pct(rent / monthly, 0) : '—';
  }

  /* ══════════════════════════════════════════
     2. 3.3% 프리랜서·알바·과외 세금
     ══════════════════════════════════════════ */
  var INDUSTRY = {
    teacher: { name: '강사·과외교습', code: '940903', base: 0.617, over: 0.464 },
    writer: { name: '작가·번역·프리랜서', code: '940100', base: 0.587, over: 0.422 },
    dev: { name: '소프트웨어·디자인 프리랜서', code: '940926', base: 0.644, over: 0.502 },
    delivery: { name: '배달·퀵서비스', code: '940918', base: 0.794, over: 0.712 },
    etc: { name: '기타 자영·인적용역', code: '940909', base: 0.641, over: 0.497 }
  };
  var BRACKETS = [
    [14000000, 0.06], [50000000, 0.15], [88000000, 0.24], [150000000, 0.35],
    [300000000, 0.38], [500000000, 0.40], [1000000000, 0.42], [Infinity, 0.45]
  ];
  function progressiveTax(base) {
    var tax = 0, lower = 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      var upper = BRACKETS[i][0];
      var rate = BRACKETS[i][1];
      if (base > lower) {
        tax += (Math.min(base, upper) - lower) * rate;
        lower = upper;
      } else break;
    }
    return tax;
  }

  function calcTax() {
    if (!$('#t-diff')) return;
    var modeEl = $('input[name="t-mode"]:checked');
    var mode = modeEl ? modeEl.value : 'year';
    var input = num($('#t-income'));
    var gross = mode === 'month' ? input * 12 : input;
    var key = $('#t-industry').value;
    var ind = INDUSTRY[key] || INDUSTRY.teacher;
    var withheldYes = ($('input[name="t-withheld"]:checked') || {}).value === 'yes';
    var dependents = Math.max(1, Math.round(num($('#t-dependents')) || 1));
    var registered = ($('input[name="t-registered"]:checked') || {}).value === 'yes';

    var expense;
    if (gross <= 40000000) expense = gross * ind.base;
    else expense = 40000000 * ind.base + (gross - 40000000) * ind.over;
    var biz = Math.max(0, gross - expense);
    var deduction = 1500000 * dependents;
    var taxBase = Math.max(0, biz - deduction);
    var tax = progressiveTax(taxBase);
    var stdCredit = Math.min(70000, tax);
    var incomeTax = Math.max(0, tax - stdCredit);
    var local = incomeTax * 0.1;
    var total = incomeTax + local;
    var paid = withheldYes ? gross * 0.033 : 0;
    var diff = paid - total;

    setText('t-gross', won(gross));
    setText('t-expense', won(expense));
    setText('t-expense-rate', gross <= 40000000 ? pct(ind.base) : pct(ind.base) + ' + 초과분 ' + pct(ind.over));
    setText('t-biz', won(biz));
    setText('t-deduction', won(deduction));
    setText('t-taxbase', won(taxBase));
    setText('t-tax', won(tax));
    setText('t-std', won(stdCredit));
    setText('t-local', won(local));
    setText('t-total', won(total));
    setText('t-paid', won(paid));
    setText('t-industry-code', ind.code);

    var hero = $('#t-diff');
    var isRefund = diff >= 0;
    setText('t-diff', won(Math.abs(diff)));
    hero.className = 'value ' + (paid === 0 ? '' : (isRefund ? 'pos' : 'neg'));
    setText('t-diff-label', paid === 0 ? '5월에 낼 세금 (원천징수 없음)' : (isRefund ? '5월에 돌려받을 세금' : '5월에 더 낼 세금'));
    setText('t-diff-caption', paid === 0
      ? '3.3% 원천징수를 하지 않았다면 5월에 한 번에 납부합니다.'
      : (isRefund ? '미리 낸 3.3%(' + won(paid) + '원)보다 실제 세금이 적어 차액을 환급받습니다.'
                  : '미리 낸 3.3%(' + won(paid) + '원)보다 실제 세금이 많아 차액을 추가로 냅니다.'));

    var eff = gross > 0 ? total / gross : 0;
    setText('t-effective', pct(eff, 1));
    setText('t-marginal', pct(marginalRate(taxBase), 0) + ' (소득세)');

    var note = $('#t-note');
    if (note) {
      if (gross >= 75000000) {
        note.className = 'notice warn';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg><div>연 수입 7,500만 원 이상이면 단순경비율 대상이 아닐 수 있습니다. 이 계산은 추계신고를 가정한 참고값이니 장부·기준경비율 신고 여부를 세무사와 확인하세요.</div>';
      } else if (paid === 0) {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>3.3%를 떼지 않은 소득은 5월에 직접 신고·납부해야 합니다. 납부가 늦으면 무신고·납부지연 가산세가 붙습니다.</div>';
      } else {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>단순경비율은 장부 없이 추계로 신고할 때 적용되는 비율입니다. 실제 경비가 더 많다면 장부신고가 유리할 수 있습니다.</div>';
      }
    }

    /* 건강보험 피부양자 */
    var incomeOk = biz <= 20000000;
    var bizOk = registered ? biz <= 0 : biz <= 5000000;
    var healthOk = incomeOk && bizOk;
    var hTag = $('#t-health-tag');
    if (hTag) {
      hTag.textContent = healthOk ? '유지 가능성 높음' : '탈락 가능성';
      hTag.className = 'tag' + (healthOk ? '' : ' warn');
    }
    setText('t-health-income', won(biz));
    var reasons = [];
    if (!incomeOk) reasons.push('사업소득금액 ' + won(biz) + '원이 연 2,000만 원을 넘습니다.');
    if (!bizOk) {
      reasons.push(registered
        ? '사업자등록이 있어 사업소득이 있으면 금액과 상관없이 피부양자에서 빠집니다.'
        : '사업자등록이 없어도 사업소득이 연 500만 원을 넘으면 피부양자에서 빠집니다.');
    }
    var hReason = $('#t-health-reason');
    if (hReason) {
      hReason.textContent = healthOk
        ? '소득·사업소득 요건은 충족합니다. 다만 재산세 과세표준 5.4억 원 초과 여부는 따로 확인해야 합니다.'
        : reasons.join(' ');
    }
  }
  function marginalRate(base) {
    for (var i = 0; i < BRACKETS.length; i++) if (base <= BRACKETS[i][0]) return BRACKETS[i][1];
    return 0.45;
  }

  /* ══════════════════════════════════════════
     3. 쿠폰 + 용량당 최저가
     ══════════════════════════════════════════ */
  function calcPrice() {
    if (!$('#p-final')) return;
    var list = num($('#p-price'));
    var immRate = num($('#p-imm')) / 100;
    var couponRate = num($('#p-coupon')) / 100;
    var couponWon = num($('#p-coupon-won'));
    var usePoint = num($('#p-use'));
    var pointRate = num($('#p-point')) / 100;
    var ship = num($('#p-ship'));

    var imm = list * immRate;
    var afterImm = Math.max(0, list - imm);
    var couponByRate = afterImm * couponRate;
    var subtotal = Math.max(0, afterImm - couponByRate - couponWon);
    var pay = Math.max(0, subtotal - usePoint) + ship;
    var earn = subtotal * pointRate;
    var final = Math.max(0, pay - earn);
    var discount = list - final;
    var discountRate = list > 0 ? discount / list : 0;

    setText('p-final', won(final));
    setText('p-discount-rate', pct(discountRate, 1));
    setText('p-list', won(list));
    setText('p-imm-won', signed(imm, '-'));
    setText('p-coupon-won-calc', signed(couponByRate + couponWon, '-'));
    setText('p-subtotal', won(subtotal));
    setText('p-use-won', signed(Math.min(usePoint, subtotal), '-'));
    setText('p-ship-won', signed(ship, '+'));
    setText('p-pay', won(pay));
    setText('p-earn', signed(earn, '-'));
    setText('p-discount-total', signed(discount, '-'));
    setText('p-per-price', list > 0 ? pct(1 - final / list, 1) : '—');
    setText('p-pay-per', won(pay));

    /* 3개 비교 */
    var rows = [];
    for (var i = 1; i <= 3; i++) {
      var price = num($('#c-price-' + i));
      var size = num($('#c-size-' + i));
      var qty = Math.max(1, num($('#c-qty-' + i)) || 1);
      var unit = $('#c-unit-' + i).value;
      var total = size * qty;
      var per10 = total > 0 && price > 0 ? price / total * 10 : NaN;
      var per1 = total > 0 && price > 0 ? price / total : NaN;
      var nameEl = $('#c-name-' + i);
      var name = nameEl && nameEl.value.trim() ? nameEl.value.trim() : i + '번 상품';
      rows.push({ i: i, name: name, price: price, size: size, qty: qty, unit: unit, total: total, per10: per10, per1: per1 });
      setText('c-per10-' + i, isFinite(per10) ? won(per10) + '원' : '—');
      setText('c-total-' + i, total > 0 ? won(total) + unit : '—');
      setText('cmp-name-' + i, name);
      setText('cmp-line-' + i, isFinite(per10)
        ? won(per10) + '원 / 10' + unit + ' · ' + won(price) + '원'
        : '가격·용량을 입력하세요');
    }
    var valid = rows.filter(function (r) { return isFinite(r.per10); });
    var min = valid.length ? valid.reduce(function (a, b) { return a.per10 <= b.per10 ? a : b; }) : null;
    rows.forEach(function (r) {
      var tr = document.getElementById('c-row-' + r.i);
      if (!tr) return;
      var isMin = min && r.i === min.i && valid.length > 1;
      tr.classList.toggle('win', !!isMin);
      setText('c-badge-' + r.i, isMin ? '최저' : '');
      var badgeEl = document.getElementById('c-badge-' + r.i);
      if (badgeEl) badgeEl.title = isMin ? '10' + r.unit + '당 단가가 가장 낮습니다' : '';
    });
    var note = $('#c-cmp-note');
    if (note) {
      var units = valid.map(function (r) { return r.unit; });
      var mixed = units.some(function (u) { return u !== units[0]; });
      if (!valid.length) {
        note.textContent = '가격과 용량을 넣으면 10ml·10g당 단가를 계산해 가장 싼 쪽을 표시합니다.';
      } else if (mixed) {
        note.textContent = '단위(ml·g)가 섞여 있으면 무게와 부피는 직접 비교할 수 없습니다. 같은 단위끼리만 판단하세요.';
      } else if (min) {
        var second = valid.slice().sort(function (a, b) { return a.per10 - b.per10; })[1];
        note.textContent = '가장 싼 쪽은 ' + min.name + '입니다. ' +
          (second ? '2위보다 10' + min.unit + '당 ' + won(second.per10 - min.per10) + '원 쌉니다.' : '비교할 상품을 더 넣어 보세요.');
      }
    }
  }

  /* ══════════════════════════════════════════
     4. 신용카드 vs 체크카드
     ══════════════════════════════════════════ */
  function calcCard() {
    if (!$('#k-ded')) return;
    var salary = num($('#k-salary'));
    var credit = num($('#k-credit'));
    var check = num($('#k-check'));
    var kids = parseInt($('#k-kids').value, 10) || 0;
    var remainMonths = Math.max(0, num($('#k-remain')));
    var remainSpend = num($('#k-remain-spend'));

    var threshold = salary * 0.25;
    var usage = credit + check;
    var gap = Math.max(0, threshold - usage);
    var limit = salary <= 70000000
      ? [3000000, 3500000, 4000000][Math.min(kids, 2)]
      : [2500000, 2750000, 3000000][Math.min(kids, 2)];

    function deduction(c, k) {
      var d;
      if (c >= threshold) d = (c - threshold) * 0.15 + k * 0.30;
      else d = Math.max(0, k - (threshold - c)) * 0.30;
      return Math.min(d, limit);
    }

    var ded = deduction(credit, check);
    var room = Math.max(0, limit - ded);
    var rate = marginalRateForSalary(salary) * 1.1;
    var saving = ded * rate;

    setText('k-threshold', won(threshold));
    setText('k-usage', won(usage));
    setText('k-gap', gap > 0 ? won(gap) : '이미 넘음');
    setText('k-ded', won(ded));
    setText('k-limit', won(limit));
    setText('k-room', won(room));
    setText('k-saving', won(saving));
    setText('k-marginal', pct(rate, 1));
    setText('k-usage-rate', threshold > 0 ? pct(usage / threshold, 0) : '—');

    var gapTag = $('#k-gap-tag');
    if (gapTag) {
      gapTag.textContent = gap > 0 ? '문턱까지 ' + won(gap) + '원' : '문턱 통과';
      gapTag.className = 'tag' + (gap > 0 ? ' gray' : '');
    }

    /* 남은 기간 최적 배분 */
    var needCheck;
    if (credit >= threshold) needCheck = room / 0.30;
    else needCheck = (threshold - credit) + room / 0.30;
    var checkSpend = Math.min(remainSpend, Math.max(0, needCheck));
    var creditSpend = Math.max(0, remainSpend - checkSpend);
    var afterDed = deduction(credit + creditSpend, check + checkSpend);
    var gain = Math.max(0, afterDed - ded);

    setText('k-reco-check', won(checkSpend));
    setText('k-reco-credit', won(creditSpend));
    setText('k-reco-gain', won(gain * rate));
    setText('k-reco-ded', won(afterDed));
    setText('k-reco-months', remainMonths > 0 ? '남은 ' + remainMonths + '개월' : '남은 기간');

    var allCredit = deduction(credit + remainSpend, check);
    var allCheck = deduction(credit, check + remainSpend);
    setText('k-all-credit', won(allCredit * rate));
    setText('k-all-check', won(allCheck * rate));

    var reco = $('#k-reco');
    if (reco) {
      if (remainSpend <= 0) {
        reco.className = 'notice';
        reco.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>남은 지출을 넣으면 어느 카드로 쓰는 게 유리한지 계산합니다.</div>';
      } else if (room <= 0) {
        reco.className = 'notice warn';
        reco.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg><div>소득공제 한도를 이미 채웠습니다. 남은 지출은 공제보다 카드 혜택·포인트가 좋은 쪽으로 쓰는 편이 낫습니다.</div>';
      } else if (checkSpend > 0) {
        reco.className = 'notice';
        reco.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div><strong>체크카드·현금영수증으로 ' + won(checkSpend) + '원</strong>을 먼저 쓰고, 남는 ' + won(creditSpend) + '원은 신용카드로 쓰는 게 유리합니다. 이렇게 쓰면 절세액이 ' + won(gain * rate) + '원 늘어납니다.</div>';
      } else {
        reco.className = 'notice';
        reco.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>남은 지출 규모에서는 체크카드로 바꿔도 한도가 차지 않습니다. 결제 편의와 카드 혜택을 함께 보세요.</div>';
      }
    }
  }
  function marginalRateForSalary(salary) {
    var earned;
    if (salary <= 5000000) earned = salary * 0.7;
    else if (salary <= 15000000) earned = 3500000 + (salary - 5000000) * 0.4;
    else if (salary <= 45000000) earned = 7500000 + (salary - 15000000) * 0.15;
    else if (salary <= 100000000) earned = 12000000 + (salary - 45000000) * 0.05;
    else earned = 14750000 + (salary - 100000000) * 0.02;
    earned = Math.min(earned, 20000000);
    var taxable = Math.max(0, salary - earned - salary * 0.09 - 1500000);
    return marginalRate(taxable);
  }

  /* ══════════════════════════════════════════
     5. 연말정산 예상 환급금
     ══════════════════════════════════════════ */
  function calcYearend() {
    if (!$('#y-diff') || !window.GTCalc) return;
    var r = window.GTCalc.yearend({
      gross: num($('#y-gross')),
      dependents: num($('#y-dependents')) || 1,
      rent: num($('#y-rent')),
      credit: num($('#y-credit')),
      check: num($('#y-check')),
      pension: num($('#y-pension')),
      children: num($('#y-children')) || 0
    });
    var n = r.now, b = r.before;

    setText('y-diff', won(Math.abs(r.diff)));
    var hero = $('#y-diff');
    hero.className = 'value ' + (r.diff > 0 ? 'pos' : (r.diff < 0 ? 'neg' : ''));
    setText('y-diff-label', r.diff >= 0 ? '예상 환급금' : '예상 추가납부');

    setText('y-gross-out', won(n.gross));
    setText('y-earned', won(n.earnedDed));
    setText('y-labor', won(n.laborIncome));
    setText('y-basic', won(n.basicDed));
    setText('y-pension-ded', won(n.pensionDed));
    setText('y-card-ded', won(n.cardDed));
    setText('y-card-limit', '한도 ' + won(n.cardLimit));
    setText('y-taxbase', won(n.taxBase));
    setText('y-calc-tax', won(n.calcTax));
    setText('y-labor-credit', won(n.laborCredit));
    setText('y-pension-credit', won(n.pensionCredit));
    setText('y-pension-rate-label', (n.pensionRate * 100) + '%');
    setText('y-rent-credit', won(n.rentCredit));
    setText('y-rent-rate', n.rentRate > 0 && n.gross <= 80000000 ? (n.rentRate * 100) + '%' : '대상 아님');
    setText('y-std-credit', won(n.stdCredit));
    setText('y-credit-sum', won(n.laborCredit + n.pensionCredit + n.rentCredit + n.stdCredit));
    setText('y-decided', won(n.decided));
    setText('y-local', won(n.localTax));
    setText('y-total-decided', won(n.total));
    setText('y-withheld', won(b.total));
    setText('y-month', won(n.total / 12));
    setText('y-effective', pct(n.effective, 1));
    setText('y-marginal', pct(n.marginal, 0));

    var capTag = $('#y-card-tag');
    if (capTag) {
      var capped = n.cardDed >= n.cardLimit && n.cardLimit > 0;
      capTag.textContent = capped ? '한도 도달' : '한도 여유';
      capTag.className = 'tag' + (capped ? ' gray' : '');
    }
    var rentTag = $('#y-rent-rate');
    if (rentTag) {
      if (n.gross > 80000000) {
        rentTag.textContent = '대상 아님';
      } else if (n.rentCredit > 0) {
        rentTag.textContent = (n.rentRate * 100) + '% 공제, 월세 ' + won(n.rentBase) + '원';
      } else {
        rentTag.textContent = '월세 없음';
      }
    }
    var note = $('#y-note');
    if (note) {
      if (n.gross <= 0) {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>총급여를 넣으면 예상 환급액이 나옵니다.</div>';
      } else if (n.gross > 80000000) {
        note.className = 'notice warn';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg><div>총급여 8,000만 원을 넘으면 월세 세액공제 대상이 아닙니다. 카드 공제 한도도 250만 원으로 낮아집니다.</div>';
      } else {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>간이 계산입니다. 여기 없는 공제(의료비·교육비·기부금·자녀·건강보험료)를 신청하면 실제 환급액은 더 커질 수 있습니다.</div>';
      }
    }
  }

  /* ══════════════════════════════════════════
     6. 4대보험료
     ══════════════════════════════════════════ */
  function calcInsurance() {
    if (!$('#i-net') || !window.GTCalc) return;
    var modeEl = $('input[name="i-mode"]:checked');
    var mode = modeEl ? modeEl.value : 'month';
    var pay = num($('#i-pay'));
    var monthly = mode === 'year' ? pay / 12 : pay;
    var dependents = Math.max(1, Math.round(num($('#i-dependents')) || 1));
    var unit = document.getElementById('i-pay-unit');
    if (unit) unit.textContent = mode === 'year' ? '원 / 년' : '원 / 월';

    var r = window.GTCalc.insurance({ monthly: monthly, dependents: dependents });
    setText('i-net', won(r.net));
    setText('i-pension', won(r.pensionEmp));
    setText('i-health', won(r.healthEmp));
    setText('i-ltc', won(r.ltcEmp));
    setText('i-ei', won(r.eiEmp));
    setText('i-emp-sum', won(r.empSum));
    setText('i-empr-pension', won(r.pensionEmpr));
    setText('i-empr-health', won(r.healthEmpr));
    setText('i-empr-ltc', won(r.ltcEmpr));
    setText('i-empr-ei', won(r.eiEmpr));
    setText('i-empr-sum', won(r.emprSum));
    setText('i-base', won(r.pensionBase));
    setText('i-deduct-sum', won(r.empSum + r.incomeTax + r.localTax));
    setText('i-tax', won(r.incomeTax));
    setText('i-local', won(r.localTax));
    setText('i-net-ratio', pct(r.netRatio, 1));
    setText('i-total-cost', won(r.totalCost));
    setText('i-monthly', won(r.monthly));

    var tag = $('#i-base-tag');
    if (tag) {
      tag.textContent = r.pensionCapped ? '상한 적용' : (r.pensionFloored ? '하한 적용' : '소득 그대로');
      tag.className = 'tag' + (r.pensionCapped || r.pensionFloored ? ' gray' : '');
    }
    var note = $('#i-note');
    if (note) {
      if (r.monthly <= 0) {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>월 급여를 넣으면 근로자와 사업주 부담분이 나옵니다.</div>';
      } else if (r.pensionCapped) {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>국민연금은 기준소득월액 상한 ' + won(window.GTCalc.PENSION_MAX) + '원까지만 부과합니다. 월 급여가 그보다 많아도 연금 보험료는 더 늘지 않습니다.</div>';
      } else {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>2026년 요율 기준입니다. 식대 같은 비과세 항목은 보험료 기준에서 빠지므로, 실제 공제액은 급여명세서의 과세 금액으로 다시 계산해야 합니다.</div>';
      }
    }
  }

  /* ══════════════════════════════════════════
     7. 구직급여(실업급여)
     ══════════════════════════════════════════ */
  function calcJobseek() {
    if (!$('#j-day') || !window.GTCalc) return;
    var modeEl = $('input[name="j-mode"]:checked');
    var mode = modeEl ? modeEl.value : 'month';
    var amount = num($('#j-amount'));
    var unit = document.getElementById('j-amount-unit');
    if (unit) unit.textContent = mode === 'day' ? '원 / 일' : '원 / 월';

    var r = window.GTCalc.jobseek({
      mode: mode,
      amount: amount,
      years: $('#j-years').value,
      age: num($('#j-age')),
      disabled: (($('input[name="j-disabled"]:checked') || {}).value) === 'yes',
      hours: num($('#j-hours')) || 8
    });

    setText('j-day', won(r.day));
    setText('j-base', won(r.base));
    setText('j-raw', won(r.raw));
    setText('j-floor', won(r.floor));
    setText('j-cap', won(r.cap));
    setText('j-days', r.days + '일');
    setText('j-total', won(r.total));
    setText('j-month', won(r.month));
    setText('j-hours-out', r.hours + '시간');

    var tag = $('#j-apply-tag');
    if (tag) {
      tag.textContent = r.applied === 'cap' ? '상한 적용' : (r.applied === 'floor' ? '하한 적용' : '60% 그대로');
      tag.className = 'tag' + (r.applied === 'cap' ? ' gray' : '');
    }
    var note = $('#j-note');
    if (note) {
      if (r.applied === 'floor') {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>평균임금의 60%가 하한액보다 낮아 하한액을 적용했습니다. 2026년 하한은 최저임금 10,320원의 80%로, 8시간 기준 66,048원입니다.</div>';
      } else if (r.applied === 'cap') {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><div>평균임금이 높아 1일 상한액 68,100원이 적용됐습니다. 월급이 얼마든 이 이상은 나오지 않습니다.</div>';
      } else {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>1일 평균임금의 60%가 그대로 반영됐습니다. 실제 수급 자격은 이직 사유와 피보험단위기간 180일 충족 여부로 따로 판정됩니다.</div>';
      }
    }
  }

  /* ══════════════════════════════════════════
     8. 주휴수당
     ══════════════════════════════════════════ */
  function calcWeekly() {
    if (!$('#w-pay') || !window.GTCalc) return;
    var r = window.GTCalc.weekly({
      wage: num($('#w-wage')),
      hours: num($('#w-hours')),
      days: num($('#w-days')) || 1
    });
    setText('w-pay', won(r.pay));
    setText('w-hours-out', (Math.round(r.paidHours * 100) / 100).toLocaleString('ko-KR') + '시간');
    setText('w-week-work', won(r.weekWorkPay));
    setText('w-week-total', won(r.weekTotal));
    setText('w-month-pay', won(r.monthPay));
    setText('w-month-total', won(r.monthTotal));
    setText('w-day-hours', (Math.round(r.dayHours * 100) / 100).toLocaleString('ko-KR') + '시간');
    setText('w-wage-ratio', r.wage > 0 ? pct(r.wageRatio, 0).replace('%', '') + '%' : '—');
    setText('w-min-wage', won(r.minWage));

    var tag = $('#w-tag');
    if (tag) {
      tag.textContent = r.eligible ? '지급 대상' : '15시간 미만';
      tag.className = 'tag' + (r.eligible ? '' : ' warn');
    }
    var note = $('#w-note');
    if (note) {
      if (!r.eligible) {
        note.className = 'notice warn';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg><div>4주 평균 1주 소정근로시간이 15시간 미만이면 주휴일 규정이 적용되지 않습니다. 주휴수당이 나오지 않습니다.</div>';
      } else {
        note.className = 'notice';
        note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><div>그 주의 소정근로일을 모두 나갔을 때 받는 금액입니다. 지각·조퇴는 결근으로 보지 않지만, 결근한 날이 있으면 그 주 주휴수당은 나오지 않습니다.</div>';
      }
    }
    var warn = $('#w-wage-note');
    if (warn) warn.style.display = (r.wage > 0 && r.wage < r.minWage) ? '' : 'none';
  }

  /* ── 시작 ───────────────────────────────── */
  function main() {
    initTheme();
    initMoneyInputs(document);
    var page = document.body.getAttribute('data-page');
    var calc = null;
    if (page === 'rent') calc = calcRent;
    if (page === 'tax') calc = calcTax;
    if (page === 'price') calc = calcPrice;
    if (page === 'card') calc = calcCard;
    if (page === 'yearend') calc = calcYearend;
    if (page === 'insurance') calc = calcInsurance;
    if (page === 'jobseek') calc = calcJobseek;
    if (page === 'weekly') calc = calcWeekly;
    if (calc) {
      readParams();
      initShare(calc);
      var form = document.querySelector('[data-calc]');
      if (form) {
        form.addEventListener('input', calc);
        form.addEventListener('change', calc);
        form.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
      }
      calc();
      /* 모드 전환 시 금액 라벨·계산 갱신 */
      $$('input[name="t-mode"]').forEach(function (r) {
        r.addEventListener('change', function () {
          var unit = document.getElementById('t-income-unit');
          if (unit) unit.textContent = (r.value === 'month' && r.checked) ? '원 / 월' : '원 / 년';
          calc();
        });
      });
      $$('input[name="t-withheld"]').forEach(function (r) { r.addEventListener('change', calc); });
      $$('input[name="t-registered"]').forEach(function (r) { r.addEventListener('change', calc); });
    }
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
