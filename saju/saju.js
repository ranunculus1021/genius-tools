/*!
 * saju.js — 사주 페이지 UI
 * 만세력 계산(engine.js)은 그대로 두고, 화면 조립과 결제 흐름만 맡는다.
 * 유료 본문은 이 파일에 없다. 서버(worker)에서 결제 확인 뒤 JSON으로 내려온다.
 */
(function () {
  'use strict';
  var CFG = window.SAJU_CONFIG || {};
  var E = window.SajuEngine;
  var D = E.data;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var state = { chart: null, free: null, gender: 'none', pay: null, widgets: null, toss: null, step: 1 };
  var STORE_KEY = 'saju-order-v1';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ── 입력 스텝 ─────────────────────────────── */
  var form = $('#saju-form');
  var panels = $$('.wiz-panel');
  var totalSteps = panels.length;
  var btnPrev = $('#wiz-prev'), btnNext = $('#wiz-next'), btnSubmit = $('#f-submit');

  function showError(msg) {
    var err = $('#f-error');
    if (!msg) { err.hidden = true; err.textContent = ''; return; }
    err.textContent = msg; err.hidden = false;
  }

  function showStep(n, focus) {
    state.step = Math.min(Math.max(n, 1), totalSteps);
    panels.forEach(function (p) { p.classList.toggle('is-on', Number(p.getAttribute('data-panel')) === state.step); });
    $('#wiz-count').textContent = state.step + ' / ' + totalSteps;
    $$('#wiz-dots i').forEach(function (d, i) { d.classList.toggle('on', i === state.step - 1); });
    btnPrev.hidden = state.step === 1;
    btnNext.hidden = state.step === totalSteps;
    btnSubmit.hidden = state.step !== totalSteps;
    var titles = ['누구의 사주를 볼까', '언제 태어났을까', '마지막 확인'];
    var titleEl = $('#form-title');
    if (titleEl) titleEl.textContent = titles[state.step - 1] || titles[0];
    showError(null);
    if (state.step === totalSteps) buildSummary();
    if (focus) {
      var first = $('.wiz-panel.is-on input, .wiz-panel.is-on select', form);
      if (first) first.focus({ preventScroll: true });
    }
  }

  var lunarMode = $('#calendar-lunar'), lunarFields = $('#lunar-fields');
  var lunarYear = $('#lunar-year'), lunarMonth = $('#lunar-month'), lunarDay = $('#lunar-day');
  for (var month = 1; month <= 12; month++) lunarMonth.add(new Option(month + '월', month));
  for (var day = 1; day <= 30; day++) lunarDay.add(new Option(day + '일', day));

  function dateText(date) {
    return date.year + '년 ' + date.month + '월 ' + date.day + '일';
  }

  function lunarText(date) {
    return '음력 ' + dateText(date) + (date.isLeapMonth ? ' (윤달)' : ' (평달)');
  }

  function readBirth() {
    if (lunarMode.checked) {
      if (!/^\d{4}$/.test(lunarYear.value) || !lunarMonth.value || !lunarDay.value) {
        return { error: '음력 연도 네 자리와 월, 일을 모두 입력해 주세요.' };
      }
      var lunar = {
        calendar: 'lunar', year: Number(lunarYear.value), month: Number(lunarMonth.value),
        day: Number(lunarDay.value), isLeapMonth: $('#leap-yes').checked
      };
      try {
        return { input: lunar, solar: E.lunarToSolar(lunar.year, lunar.month, lunar.day, lunar.isLeapMonth) };
      } catch (e) {
        if (e.message === 'lunar_out_of_range') return { error: '음력 1921년 1월 1일부터 2050년 11월 18일까지 입력해 주세요.' };
        if (e.message === 'invalid_leap_month') return { error: lunar.year + '년 음력 ' + lunar.month + '월에는 윤달이 없습니다. 평달인지, 또는 다른 달인지 확인해 주세요.' };
        if (e.message === 'bad_lunar_date') return { error: '해당 음력 달에는 입력한 날짜가 없습니다. 생일의 일을 확인해 주세요.' };
        return { error: '음력 날짜를 환산하지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.' };
      }
    }
    var v = $('#f-birth').value;
    if (!v) return { error: '생년월일을 넣어 주세요.' };
    var p = v.split('-').map(Number);
    if (p[0] < 1925 || p[0] > 2095) return { error: '1925년부터 2095년 사이 양력 생년월일을 입력해 주세요.' };
    var solar = { year: p[0], month: p[1], day: p[2] };
    return { input: solar, solar: solar };
  }

  function updateBirthFields() {
    $('#solar-fields').hidden = lunarMode.checked;
    lunarFields.hidden = !lunarMode.checked;
    var birth = readBirth();
    $('#lunar-conversion').textContent = lunarMode.checked && !birth.error ? '환산한 양력 생일 · ' + dateText(birth.solar) : '';
    showError(null);
  }
  $$('#calendar-solar, #calendar-lunar').forEach(function (radio) { radio.addEventListener('change', updateBirthFields); });
  lunarFields.addEventListener('input', updateBirthFields);
  $('#f-birth').addEventListener('input', updateBirthFields);
  updateBirthFields();

  function validTime() {
    if ($('#f-notime').checked) return null;
    var raw = $('#f-time').value.replace(/\s/g, '').replace(/[^0-9:]/g, '');
    if (!raw) return '태어난 시간을 넣거나 "시간을 몰라요"를 체크해 주세요.';
    var m = raw.match(/^(\d{1,2}):?(\d{2})$/);
    if (!m) return '시간은 14:30처럼 넣어 주세요.';
    if (Number(m[1]) > 23 || Number(m[2]) > 59) return '시간을 다시 확인해 주세요. 0시부터 23시 59분 사이입니다.';
    return null;
  }

  function goNext() {
    var err = state.step === 1 ? readBirth().error : state.step === 2 ? validTime() : null;
    if (err) { showError(err); return; }
    if (state.step < totalSteps) showStep(state.step + 1, true);
  }

  btnNext.addEventListener('click', goNext);
  btnPrev.addEventListener('click', function () { showStep(state.step - 1, true); });
  form.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || ev.target.tagName === 'TEXTAREA' || ev.target.tagName === 'SELECT') return;
    if (state.step < totalSteps) { ev.preventDefault(); goNext(); }
  });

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
    timeInput.closest('.line-field').classList.toggle('is-off', noTime.checked);
  });

  timeInput.addEventListener('input', function () { if (state.step === totalSteps) buildSummary(); });

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function buildSummary() {
    var el = $('#wiz-summary');
    var birth = readBirth();
    if (birth.error) { el.hidden = true; return; }
    var parts = [(lunarMode.checked ? lunarText(birth.input) + ' → ' : '') + '양력 ' + dateText(birth.solar)];
    if (noTime.checked) parts.push('시간 모름');
    else {
      var m = timeInput.value.replace(/\s/g, '').match(/^(\d{1,2}):?(\d{2})$/);
      if (m) parts.push(pad2(Number(m[1])) + ':' + m[2]);
    }
    var sel = $('#f-place');
    parts.push(sel.options[sel.selectedIndex].text);
    if ($('#f-truesolar').checked && !noTime.checked) parts.push('진태양시 보정');
    var name = $('#f-name').value.trim();
    el.innerHTML = (name ? '<b>' + esc(name) + '</b> 님 · ' : '') + parts.join(' · ');
    el.hidden = false;
  }

  function readForm() {
    var birth = readBirth();
    if (birth.error) return fail(birth.error);
    if (!$('#f-agree').checked) return fail('계산 처리를 위한 동의에 체크해 주세요.');
    var hour = null, minute = 0;
    if (!noTime.checked) {
      var raw = timeInput.value.replace(/\s/g, '').replace(/[^0-9:]/g, '');
      var m = raw.match(/^(\d{1,2}):?(\d{2})$/);
      if (!m) return fail('태어난 시간을 넣거나 "시간을 몰라요"를 체크해 주세요.');
      hour = Number(m[1]); minute = Number(m[2]);
      if (hour > 23 || minute > 59) return fail('시간을 다시 확인해 주세요. 0시부터 23시 59분 사이입니다.');
    }
    return Object.assign({}, birth.input, {
      name: $('#f-name').value.trim(),
      hour: hour, minute: minute,
      gender: state.gender,
      lng: parseFloat($('#f-place').value),
      trueSolar: $('#f-truesolar').checked && hour !== null
    });
    function fail(msg) { showError(msg); return null; }
  }

  /* ── 사주 펴는 중 ───────────────────────────── */
  function castThen(done) {
    var box = $('#casting'), st = $('#casting-status'), bar = $('#casting-bar');
    if (reduced) { setTimeout(done, 300); return; }
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    var lines = ['만세력을 펴는 중', '절기 시각을 맞추는 중', '여덟 글자를 세우는 중', '오행의 무게를 재는 중'];
    var i = 0;
    st.textContent = lines[0]; bar.style.width = '14%';
    var tick = setInterval(function () {
      i++;
      if (i < lines.length) { st.textContent = lines[i]; bar.style.width = (14 + i * 22) + '%'; }
    }, 480);
    setTimeout(function () {
      clearInterval(tick);
      bar.style.width = '100%';
      setTimeout(function () {
        box.hidden = true;
        document.body.style.overflow = '';
        done();
      }, 240);
    }, 2080);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (state.step !== totalSteps) { goNext(); return; }
    var input = readForm();
    if (!input) return;
    var chart;
    try {
      chart = E.compute(input);
      state.chart = chart;
      state.free = E.buildFree(chart);
    } catch (e) {
      showError(e && e.message === 'out_of_range' ? '1925년부터 2095년 사이 생년월일만 계산할 수 있습니다.'
        : e && e.message === 'bad_date' ? '생년월일을 다시 확인해 주세요.'
        : '계산 중 문제가 생겼습니다. 입력값을 확인해 주세요.');
      return;
    }
    castThen(function () {
      renderFree(state.chart, state.free);
      $('#paid').hidden = true;
      $('#result').hidden = false;
      $('#result').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      window.setTimeout(syncBar, 400);
    });
  });

  /* ── 무료 리포트 ───────────────────────────── */
  var EL_CLASS = ['el-mok', 'el-hwa', 'el-to', 'el-geum', 'el-su'];
  var EL_VAR = ['var(--mok)', 'var(--hwa)', 'var(--to)', 'var(--geum)', 'var(--su)'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function renderFree(chart, free) {
    var dm = chart.dayMaster;
    var name = chart.input.name;
    $('#res-title').textContent = (name ? name + ' 님의 ' : '') + '사주 원국';
    $('#res-sub').textContent = chart.ganji + ' · ' + (chart.hasTime ? '4주 8자' : '3주 6자 (시간 모름)') +
      ' · 양 ' + chart.yang + ' 음 ' + chart.yin + ' · ' + chart.animal + '띠';

    var byKey = {};
    chart.pillars.forEach(function (p) { byKey[p.key] = p; });
    var html = '';
    ['hour', 'day', 'month', 'year'].forEach(function (key) {
      var p = byKey[key];
      if (!p) {
        html += '<div class="pillar-col"><div class="cap">시주 <b>모름</b></div>' +
          '<div class="pillar-box" style="min-height:150px;display:grid;place-items:center;color:var(--paper-muted);font-size:11.5px;">시간 미입력</div></div>';
        return;
      }
      var gEl = EL_CLASS[D.GAN_ELEM[p.gan]], zEl = EL_CLASS[D.ZHI_ELEM[p.zhi]];
      var god = chart.tenGods[key];
      html += '<div class="pillar-col' + (key === 'day' ? ' me' : '') + '">' +
        '<div class="cap">' + p.label + (key === 'day' ? ' <b>나</b>' : '') + '</div>' +
        '<div class="pillar-box ' + gEl + '">' +
          '<div class="pillar-char">' + D.GAN[p.gan] + '<span class="ko">' + D.GAN_KO[p.gan] + '</span></div>' +
          '<div class="pillar-char zhi ' + zEl + '">' + D.ZHI[p.zhi] + '<span class="ko">' + D.ZHI_KO[p.zhi] + '</span></div>' +
          '<div class="pillar-god">' + god + '</div>' +
        '</div></div>';
    });
    $('#pillars').innerHTML = html;

    var meta = [];
    meta.push((chart.inputLunar ? lunarText(chart.inputLunar) + ' → ' : '') + '<b>양력 ' + dateText(chart.input) + '</b>' +
      (chart.hasTime ? ' ' + pad2(chart.input.hour) + ':' + pad2(chart.input.minute) : ' 시간 모름'));
    if (chart.adjusted) {
      var a = chart.adjustedTime;
      var adjustedDay = a.y !== chart.input.year || a.m !== chart.input.month || a.d !== chart.input.day
        ? a.y + '년 ' + a.m + '월 ' + a.d + '일 ' : '';
      meta.push('<span class="adj">진태양시 ' + (chart.adjusted > 0 ? '+' : '') + chart.adjusted + '분 → ' +
        adjustedDay + pad2(a.hour) + ':' + pad2(a.minute) + '</span>');
    }
    meta.push(chart.jie.name + ' 이후 절기 기준');
    $('#chart-meta').innerHTML = meta.join(' · ');

    // 아씨 한마디
    var strongName = D.ELEM[chart.strongElem];
    var missing = chart.missingElems.map(function (i) { return D.ELEM[i]; });
    var weak = chart.weakElems.filter(function (i) { return i !== chart.strongElem; }).map(function (i) { return D.ELEM[i]; });
    var unit = chart.hasTime ? '여덟 글자' : '여섯 글자';
    var say = strongName + ' 기운이 제일 세. ';
    if (missing.length) say += unit + ' 안에 ' + missing.join('·') + '은 한 자도 없어. 그 자리는 평생 사람이나 환경으로 채우게 돼.';
    else if (weak.length) say += '비어 있는 기운은 없어. 대신 ' + weak[0] + '이 제일 약해.';
    else say += '다섯 기운이 고르게 들어 있어.';
    if (!chart.hasTime) say += ' 시간을 몰라서 시주는 비워 뒀어.';
    $('#say-pillars-text').textContent = say;

    // 오행
    var total = chart.counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    $('#ohaeng').innerHTML = chart.counts.map(function (c, i) {
      var pct = Math.round(c / total * 100);
      return '<div class="ohaeng-row">' +
        '<span class="nm" style="color:' + EL_VAR[i] + '">' + D.ELEM[i] + ' <small>' + D.ELEM_HANJA[i] + '</small></span>' +
        '<span class="ohaeng-track"><span class="ohaeng-fill" data-w="' + Math.max(pct, c ? 6 : 0) + '" style="background:' + EL_VAR[i] + '"></span></span>' +
        '<span class="pct">' + c + '자 · ' + pct + '%</span></div>';
    }).join('');
    window.setTimeout(function () {
      $$('#ohaeng .ohaeng-fill').forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
    }, 120);
    $('#ohaeng-note').innerHTML = strongName + ' 기운이 가장 강하고, ' +
      (missing.length ? missing.join('·') + '은 원국에 아예 없습니다.' : '비어 있는 기운은 없습니다. 대신 가장 약한 기운이 ' + D.ELEM[chart.weakElems[0]] + '입니다.');

    // 일간
    $('#master-glyph').textContent = D.GAN[dm.gan];
    $('#master-name').textContent = dm.ko + ', ' + free.hero.masterName;
    var master = E.text.DAY_MASTER[dm.gan];
    $('#master-body').innerHTML = master.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');

    var face = free.sections.filter(function (s) { return s.id === 'gyeot'; })[0];
    var inner = free.sections.filter(function (s) { return s.id === 'sok'; })[0];
    var sinsal = free.sections.filter(function (s) { return s.id === 'sinsal'; })[0];
    $('#face-body').innerHTML = '<p>' + esc(face.body) + '</p>';
    $('#inner-body').innerHTML = inner ? '<p>' + esc(inner.body) + '</p>' : '';

    var chips = [];
    chart.sinsal.forEach(function (s) { if (chips.indexOf(s.name) < 0) chips.push(s.name); });
    $('#sinsal-chips').innerHTML = chips.map(function (c) {
      var hot = c === '도화' ? ' hot' : '';
      return '<span class="sj-tag' + hot + '">' + c + '</span>';
    }).join('') + '<span class="sj-tag">' + chart.stages.day + '</span>' +
      (sinsal ? '' : '');

    renderChapters(free.teasers, free.price);
    state.pay = null;
    $('#paid').hidden = true;
    syncBar();
  }

  /* ── 잠금 카드 ─────────────────────────────── */
  function renderChapters(teasers, price) {
    $('#chapter-list').innerHTML = teasers.map(function (t) {
      var widths = [96, 88, 74];
      return '<li class="chapter">' +
        '<span class="num">' + pad2(t.no) + (t.adult ? '<span class="adult-badge">19</span>' : '') + '</span>' +
        '<div class="chapter-body">' +
          '<h3>' + esc(t.title) + '</h3>' +
          '<p class="teaser">' + esc(t.teaser) + '</p>' +
          '<div class="blur-lines" aria-hidden="true">' +
            widths.map(function (w) { return '<div class="blur-line" style="--w:' + w + '%"></div>'; }).join('') +
          '</div>' +
        '</div>' +
        '<span class="lock" aria-hidden="true">封</span>' +
        '<span class="fade" aria-hidden="true"></span>' +
      '</li>';
    }).join('');
    if (price) {
      $('.cta .price .now').textContent = price.now.toLocaleString('ko-KR') + '원';
      $('.cta .price .was').textContent = price.list.toLocaleString('ko-KR') + '원';
      $('#order-amount').textContent = price.now.toLocaleString('ko-KR') + '원';
      $('.bb-price b').textContent = price.now.toLocaleString('ko-KR') + '원';
      $('.bb-price s').textContent = price.list.toLocaleString('ko-KR') + '원';
    }
  }

  /* ── 하단 바 ───────────────────────────────── */
  var buybar = $('#buybar'), barOn = false;
  function setBar(on) {
    if (on === barOn) return;
    barOn = on;
    if (on) {
      buybar.hidden = false;
      requestAnimationFrame(function () { buybar.classList.add('is-on'); });
    } else {
      buybar.classList.remove('is-on');
      window.setTimeout(function () { if (!barOn) buybar.hidden = true; }, 340);
    }
  }
  var ctaInView = false;
  function syncBar() {
    var resultOn = !$('#result').hidden && $('#paid').hidden;
    var r = $('#result').getBoundingClientRect();
    var sealed = $('#sealed').getBoundingClientRect();
    var past = r.top < -220 && sealed.bottom > 40;
    setBar(resultOn && past && !ctaInView);
  }
  window.addEventListener('scroll', syncBar, { passive: true });
  window.addEventListener('resize', syncBar);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      ctaInView = es[0].isIntersecting;
      syncBar();
    }, { threshold: .2 }).observe($('#cta'));
  }

  /* ── 등장 애니메이션 ───────────────────────── */
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    $$('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ── 결제 시트 ─────────────────────────────── */
  var modal = $('#pay-modal');
  var payButton = $('#btn-pay');
  var paymentConfigured = Boolean((CFG.apiBase || '').trim() && (CFG.tossClientKey || '').trim());

  function updatePayButton() {
    payButton.disabled = !paymentConfigured || !agreeOk();
  }

  function openModal() {
    if (!state.chart) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#order-name').textContent = state.chart.input.name ? state.chart.input.name + ' 님의 사주' : '내 사주';
    $('#pay-demo').hidden = paymentConfigured;
    updatePayButton();
    if (!paymentConfigured) {
      $('#pay-note').textContent = '결제 연동 준비 중입니다. 지금은 예시 리포트를 볼 수 있습니다.';
    }
    setTimeout(function () { $('#agree-refund').focus(); }, 60);
    if (paymentConfigured) initToss();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  $$('[data-close]').forEach(function (el) { el.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  $('#btn-buy').addEventListener('click', openModal);
  $('#btn-buy-bar').addEventListener('click', openModal);

  function agreeOk() {
    return $('#agree-refund').checked && $('#agree-adult').checked && $('#agree-privacy').checked;
  }
  ['#agree-refund', '#agree-adult', '#agree-privacy'].forEach(function (sel) {
    $(sel).addEventListener('change', updatePayButton);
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

  payButton.addEventListener('click', async function () {
    if (!paymentConfigured || !agreeOk()) return;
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

  /* ── 예시 리포트 (연동 전 데모) ─────────────── */
  $('#btn-sample').addEventListener('click', function () {
    fetch('sample-report.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (sample) {
      closeModal();
      renderPaid(sample, true);
    }).catch(function () {
      $('#pay-note').textContent = '예시 리포트를 불러오지 못했습니다.';
    });
  });

  /* ── 유료 리포트 렌더 ───────────────────────── */
  function renderPaid(report, isSample) {
    var name = (state.chart && state.chart.input.name) || report.name ||
      (report.chart && (report.chart.name || (report.chart.input && report.chart.input.name))) || '';
    var head = '';
    if (isSample) head += '<span class="sample-tag">예시 화면 · 실제 구매자에게는 본인 사주로 생성됩니다</span>';
    head += '<p class="kicker">완본 · 아홉 장</p>';
    head += '<h2>' + (name ? esc(name) + ' 님의 사주' : '네 사주') + '</h2>';
    head += '<p class="one">' + esc(report.summary.one) + '</p>';
    var meta = [];
    if (report.chart && report.chart.ganji) meta.push(report.chart.ganji);
    if (report.chart && report.chart.solar) meta.push(report.chart.solar.y + '년 ' + report.chart.solar.m + '월 ' + report.chart.solar.d + '일');
    if (meta.length) head += '<p class="cover-meta">' + esc(meta.join(' · ')) + '</p>';
    head += '<div class="rule" aria-hidden="true"></div>';
    head += '<div class="summary-grid">' +
      '<div class="box"><b>강점</b>' + esc(report.summary.strong) + '</div>' +
      '<div class="box"><b>주의</b>' + esc(report.summary.caution) + '</div>' +
      '<div class="box"><b>한 해</b>' + esc(report.summary.year) + '</div>' +
      '</div>';
    head += '<p class="cover-again"><a href="./">내 사주 새로 보기</a></p>';
    $('#paid-head').innerHTML = head;

    var body = report.chapters.map(function (ch) {
      return '<article class="paid-chapter">' +
        '<div class="num">' + pad2(ch.no) + '장</div>' +
        '<h3>' + esc(ch.title) + (ch.adult ? '<span class="adult-badge">19</span>' : '') + '</h3>' +
        (ch.adult ? '<p class="adult-note">성인 콘텐츠입니다. 만 19세 이상만 읽어 주세요.</p>' : '') +
        ch.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '</article>';
    }).join('');
    body += '<div class="paid-outro"><span class="say-name">청하 아씨</span>' +
      '<p>“여기까지 읽었으면, 마음에 걸리는 한 줄이 하나쯤 있을 거야. 그거 하나만 기억해. 나머지는 살아보면 알게 돼.”</p>' +
      '<div class="paid-sign"><img src="assets/master-hero.webp" width="1024" height="1536" alt="" loading="lazy">' +
      '<span><b>묵현 도령</b>이 봉인을 풀었습니다 · 월하당</span></div></div>';
    $('#paid-body').innerHTML = body;
    $('#result').hidden = true;
    $('#paid').hidden = false;
    $('.hero').hidden = true;
    $('.talk').hidden = true;
    $('#form-sheet').hidden = true;
    document.body.classList.add('is-paid-view');
    setBar(false);
    window.setTimeout(function () {
      $('#paid').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }, 60);
  }

  /* ── 결제 후 복원 ───────────────────────────── */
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
      showError('저장된 풀이를 불러오지 못했습니다. 결제한 링크로 다시 열어 주세요.');
    });
  }

  window.SajuUI = { renderPaid: renderPaid, saveOrder: saveOrder, state: state };
  showStep(1);
  restore();
})();
