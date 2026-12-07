// ==UserScript==
// @name         FSTM — Full-Screen Theater MODE
// @namespace    http://tampermonkey.net/
// @version      2.1
// @license      MIT
// @downloadURL  https://raw.githubusercontent.com/borovlioff/FSTM/main/fstm.user.js
// @updateURL    https://raw.githubusercontent.com/borovlioff/FSTM/main/fstm.user.js
// @description  Кнопка "Режим просмотра" на видео: растягивает видео на всё окно, остальное тёмное
// @match        *://*/*
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const MAX = 2147483647;
  const MIN_W = 200, MIN_H = 120;
  let current = null;
  let saved = [];
  let hideTimer = null;

  GM_addStyle(`
    #tm-vt-btn{
      position:fixed; z-index:${MAX}; display:none;
      background:rgba(0,0,0,.75); color:#fff; border:1px solid rgba(255,255,255,.4);
      border-radius:6px; padding:6px 12px; font:13px/1.2 sans-serif;
      cursor:pointer; margin:0;
    }
    #tm-vt-btn:hover{background:rgba(0,0,0,.95)}
    #tm-vt-backdrop{
      position:fixed; inset:0; background:#000; z-index:${MAX - 1};
    }
  `);

  const btn = document.createElement('button');
  btn.id = 'tm-vt-btn';
  document.documentElement.appendChild(btn);

  function isMedia(el) {
    if (!el || !el.tagName) return false;
    const t = el.tagName;
    if (t !== 'VIDEO' && t !== 'IFRAME') return false;
    const r = el.getBoundingClientRect();
    return r.width >= MIN_W && r.height >= MIN_H;
  }

  function findMedia(target) {
    let el = target;
    while (el && el !== document.documentElement) {
      if (isMedia(el)) return el;
      el = el.parentElement;
    }
    const p = target.closest && target.closest('*');
    if (p) {
      const v = p.querySelector('video,iframe');
      if (v && isMedia(v)) {
        const r = v.getBoundingClientRect();
        return r;
      }
    }
    return null;
  }

  function placeButton(media) {
    const r = media.getBoundingClientRect();
    btn.textContent = current ? '✕ Выйти (Esc)' : '⛶ Режим просмотра';
    btn.style.display = 'block';
    btn.style.top = Math.max(r.top, 0) + 8 + 'px';
    btn.style.left = 'auto';
    btn.style.right = Math.max(window.innerWidth - r.right, 0) + 8 + 'px';
    btn.dataset.target = '1';
    btn._media = media;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!current) btn.style.display = 'none';
    }, 1500);
  }

  document.addEventListener('mousemove', e => {
    if (current) return;
    const stack = document.elementsFromPoint(e.clientX, e.clientY);
    let media = null;
    for (const el of stack) {
      if (el === btn) { clearTimeout(hideTimer); return; }
      if (isMedia(el)) { media = el; break; }
    }
    if (!media) {
      for (const el of stack) {
        const v = el.querySelector && el.querySelector('video');
        if (v && isMedia(v)) {
          const r = v.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right &&
              e.clientY >= r.top && e.clientY <= r.bottom) { media = v; break; }
        }
      }
    }
    if (media) {
      placeButton(media);
      scheduleHide();
    } else {
      scheduleHide();
    }
  }, true);

  function remember(el) {
    saved.push([el, el.getAttribute('style')]);
  }
function enter(media) {
    if (current) return;
    current = media;
    saved = [];

    let p = media.parentElement;
    while (p && p !== document.documentElement) {
      remember(p);
      const cs = getComputedStyle(p);
      p.style.setProperty('transform', 'none', 'important');
      p.style.setProperty('filter', 'none', 'important');
      p.style.setProperty('perspective', 'none', 'important');
      p.style.setProperty('contain', 'none', 'important');
      p.style.setProperty('clip-path', 'none', 'important');
      p.style.setProperty('backdrop-filter', 'none', 'important');
      p.style.setProperty('mix-blend-mode', 'normal', 'important');
      p.style.setProperty('will-change', 'auto', 'important');
      p.style.setProperty('opacity', '1', 'important');
      p.style.setProperty('overflow', 'visible', 'important');
      p.style.setProperty('visibility', 'visible', 'important');
      if (cs.position === 'static') p.style.setProperty('position', 'relative', 'important');
      p.style.setProperty('z-index', String(MAX - 1), 'important');
      p = p.parentElement;
    }

    remember(media);
    media.dataset.tmControls = media.controls ? '1' : '0';
    if (media.tagName === 'VIDEO') media.controls = true;
    const s = media.style;
    s.setProperty('position', 'fixed', 'important');
    s.setProperty('top', '0', 'important');
    s.setProperty('left', '0', 'important');
    s.setProperty('right', 'auto', 'important');
    s.setProperty('bottom', 'auto', 'important');
    s.setProperty('width', '100vw', 'important');
    s.setProperty('height', '100vh', 'important');
    s.setProperty('max-width', 'none', 'important');
    s.setProperty('max-height', 'none', 'important');
    s.setProperty('min-width', '0', 'important');
    s.setProperty('min-height', '0', 'important');
    s.setProperty('margin', '0', 'important');
    s.setProperty('padding', '0', 'important');
    s.setProperty('border', '0', 'important');
    s.setProperty('transform', 'none', 'important');
    s.setProperty('object-fit', 'contain', 'important');
    s.setProperty('background', '#000', 'important');
    s.setProperty('opacity', '1', 'important');
    s.setProperty('visibility', 'visible', 'important');
    s.setProperty('z-index', String(MAX - 1), 'important');

    document.documentElement.style.setProperty('overflow', 'hidden', 'important');
    window.dispatchEvent(new Event('resize'));
    btn.textContent = '✕ Выйти (Esc)';
    btn.style.display = 'block';
    btn.style.top = '8px';
    btn.style.right = '8px';
  }

    function exit() {
    if (!current) return;
    const media = current;
    for (const [el, st] of saved) {
      if (st === null) el.removeAttribute('style');
      else el.setAttribute('style', st);
    }
    if (media.tagName === 'VIDEO') media.controls = media.dataset.tmControls === '1';
    saved = [];
    current = null;
    document.documentElement.style.removeProperty('overflow');
    btn.style.display = 'none';
    window.dispatchEvent(new Event('resize'));
  }
  btn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    if (current) exit();
    else if (btn._media) enter(btn._media);
  }, true);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current) exit();
  }, true);
})();