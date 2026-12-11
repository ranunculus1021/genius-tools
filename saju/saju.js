/*!
 * saju.js — 사주 페이지 UI (무료 리포트 렌더, 결제 흐름, 유료 리포트 렌더)
 * 유료 본문은 이 파일에 없다. 서버(worker)에서 결제 확인 뒤 JSON으로 내려온다.
 */
(function () {
  'use strict';
  var CFG = window.SAJU_CONFIG || {};
  var E = window.SajuEngine;
  var D = E.data;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var state = { chart: null, free: null, gender: 'none', pay: null, widgets: null, toss: null };
  var STORE_KEY = 'saju-order-v1';

  /* ── 테마 ─────────────────────────────── */
  try {
    var savedTheme = localStorage.getItem('gt-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') document.documentElement.setAttribute('data-theme', savedTheme);
  } catch (e) {}
  $$('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var root = document.documentElement;
      var isDark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
      var next = isDark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      btn.setAttribute('aria-pressed', String(next === 'dark'));
      try { localStorage.setItem('gt-theme', next); } catch (e) {}
    });
  });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ── 입력 ─────────────────────────────── */
  $$('#f-gender .sj-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.gender = chip.getAttribute('data-gender');
      $$('#f-gender .sj-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
    });
  });
  var timeInput = $('#f-time'), noTime = $('#f-notime');
  noTime.addEventListener('change', function () {
    timeInput.disabled = noTime.checked;
    if (noTime.checked) timeInput.value = '';
  });

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function readForm() {
    var err = $('#f-error');
    err.hidden = true;
    var dateVal = $('#f-birth').value;
    if (!dateVal) return fail('생년월일을 넣어 주세요.');
    if (!$('#f-agree').checked) return fail('계산 처리를 위한 동의에 체크해 주세요.');
    var parts = dateVal.split('-').map(Number);
    var hour = null, minute = 0;
    if (!noTime.checked) {
      var raw = timeInput.value.replace(/\s/g, '').replace(/[^0-9:]/g, '');
      if (!raw) return fail('태어난 시간을 넣거나 "시간을 몰라요"를 체크해 주세요.');
      var m = raw.match(/^(\d{1,2}):?(\d{2})$/);
      if (!m) return fail('시간은 14:30처럼 넣어 주세요.');
      hour = Number(m[1]); minute = Number(m[2]);
      if (hour > 23 || minute > 59) return fail('시간을 다시 확인해 주세요. 0시부터 23시 59분 사이입니다.');
    }
    return {
      name: $('#f-name').value.trim(),
      year: parts[0], month: parts[1], day: parts[2],
      hour: hour, minute: minute,
      gender: state.gender,
      lng: parseFloat($('#f-place').value),
      trueSolar: $('#f-truesolar').checked && hour !== null
    };
    function fail(msg) { err.textContent = msg; err.hidden = false; return null; }
  }

  $('#saju-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = readForm();
    if (!input) return;
    try {
      var chart = E.compute(input);
      state.chart = chart;
      state.free = E.buildFree(chart);
    } catch (e) {
      var msg = e && e.message === 'out_of_range' ? '1925년부터 2095년 사이 생년월일만 계산할 수 있습니다.'
        : e && e.message === 'bad_date' ? '생년월일을 다시 확인해 주세요.'
        : '계산 중 문제가 생겼습니다. 입력값을 확인해 주세요.';
      var err = $('#f-error'); err.textContent = msg; err.hidden = false;
      return;
    }
    renderFree(state.chart, state.free);
    $('#paid').hidden = true;
    $('#result').hidden = false;
    $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ── 무료 리포트 ───────────────────────── */
  var EL_CLASS = ['el-mok', 'el-hwa', 'el-to', 'el-geum', 'el-su'];

  function renderFree(chart, free) {
    var dm = chart.dayMaster;
    $('#res-title').textContent = (chart.input.name ? chart.input.name + ' 님의 ' : '') + '사주 원국';
    $('#res-sub').textContent = chart.hasTime ? '4주 8자' : '3주 6자 (시간 모름)';

    var order = ['hour', 'day', 'month', 'year'];
    var byKey = {};
    chart.pillars.forEach(function (p) { byKey[p.key] = p; });
    var html = '';
    ['hour', 'day', 'month', 'year'].forEach(function (key) {
      var p = byKey[key];
      if (!p) {
        html += '<div class="pillar-col"><div class="cap">시주 <b>모름</b></div>' +
          '<div class="pillar-box" style="min-height:132px;display:grid;place-items:center;color:var(--muted);font-size:12px;">시간 미입력</div></div>';
        return;
      }
      var gEl = EL_CLASS[D.GAN_ELEM[p.gan]], zEl = EL_CLASS[D.ZHI_ELEM[p.zhi]];
      var god = chart.tenGods[key];
      html += '<div class="pillar-col' + (key === 'day' ? ' me' : '') + '">' +
        '<div class="cap">' + p.label + (key === 'day' ? ' <b>나</b>' : '') + '</div>' +
        '<div class="pillar-box ' + gEl + '">' +
          '<div class="pillar-char">' + D.GAN[p.gan] + '<span class="ko">' + D.GAN_KO[p.gan] + '</span></div>' +
          '<div class="pillar-char zhi ' + zEl + '">' + D.ZHI[p.zhi] + '<span class="ko">' + D.ZHI_KO[p.zhi] + '</span></div>' +
          '<div class="pillar-god">' + (god === '일간' ? '일간' : god) + '</div>' +
        '</div></div>';
    });
    $('#pillars').innerHTML = html;

    var meta = [];
    if (chart.input.name) meta.push('<b>' + esc(chart.input.name) + '</b>');
    meta.push(chart.solar.y + '년 ' + chart.solar.m + '월 ' + chart.solar.d + '일' +
      (chart.hasTime ? ' ' + pad2(chart.input.hour) + ':' + pad2(chart.input.minute) : ' 시간 모름'));
    if (chart.adjusted) {
      var a = chart.adjustedTime;
      meta.push('<span class="adj">진태양시 ' + (chart.adjusted > 0 ? '+' : '') + chart.adjusted + '분 → ' +
        pad2(a.hour) + ':' + pad2(a.minute) + '</span>');
    }
    meta.push('절기 ' + chart.jie.name + ' 이후 · ' + chart.animal + '띠 · 양 ' + chart.yang + ' 음 ' + chart.yin);
    $('#chart-meta').innerHTML = meta.join(' · ');

    // 오행
    var total = chart.counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var colors = [D.ELEM_COLOR[0], D.ELEM_COLOR[1], D.ELEM_COLOR[2], D.ELEM_COLOR[3], D.ELEM_COLOR[4]];
    $('#ohaeng').innerHTML = chart.counts.map(function (c, i) {
      var pct = Math.round(c / total * 100);
      return '<div class="ohaeng-row">' +
        '<span class="nm" style="color:' + colors[i] + '">' + D.ELEM[i] + ' <small>' + D.ELEM_HANJA[i] + '</small></span>' +
        '<span class="ohaeng-track"><span class="ohaeng-fill" style="width:' + Math.max(c / total * 100, c ? 6 : 0) + '%;background:' + colors[i] + '"></span></span>' +
        '<span class="pct">' + c + '자 ' + pct + '%</span></div>';
    }).join('');
    var strongest = D.ELEM[chart.strongElem];
    var missing = chart.missingElems.map(function (i) { return D.ELEM[i]; });
    $('#ohaeng-note').innerHTML = strongest + ' 기운이 가장 강하고, ' +
      (missing.length ? missing.join('·') + '은 원국에 아예 없습니다.' : '비어 있는 기운은 없습니다. 대신 가장 약한 기운이 ' + D.ELEM[chart.weakElems[0]] + '입니다.');

    // 일간
    $('#master-glyph').textContent = D.GAN[dm.gan];
    $('#master-name').textContent = dm.ko + ', ' + free.hero.masterName;
    var master = E.text.DAY_MASTER[dm.gan];
    $('#master-body').innerHTML = master.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');

    var face = free.sections.filter(function (s) { return s.id === 'gyeot'; })[0];
    var inner = free.sections.filter(function (s) { return s.id === 'sok'; })[0];
    var sinsal = free.sections.filter(function (s) { return s.id === 'sinsal'; })[0];
    $('#face-body').innerHTML = '<p style="font-size:12.5px;color:var(--muted);margin-bottom:6px;">' + esc(face.title) + '</p><p>' + esc(face.body) + '</p>' +
      (inner ? '<p style="font-size:12.5px;color:var(--muted);margin:14px 0 6px;">' + esc(inner.title) + '</p><p>' + esc(inner.body) + '</p>' : '');
    $('#inner-body').innerHTML = sinsal ? '<p>' + esc(sinsal.body) + '</p>' : '<p style="color:var(--muted);font-size:13.5px;">원국에 눈에 띄는 살은 잡히지 않았습니다.</p>';

    var chips = [];
    chart.sinsal.forEach(function (s) { if (chips.indexOf(s.name) < 0) chips.push(s.name); });
    $('#sinsal-chips').innerHTML = chips.map(function (c) {
      var hot = c === '도화' ? ' hot' : '';
      return '<span class="sj-tag' + hot + '">' + c + '</span>';
    }).join('') + '<span class="sj-tag">' + chart.stages.day + '</span>';

    renderChapters(free.teasers, free.price);
    state.pay = null;
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── 잠금 카드 ─────────────────────────── */
  function renderChapters(teasers, price) {
    $('#chapter-list').innerHTML = teasers.map(function (t) {
      var widths = [96, 88, 72];
      return '<li class="chapter locked">' +
        '<div class="num">' + pad2(t.no) + '장</div>' +
        '<h3>' + esc(t.title) + (t.adult ? '<span class="adult-badge">19</span>' : '') + '</h3>' +
        '<p class="teaser">' + esc(t.teaser) + '</p>' +
        '<div class="blur-lines" aria-hidden="true">' +
          widths.map(function (w) { return '<div class="blur-line" style="width:' + w + '%"></div>'; }).join('') +
        '</div>' +
        '<div class="lock-fade"></div>' +
        '</li>';
    }).join('');
    if (price) {
      $('.sj-cta .price .now').textContent = price.now.toLocaleString('ko-KR') + '원';
      $('.sj-cta .price .was').textContent = price.list.toLocaleString('ko-KR') + '원';
      $('#order-amount').textContent = price.now.toLocaleString('ko-KR') + '원';
    }
    $('#paid').hidden = true;
  }

  /* ── 결제 시트 ─────────────────────────── */
  var modal = $('#pay-modal');
  function openModal() {
    if (!state.chart) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#order-name').textContent = (state.chart.input.name ? state.chart.input.name + ' 님' : '내') + ' 사주 전체 풀이';
    var live = CFG.tossClientKey && CFG.apiBase;
    $('#pay-demo').hidden = !!live;
    $('#btn-pay').disabled = true;
    setTimeout(function () { $('#agree-refund').focus(); }, 30);
    if (live) initToss();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  $$('[data-close]').forEach(function (el) { el.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  $('#btn-buy').addEventListener('click', openModal);

  function agreeOk() {
    return $('#agree-refund').checked && $('#agree-adult').checked && $('#agree-privacy').checked;
  }
  ['#agree-refund', '#agree-adult', '#agree-privacy'].forEach(function (sel) {
    $(sel).addEventListener('change', function () { $('#btn-pay').disabled = !agreeOk(); });
  });

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function initToss() {
    if (state.widgets) return;
    loadScript('https://js.tosspayments.com/v2/standard').then(function () {
      state.toss = window.TossPayments(CFG.tossClientKey);
      state.widgets = state.toss.widgets({ customerKey: 'ANONYMOUS' });
      var amount = (state.free && state.free.price ? state.free.price.now : 9900);
      state.widgets.setAmount({ currency: 'KRW', value: amount });
      state.widgets.renderPaymentMethods({ selector: '#toss-widget' });
      state.widgets.renderAgreement({ selector: '#toss-agreement' });
    }).catch(function () {
      $('#pay-note').textContent = '결제 모듈을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
    });
  }

  $('#btn-pay').addEventListener('click', async function () {
    if (!agreeOk()) return;
    var btn = this;
    btn.disabled = true;
    btn.textContent = '주문 만드는 중...';
    try {
      var order = await createOrder();
      btn.textContent = '결제창 여는 중...';
      await state.widgets.requestPayment({
        orderId: order.orderId,
        orderName: order.orderName,
        successUrl: location.origin + location.pathname.replace(/index\.html$/, '') + 'success.html',
        failUrl: location.origin + location.pathname.replace(/index\.html$/, '') + 'fail.html',
        customerName: state.chart.input.name || '고객'
      });
    } catch (err) {
      btn.disabled = false;
      btn.textContent = '결제하기';
      $('#pay-note').textContent = '결제를 시작하지 못했습니다. ' + (err && err.message ? err.message : '') + ' 잠시 뒤 다시 시도해 주세요.';
    }
  });

  function createOrder() {
    return fetch(CFG.apiBase + '/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: state.chart.input.name || '',
        birth: {
          year: state.chart.input.year, month: state.chart.input.month, day: state.chart.input.day,
          hour: state.chart.input.hour, minute: state.chart.input.minute,
          lng: state.chart.input.lng, trueSolar: state.chart.input.trueSolar
        },
        ganji: state.chart.ganji
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('주문 생성 실패 (' + r.status + ')');
      return r.json();
    });
  }

  /* ── 예시 리포트 (연동 전 데모) ─────────── */
  $('#btn-sample').addEventListener('click', function () {
    fetch('sample-report.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (sample) {
      closeModal();
      renderPaid(sample, true);
    }).catch(function () {
      $('#pay-note').textContent = '예시 리포트를 불러오지 못했습니다.';
    });
  });

  /* ── 유료 리포트 렌더 ───────────────────── */
  function renderPaid(report, isSample) {
    var head = '';
    if (isSample) {
      head += '<div style="font-size:12px;font-weight:800;color:var(--saju-red);letter-spacing:.08em;margin-bottom:8px;">예시 화면 · 실제 구매자에게는 본인 사주로 생성됩니다</div>';
    }
    head += '<div style="font-size:12px;letter-spacing:.14em;color:var(--saju-red);font-weight:800;">전체 풀이 ' + report.chapters.length + '장</div>';
    head += '<div class="one">' + esc(report.summary.one) + ' ' + esc(report.summary.year) + '</div>';
    head += '<div class="summary-grid">' +
      '<div class="box"><b>강점</b>' + esc(report.summary.strong) + '</div>' +
      '<div class="box"><b>주의</b>' + esc(report.summary.caution) + '</div>' +
      '<div class="box"><b>1년 뒤</b>결제 기록으로 1년간 다시 볼 수 있습니다.</div>' +
      '</div>';
    $('#paid-head').innerHTML = head;
    $('#paid-body').innerHTML = report.chapters.map(function (ch) {
      return '<article class="sj-card paid-chapter">' +
        '<div class="num">' + pad2(ch.no) + '장</div>' +
        '<h3>' + esc(ch.title) + (ch.adult ? '<span class="adult-badge">19</span>' : '') + '</h3>' +
        (ch.adult ? '<p class="adult-note">성인 콘텐츠입니다. 만 19세 이상만 읽어 주세요.</p>' : '') +
        ch.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '</article>';
    }).join('');
    $('#result').hidden = true;
    $('#paid').hidden = false;
    $('#paid').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── 결제 후 복원 ───────────────────────── */
  function saveOrder(orderId, token) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ orderId: orderId, token: token, ts: Date.now() })); } catch (e) {}
  }
  function loadOrder() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }

  function fetchReport(orderId, token) {
    return fetch(CFG.apiBase + '/api/report?order=' + encodeURIComponent(orderId) + '&token=' + encodeURIComponent(token))
      .then(function (r) {
        if (!r.ok) throw new Error('report ' + r.status);
        return r.json();
      });
  }

  function restore() {
    var qs = new URLSearchParams(location.search);
    if (qs.get('sample') === '1') {
      fetch('sample-report.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (sample) {
        renderPaid(sample, true);
      }).catch(function () {});
      return;
    }
    var orderId = qs.get('order'), token = qs.get('token');
    if (!orderId || !token) {
      var saved = loadOrder();
      if (!saved) return;
      orderId = saved.orderId; token = saved.token;
    }
    if (!CFG.apiBase) return;
    fetchReport(orderId, token).then(function (data) {
      renderPaid(data, false);
      saveOrder(orderId, token);
      history.replaceState(null, '', location.pathname);
    }).catch(function () {
      var err = $('#f-error');
      err.textContent = '저장된 풀이를 불러오지 못했습니다. 결제한 링크로 다시 열어 주세요.';
      err.hidden = false;
    });
  }

  window.SajuUI = { renderPaid: renderPaid, saveOrder: saveOrder, state: state };
  restore();
})();
