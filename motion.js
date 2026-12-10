/* 스크롤 인터랙션 (프로젝트 상세 페이지 공용)
   페이지마다 <script>window.MOTION={...}</script>로 대상만 지정합니다.
   - reveal : 화면에 들어오면 아래에서 위로 떠오름 (같이 들어온 것끼리 순서대로)
   - clip   : 큰 제목이 아래에서 밀려 올라오며 드러남
   - zoom   : 이미지가 살짝 확대된 상태에서 제자리로
   - bars   : 막대가 0에서 원래 길이까지 자람
   - count  : 숫자가 0부터 올라감
   - float  : 스크롤에 따라 천천히 위아래로 움직임 [선택자, 세기]
   - drift  : 줄마다 좌우로 번갈아 흘러감
   '동작 줄이기' 설정을 켠 사용자에게는 아무 효과도 주지 않습니다. */
(function () {
  var C = window.MOTION || {};
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var css = document.createElement('style');
  css.textContent =
    '.mv-rv{opacity:0;translate:0 44px;transition:opacity .9s ease,translate 1.1s cubic-bezier(.16,.8,.24,1)}' +
    '.mv-rv.mv-in{opacity:1;translate:0 0}' +
    '.mv-cl{clip-path:inset(0 0 100% 0);translate:0 .35em;transition:clip-path 1.1s cubic-bezier(.7,0,.2,1),translate 1.1s cubic-bezier(.7,0,.2,1)}' +
    '.mv-cl.mv-in{clip-path:inset(-10% -5% -20% -5%);translate:0 0}' +
    '.mv-zm{scale:1.07;transition:scale 1.6s cubic-bezier(.16,.8,.24,1),opacity .9s ease,translate 1.1s cubic-bezier(.16,.8,.24,1)}' +
    '.mv-zm.mv-in{scale:1}' +
    '.mv-bar{transition:width 1.3s cubic-bezier(.16,.8,.24,1)}' +
    '#mv-progress{position:fixed;left:0;top:0;height:2px;width:100%;background:#111;transform-origin:0 50%;transform:scaleX(0);z-index:999;pointer-events:none}';
  document.head.appendChild(css);

  function all(sel) { return sel ? [].slice.call(document.querySelectorAll(sel)) : []; }
  function skip(el) { return C.skipWide && el.offsetWidth >= C.skipWide; }

  /* 1) 떠오르기 · 제목 드러내기 · 이미지 확대 */
  var targets = [];
  all(C.reveal).forEach(function (el) {
    if (skip(el) || (el.parentElement && el.parentElement.closest('.mv-rv'))) return;
    el.classList.add('mv-rv'); targets.push(el);
  });
  all(C.clip).forEach(function (el) { el.classList.remove('mv-rv'); el.classList.add('mv-cl'); if (targets.indexOf(el) < 0) targets.push(el); });
  all(C.zoom).forEach(function (el) { if (!skip(el)) { el.classList.add('mv-zm'); if (targets.indexOf(el) < 0) targets.push(el); } });

  /* 2) 막대: 원래 길이를 기억해 두고 0에서 시작 */
  var bars = all(C.bars);
  bars.forEach(function (b) { b.dataset.mvW = b.style.width; b.style.width = '0'; b.classList.add('mv-bar'); });

  /* 3) 숫자: 앞뒤 글자는 그대로 두고 숫자만 올라감 */
  var nums = all(C.count).map(function (el) {
    var m = el.textContent.trim().match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    var dec = (m[2].split('.')[1] || '').length, comma = m[2].indexOf(',') > -1;
    return { el: el, pre: m[1], val: parseFloat(m[2].replace(/,/g, '')), dec: dec, comma: comma, post: m[3], done: false };
  }).filter(Boolean);
  function fmt(n, o) { var s = n.toFixed(o.dec); if (o.comma) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); } return o.pre + s + o.post; }
  nums.forEach(function (o) { o.el.textContent = fmt(0, o); });
  function runCount(o) {
    if (o.done) return; o.done = true; var t0 = 0;
    (function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
      o.el.textContent = fmt(o.val * e, o); if (p < 1) requestAnimationFrame(step); })(performance.now());
  }

  var io = new IntersectionObserver(function (es) {
    var hits = es.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
    hits.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
    hits.forEach(function (w, i) {
      io.unobserve(w);
      (watchers.get(w) || []).forEach(function (el) { fire(el, i); });
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  function fire(el, i) {
      var d = Math.min(i, 6) * 90;
      if (el.classList.contains('mv-rv') || el.classList.contains('mv-cl') || el.classList.contains('mv-zm')) {
        el.style.transitionDelay = d + 'ms';
        el.classList.add('mv-in');
        setTimeout(function () { el.style.transitionDelay = ''; }, d + 1700);
      }
      if (el.dataset.mvW !== undefined) setTimeout(function () { el.style.width = el.dataset.mvW; }, d + 150);
      nums.forEach(function (o) { if (o.el === el) setTimeout(function () { runCount(o); }, d + 150); });
  }
  /* 가려진(clip) 제목은 화면에 안 보이는 것으로 계산되므로 부모를 대신 지켜봄 */
  var watchers = new Map();
  targets.concat(bars).concat(nums.map(function (o) { return o.el; })).forEach(function (el) {
    var w = el.classList.contains('mv-cl') ? el.parentElement : el;
    if (!watchers.has(w)) { watchers.set(w, []); io.observe(w); }
    watchers.get(w).push(el);
  });

  /* 4) 스크롤 연동: 떠다니기 · 좌우 흐름 · 진행 막대 */
  var floats = [];
  (C.float || []).forEach(function (f) { all(f[0]).forEach(function (el) { if (!skip(el)) floats.push([el, f[1]]); }); });
  var drifts = all(C.drift);
  var bar = document.createElement('div'); bar.id = 'mv-progress'; document.body.appendChild(bar);
  var ticking = false;
  function frame() {
    ticking = false;
    var vh = innerHeight, mid = vh / 2;
    floats.forEach(function (f) { var r = f[0].getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      f[0].style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - mid) * f[1]).toFixed(1) + 'px,0)'; });
    drifts.forEach(function (el, i) { var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      el.style.transform = 'translate3d(' + ((r.top - mid) * (i % 2 ? .09 : -.09)).toFixed(1) + 'px,0,0)'; });
    var h = document.documentElement.scrollHeight - vh;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();
})();
