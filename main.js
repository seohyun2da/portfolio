// Mixed Korean + English display text → scaled Anton (see .is-mix in ko.css)
(() => {
  const ko = /[\u3130-\u318F\uAC00-\uD7A3]/;
  document.querySelectorAll('body *').forEach((el) => {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && ko.test(n.textContent));
    if (own && /^"?Anton/.test(getComputedStyle(el).fontFamily)) el.classList.add('is-mix');
  });
})();

// Menu overlay
const btn = document.querySelector('.menu-btn');
const menu = document.querySelector('.menu');
const closeBtn = document.querySelector('.menu__close');

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menu.setAttribute('aria-hidden', String(!open));
  btn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
btn.addEventListener('click', () => setMenu(true));
closeBtn.addEventListener('click', () => setMenu(false));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// Scroll reveal
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      // Toggle every time: show when entering the viewport, reset when it fully leaves
      if (entry.intersectionRatio >= 0.12) entry.target.classList.add('is-in');
      else if (!entry.isIntersecting) entry.target.classList.remove('is-in');
    });
  }, { threshold: [0, 0.12] });
  items.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 80}ms`; io.observe(el); });
} else {
  items.forEach(el => el.classList.add('is-in'));
}

// BEAUTY& feed: load a video into a tile only if the file exists (drop files in img/feed/01.mp4 … 09.mp4)
const feedTiles = document.querySelectorAll('.feed__tile[data-src], .p-phone__screen[data-src]');
const vio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  const v = e.target; e.isIntersecting ? v.play().catch(() => {}) : v.pause();
}), { threshold: 0.1 }) : null;
feedTiles.forEach(tile => {
  fetch(tile.dataset.src, { method: 'HEAD' }).then(r => {
    if (!r.ok) return;
    const v = document.createElement('video');
    Object.assign(v, { src: tile.dataset.src, muted: true, loop: true, playsInline: true, autoplay: true, preload: 'metadata' });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    tile.appendChild(v); vio ? vio.observe(v) : v.play().catch(() => {});
  }).catch(() => {});
});

// Whole BEAUTY& card opens the Instagram account
document.querySelectorAll('[data-href]').forEach(el => {
  const go = () => window.open(el.dataset.href, '_blank', 'noopener');
  el.addEventListener('click', e => { if (!e.target.closest('a')) go(); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
});

// Custom "view" cursor over clickable projects
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cur = document.createElement('div');
  cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="butt" stroke-linejoin="miter"><path d="M3 3 L37 37"/><path d="M3 24 V3 H24"/></svg>';
  document.body.appendChild(cur);
  window.addEventListener('pointermove', e => {
    cur.style.setProperty('--x', e.clientX + 'px'); cur.style.setProperty('--y', e.clientY + 'px');
    const t = e.target.closest && e.target.closest('[data-cursor]');
    cur.classList.toggle('is-on', !!t);
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
}
