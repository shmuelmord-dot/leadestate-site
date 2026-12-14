// Scroll motion for /info (desktop upgrade, 2026-12-13; spec: SCROLL-SPEC.md of that package).
// Desktop (1024px and up): headings and cards that rise in, the progress bar, the chapters rail, the hero, five pinned
// scenes (01, 04, 09, 11 and the burst pipe) and the who-we-are photo. Phones: no scene (04 is a tap there since 2026-12-14). Both: the
// running numbers. No libraries: info.js calls motionFrame() from its one passive scroll listener (inside rAF), and the
// rest runs on IntersectionObserver. Only transform, opacity, clip-path and small bars move; nothing changes layout
// while scrolling (positions are measured on resize, not per frame).
// The motion state lives in data-mo* attributes and --mo* custom properties on elements marked data-mo, which island.js
// carries across renders. The <head> sets html[data-mo] (motion allowed), [data-mo-pin] (desktop scenes pinned) or
// [data-mo-m] (the phone scene) before the first paint, and the CSS shows every element in its final state without them
// (reduced motion, no JS, or a window lower than 640px for the pins).

const hasDom = typeof document !== 'undefined';
const doc = hasDom ? document.documentElement : null;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const mm = (q) => (hasDom && window.matchMedia ? window.matchMedia(q) : { matches: false });
const RM = mm('(prefers-reduced-motion: reduce)');
const WIDE = mm('(min-width: 1024px)');
const TALL = mm('(min-height: 640px)');
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

/** Mark an element as motion-managed (island.js keeps its data-mo* / --mo* across renders). */
function mark(el) { if (el && !el.hasAttribute('data-mo')) el.setAttribute('data-mo', ''); return el; }
/** Set or clear a data-mo-* flag. */
function flag(el, name, on) {
  if (!el) return;
  mark(el);
  if (on) { if (!el.hasAttribute(name)) el.setAttribute(name, ''); } else if (el.hasAttribute(name)) el.removeAttribute(name);
}
/** Set a --mo-* custom property (skips writes that change nothing). */
function prop(el, name, val) {
  if (!el) return;
  mark(el);
  const c = el.__mo || (el.__mo = {});
  if (c[name] === val && el.style.getPropertyValue(name) === val) return;
  c[name] = val;
  el.style.setProperty(name, val);
}
function attr(el, name, on) { if (on) { if (!el.hasAttribute(name)) el.setAttribute(name, ''); } else if (el.hasAttribute(name)) el.removeAttribute(name); }

let isl = null;
let ready = false;
let moOn = false, pinOn = false, mOn = false, wide = false;
let vh = 0, docH = 1;
let E = {}; // the elements of the current layout
let M = {}; // their measured positions (page coordinates), refreshed on resize / page height change
let reIO = null, cuIO = null, cuZeroIO = null, onceIO = null;
let aptCount = 0, ansDone = false;

function setModes() {
  moOn = !RM.matches;
  wide = WIDE.matches;
  pinOn = moOn && wide && TALL.matches;
  mOn = false; // the phone's 04 scene was retired on 2026-12-14 (Shmuel: too much scrolling); 04 is a tap/switch there
  attr(doc, 'data-mo', moOn);
  attr(doc, 'data-mo-pin', pinOn);
  attr(doc, 'data-mo-m', mOn);
}

// ---------- the elements ----------
const REVEAL = ['.dk-trust li', '.a2-wrap>div', '.dx-b', '.b1-grid>div', '.dk-term', '.dk-faq-i', '.dk-meet-c', '.dk-next-o', '.dk-office>*',
  '.dk-scen', '.dk-dd-q', '.dk-fit-b', '.dk-built-stats>div', '.c2-li', '.d1-grid>div', '.dk-pay>div', '.dk-loom', '.dk-next', '.dk-who-grid>div',
  '.dk-excl', '.dk-viz', '.dk-rent', '.dk-form', '.dk-after', '.dk-terms-h', '.dk-team', '.dk-crash-main', '.b1-chips', '.dk-fit-ok', '.dk-dd-panel', '.dk-tl'];

function collect() {
  const pin = (n) => $('.dkv .pin-' + n);
  E = {
    root: $('.dkv') || $('#compare'),
    bar: $('.dkv .dk-prog span'),
    hero: $('.dkv.dk-hero'), heroCopy: $('.dkv .dk-hero-copy'), heroMedia: $('.dkv .dk-hero-media'),
    p01: pin('01'), p04: pin('04'), p09: pin('09'), p11: pin('11'), pp: pin('pipe'),
    who: $('.dkv .dk-who-hero'), end: $('.dkv.dk-end'),
    rail: $('.dkv.rail'),
    mpin: $('#compare .m-pin'),
  };
  if (E.p01) { E.blue = $('.dk-blue', E.p01); E.words = $$('.lw', E.p01); E.ans = $('.dk-ans', E.p01); E.ansNums = $$('[data-cu]', E.p01); }
  if (E.p04) {
    E.cmp = $('.dk-cmp', E.p04);
    const phs = $$('.c2-ph', E.p04);
    E.aptPh = phs[0]; E.lePh = phs[1];
    E.aptN = E.aptPh ? $$('.ip-wrap', E.aptPh) : []; E.leN = E.lePh ? $$('.ip-wrap', E.lePh) : [];
    E.aptIp = E.aptPh && $('.ip', E.aptPh); E.leIp = E.lePh && $('.ip', E.lePh);
  }
  if (E.p09) { E.coin = $('.mf-coin', E.p09); E.nodes = $$('.mf-n', E.p09); E.mline = $('.mf-line i', E.p09); E.split = $('.mf-split', E.p09); }
  if (E.p11) { E.htrack = $('.htl-track', E.p11); E.hview = $('.htl-view', E.p11); E.hdots = $$('.hd', E.p11); E.hline = $('.hl i', E.p11); E.tiles = $$('.htl-house .t', E.p11); E.hcards = $$('.hc', E.p11); }
  if (E.who) E.whoImg = $('img', E.who);
  if (E.pp) { E.clock = $('.p2-clock', E.pp); E.pipeK = $('.p2-k', E.pp); E.pipeCards = $$('.dk-pipe-grid>div', E.pp); }
  if (E.end) E.endBg = $('.bg', E.end);
  E.nlinks = $$('.dkv .dk-links a'); E.ntargets = E.nlinks.map((a) => document.getElementById((a.getAttribute('href') || '').slice(1)));
  if (E.rail) { E.rlinks = $$('a', E.rail); E.rfill = $('.rail-line i', E.rail); E.rtargets = E.rlinks.map((a) => document.getElementById(a.getAttribute('data-t'))); }
  if (E.mpin) {
    E.mstage = $('.m-stage', E.mpin); E.mcap = $('.m-cap', E.mpin);
    const phs = $$('.c2-ph', E.mpin);
    E.mApt = phs[0]; E.mLe = phs[1];
    E.mAptN = E.mApt ? $$('.ip-wrap', E.mApt) : []; E.mLeN = E.mLe ? $$('.ip-wrap', E.mLe) : [];
    E.mAptIp = E.mApt && $('.ip', E.mApt); E.mLeIp = E.mLe && $('.ip', E.mLe);
  }
  aptCount = 0;
  [E.p01, E.p04, E.p09, E.p11, E.pp, E.who, E.end, E.mpin, E.cmp, E.mstage].forEach(mark);
}

/** Positions in page coordinates and the fit of the phone blocks: read once here, never inside a scroll frame. */
function measure() {
  vh = window.innerHeight;
  docH = Math.max(1, doc.scrollHeight - vh);
  const y = window.scrollY;
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + y, h: r.height }; };
  M = { p01: box(E.p01), p04: box(E.p04), p09: box(E.p09), p11: box(E.p11), pp: box(E.pp), who: box(E.who), end: box(E.end), mpin: box(E.mpin) };
  M.rt = E.rtargets ? E.rtargets.map((t) => (t ? box(t).top : Infinity)) : [];
  M.nt = E.ntargets ? E.ntargets.map((t) => (t ? box(t).top : Infinity)) : [];
  if (E.p09 && E.nodes && E.nodes.length) { M.y0 = E.nodes[0].offsetTop + 22; M.y1 = E.nodes[E.nodes.length - 1].offsetTop + 22; }
  if (E.p11 && E.htrack && E.hview) M.hmax = Math.max(0, E.htrack.scrollWidth - E.hview.clientWidth);
  // 04 desktop: the phones block shrinks to fit the screen under the menu
  if (E.cmp && pinOn) {
    const h = E.cmp.offsetHeight;
    const s = Math.min(1, (vh - 84) / Math.max(1, h));
    prop(E.cmp, '--mo-s', s.toFixed(3));
    prop(E.cmp, '--mo-mh', (-(1 - s) * h / 2).toFixed(0) + 'px');
  }
  // 04 phone: one 340x720 stage between the site header (64px) and the floating booking button (78px), with its
  // caption (14px gap + 22px) also clear of the button
  if (E.mstage && mOn) {
    const s = Math.min(1, (vh - 64 - 78 - 36) / 720, (window.innerWidth - 20) / 340);
    prop(E.mstage, '--mo-s', s.toFixed(3));
  }
}
const prog = (b, y) => (!b ? 0 : b.h - vh > 0 ? clamp((y - b.top) / (b.h - vh)) : (y > b.top ? 1 : 0));

/** A short shake of the phone (Web Animations, so a render never cuts it). */
function buzz(el) {
  if (!el || !el.animate || !moOn) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)', offset: 0.15 }, { transform: 'translateX(5px)', offset: 0.3 },
    { transform: 'translateX(-4px)', offset: 0.45 }, { transform: 'translateX(4px)', offset: 0.6 }, { transform: 'translateX(-2px)', offset: 0.75 }, { transform: 'translateX(0)' }], { duration: 420, easing: 'linear' });
}

// ---------- one frame: called from info.js's scroll listener (rAF) and after resize/render ----------
export function motionFrame() {
  if (!ready) return;
  const y = window.scrollY;
  if (wide) {
    if (E.bar) prop(E.bar, '--mo-p', clamp(y / docH).toFixed(4));
    if (moOn && E.heroCopy && y < vh * 1.3) {
      prop(E.heroCopy, '--mo-y', (y * 0.22).toFixed(1) + 'px');
      prop(E.heroCopy, '--mo-o', (1 - clamp(y / (vh * 0.85))).toFixed(3));
      prop(E.heroMedia, '--mo-y', (y * 0.1).toFixed(1) + 'px');
      prop(E.heroMedia, '--mo-s', (1 - clamp(y / vh) * 0.06).toFixed(4));
    }
    if (pinOn) scenes(y);
    if (moOn && E.who && M.who) {
      const q = ease(clamp((vh - (M.who.top - y)) / (vh * 0.95)));
      prop(E.who, '--mo-q', q.toFixed(4));
    }
    if (moOn && E.end && M.end) {
      const q = clamp(1 - ((M.end.top - y) + M.end.h * 0.3) / vh);
      prop(E.endBg, '--mo-q', q.toFixed(4));
    }
    // the top menu: the chapter being read is marked (set straight in the DOM, so scrolling never re-renders the page)
    if (E.nlinks && E.nlinks.length) {
      let cur = -1;
      M.nt.forEach((t, i) => { if (t - y < vh * 0.42) cur = i; });
      E.nlinks.forEach((a, i) => { const want = i === cur ? 'true' : null; if (a.getAttribute('aria-current') !== want) { if (want) a.setAttribute('aria-current', want); else a.removeAttribute('aria-current'); } });
    }
    if (E.rail) {
      flag(E.rail, 'data-mo-show', y > vh * 0.7);
      let cur = -1;
      M.rt.forEach((t, i) => { if (t - y < vh * 0.42) cur = i; });
      E.rlinks.forEach((a, i) => { flag(a, 'data-mo-cur', i === cur); flag(a, 'data-mo-past', i < cur); if (i === cur) a.setAttribute('aria-current', 'location'); else if (a.hasAttribute('aria-current')) a.removeAttribute('aria-current'); });
      prop(E.rfill, '--mo-f', (cur < 0 ? 0 : cur / (E.rlinks.length - 1)).toFixed(4));
    }
  } else if (mOn && E.mpin && M.mpin) phoneScene(prog(M.mpin, y));
}

function scenes(y) {
  // 01 · the blue band opens, the words (already legible) light up, then the answer card comes in from the side
  if (E.p01 && M.p01) {
    const p = prog(M.p01, y), T = [0.12, 0.04, 0.26, 0.3, 0.16]; // band opens · words light · answer card in
    prop(E.blue, '--mo-iv', (1 - ease(clamp(p / T[0]))).toFixed(4));
    const lit = Math.round(clamp((p - T[1]) / T[2]) * E.words.length);
    E.words.forEach((w, i) => flag(w, 'data-mo-on', i < lit));
    const c = ease(clamp((p - T[3]) / T[4]));
    prop(E.ans, '--mo-c', c.toFixed(4));
    if (c > 0.6 && !ansDone) { ansDone = true; E.ansNums.forEach((el) => countUp(el)); }
  }
  // 04 · the apartment phone buzzes, then calms down beside the lead-site phone
  if (E.p04 && M.p04) {
    const p = prog(M.p04, y);
    let n = 0;
    E.aptN.forEach((el, i) => { const on = p > 0.05 + i * 0.11; flag(el, 'data-mo-on', on); if (on) n++; });
    if (n > aptCount) buzz(E.aptIp);
    aptCount = n;
    flag(E.aptIp, 'data-mo-hot', n >= 2 && p < 0.62);
    E.leN.forEach((el, i) => flag(el, 'data-mo-on', p > 0.62 + i * 0.1));
    flag(E.leIp, 'data-mo-calm', p > 0.62);
    flag(E.aptPh, 'data-mo-dim', p > 0.62);
  }
  // 09 · the rent travels down the four stations, then the 60/40 split fills
  if (E.p09 && M.p09 && E.coin) {
    const p = prog(M.p09, y);
    const q = clamp((p - 0.08) / 0.62);
    prop(E.coin, '--mo-y', (M.y0 + (M.y1 - M.y0) * q).toFixed(1) + 'px');
    prop(E.mline, '--mo-q', q.toFixed(4));
    E.nodes.forEach((nd, i) => flag(nd, 'data-mo-on', q >= i / (E.nodes.length - 1) - 0.001));
    flag(E.split, 'data-mo-done', p > 0.74);
    flag(E.coin, 'data-mo-gone', p > 0.74);
  }
  // 11 · the stage cards slide sideways, the house fills tile by tile
  if (E.p11 && M.p11 && E.htrack) {
    const p = prog(M.p11, y);
    const q = clamp((p - 0.04) / 0.86);
    prop(E.htrack, '--mo-x', (q * M.hmax).toFixed(1) + 'px');
    const st = Math.min(4, Math.floor(q * 4.999));
    E.hdots.forEach((d, i) => { flag(d, 'data-mo-on', i <= st); flag(d, 'data-mo-cur', i === st); });
    prop(E.hline, '--mo-q', (st / 4).toFixed(3));
    E.hcards.forEach((c, i) => flag(c, 'data-mo-cur', i === st));
    E.tiles.forEach((t) => { const v = +t.getAttribute('data-v'); flag(t, 'data-mo-on', v > 0 && v <= st + 1); flag(t, 'data-mo-g', v === 5 && st === 4); });
  }
  // the burst pipe · 2:46 turns 2:47, then the two answers
  if (E.pp && M.pp && E.clock) {
    const p = prog(M.pp, y), T = [0.1, 0.5, 0.18, 0.32, 0.14]; // tick · clock dims · line · first card, gap
    flag(E.clock, 'data-mo-tick', p > T[0]);
    prop(E.clock, '--mo-o', (1 - clamp((p - T[1]) / 0.2) * 0.7).toFixed(3));
    flag(E.pipeK, 'data-mo-on', p > T[2]);
    E.pipeCards.forEach((c, i) => flag(c, 'data-mo-on', p > T[3] + i * T[4]));
  }
}

let mCount = 0;
function phoneScene(p) {
  let n = 0;
  E.mAptN.forEach((el, i) => { const on = p > 0.05 + i * 0.09; flag(el, 'data-mo-on', on); if (on) n++; });
  if (n > mCount) buzz(E.mAptIp);
  mCount = n;
  flag(E.mAptIp, 'data-mo-hot', n >= 2);
  const flip = p > 0.5;
  flag(E.mstage, 'data-mo-flip', flip);
  flag(E.mcap, 'data-mo-flip', flip);
  E.mLeN.forEach((el, i) => flag(el, 'data-mo-on', p > 0.6 + i * 0.1));
  flag(E.mLeIp, 'data-mo-calm', p > 0.58);
}

// ---------- rising headings and cards (desktop) ----------
function scanReveals() {
  if (!reIO) return;
  const watch = (el, d) => {
    if (el.__moRv) return;
    el.__moRv = true;
    mark(el);
    if (d) prop(el, '--mo-d', d);
    reIO.observe(el);
  };
  $$('.dkv .dk-head').forEach((el) => { if (!el.closest('.pin-01')) watch(el); });
  REVEAL.forEach((sel) => {
    $$('.dkv ' + sel).forEach((el) => {
      if (el.closest('.pin-01') || el.closest('.pin-pipe')) return;
      const sib = Array.prototype.filter.call(el.parentElement.children, (c) => c.matches(sel));
      watch(el, (Math.min(sib.indexOf(el), 8) * 0.08).toFixed(2) + 's');
    });
  });
  const map = $('.dkv .a2-map');
  if (map && !map.__moRv) { map.__moRv = true; mark(map); onceIO.observe(map); }
  $$('.dkv .a2-map .a2-pin').forEach((pn, i) => prop(pn, '--mo-d', (i * 0.06).toFixed(2) + 's'));
  const steps = $('.dkv .dk-steps');
  if (steps && !steps.__moRv) { steps.__moRv = true; mark(steps); onceIO.observe(steps); }
  if (steps) $$('.dk-step', steps).forEach((s, i) => prop(s, '--mo-i', String(i)));
}

// ---------- running numbers (desktop and phones) ----------
// Each number's final value is in the HTML. Shortly before it scrolls into view it is set to 0 (its width held, so
// nothing around it moves), and at 60% in view it counts up over 1.3s. Years are never counted, and prices, payments
// and terms are never marked as running numbers.
const NUM = /\d[\d,]*/g;
function numJobs(el) {
  const jobs = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, nums = [];
    const tpl = n.nodeValue.replace(NUM, (s) => { if (/^(19|20)\d\d$/.test(s)) return s; nums.push({ v: +s.replace(/,/g, ''), c: s.indexOf(',') >= 0 }); return '\u0000'; });
    if (nums.length) jobs.push({ n, tpl, nums, text: n.nodeValue });
  }
  return jobs;
}
const fmt = (o, v) => (o.c ? v.toLocaleString('en-US') : String(v));
function paint(jobs, k, from) {
  jobs.forEach((j, a) => { let i = 0; j.n.nodeValue = j.tpl.replace(/\u0000/g, () => { const o = j.nums[i]; const f = from ? from[a][i] : 0; i++; return fmt(o, Math.round(f + (o.v - f) * k)); }); });
}
function hold(el) {
  const r = el.getBoundingClientRect();
  const inline = window.getComputedStyle(el).display === 'inline';
  el.__cuHold = { display: el.style.display, minWidth: el.style.minWidth, whiteSpace: el.style.whiteSpace };
  if (inline) el.style.display = 'inline-block';
  el.style.minWidth = r.width.toFixed(2) + 'px';
  el.style.whiteSpace = 'nowrap';
}
function release(el) {
  const h = el.__cuHold;
  if (h) { el.style.display = h.display; el.style.minWidth = h.minWidth; el.style.whiteSpace = h.whiteSpace; el.__cuHold = null; }
  if (!el.getAttribute('style')) el.removeAttribute('style');
}
/** Set to 0 while still off screen (only if it has not been seen). */
function zero(el) {
  if (el.__cu || !moOn) return;
  const jobs = numJobs(el);
  if (!jobs.length) return;
  el.__moFinal = el.outerHTML; // a render that would change this element (island.js) interrupts the count
  el.setAttribute('data-mo-busy', '');
  hold(el);
  el.__cu = { jobs, state: 'zero' };
  paint(jobs, 0);
}
function countUp(el) {
  if (!moOn) return;
  let c = el.__cu || (zero(el), el.__cu);
  if (!c || c.state !== 'zero') return;
  if (el.__moSkipped) { // its value changed while it waited at 0 (08: another trade): take the new value, count up to it
    c.jobs.forEach((j) => { j.n.nodeValue = j.text; });
    release(el); el.removeAttribute('data-mo-busy'); el.__moSkipped = false; el.__cu = null;
    if (isl && isl.render) isl.render();
    zero(el);
    c = el.__cu;
    if (!c) return;
  }
  run(el, c, null, 1300);
}
/** Count from `from` (or 0) to the values in the HTML. A change mid-way stops it there and runs on to the new value. */
function run(el, c, from, dur) {
  c.state = 'run';
  const t0 = performance.now();
  const at = (k) => c.jobs.map((j, a) => j.nums.map((o, i) => { const f = from ? from[a][i] : 0; return Math.round(f + (o.v - f) * k); }));
  const step = (t) => {
    const k = ease(clamp((t - t0) / dur));
    if (el.__moSkipped) { done(el, at(k)); return; }
    paint(c.jobs, k, from);
    if (k < 1) requestAnimationFrame(step); else done(el);
  };
  paint(c.jobs, 0, from);
  requestAnimationFrame(step);
}
function done(el, from) {
  const c = el.__cu;
  c.jobs.forEach((j) => { j.n.nodeValue = j.text; });
  c.state = 'done';
  c.last = el.textContent;
  if (from) { c.from = from; paint(c.jobs, 0, from); } // stopped early: keep what is on screen until the new value runs
  release(el);
  el.removeAttribute('data-mo-busy');
  if (el.__moSkipped) { el.__moSkipped = false; if (isl && isl.render) isl.render(); }
}
/** After a render: a counted number whose value changed (08, another trade) runs from the old value to the new in 0.6s. */
function retarget(el) {
  const c = el.__cu;
  if (!c || c.state !== 'done' || (el.textContent === c.last && !c.from)) return;
  const oldJobs = c.jobs;
  const jobs = numJobs(el);
  const from = c.from || oldJobs.map((j) => j.nums.map((o) => o.v));
  c.from = null;
  c.last = el.textContent;
  c.jobs = jobs;
  if (!moOn || !jobs.length || jobs.length !== oldJobs.length || jobs.some((j, a) => j.nums.length !== from[a].length)) return;
  el.__moFinal = el.outerHTML;
  el.setAttribute('data-mo-busy', '');
  run(el, c, from, 600);
}
function scanCounters() {
  if (!cuIO) return;
  $$('[data-cu]').forEach((el) => {
    if (el.__cuSeen) { retarget(el); return; }
    if (!el.offsetParent && window.getComputedStyle(el).position !== 'fixed') return; // in the layout that is not showing
    el.__cuSeen = true;
    cuZeroIO.observe(el);
    // 01 on desktop: these run inside the pinned scene, when the answer card comes in
    if (!(pinOn && el.closest('.pin-01'))) cuIO.observe(el);
  });
}

// ---------- lifecycle ----------
let measureRaf = 0;
function remeasure() {
  if (measureRaf) return;
  measureRaf = requestAnimationFrame(() => { measureRaf = 0; measure(); motionFrame(); });
}

/** Called once from info.js's didMount. */
export function motionMount(island) {
  isl = island;
  window.__moReady = true;
  setModes();
  if ('IntersectionObserver' in window) {
    reIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { flag(e.target, 'data-mo-in', true); reIO.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    onceIO = new IntersectionObserver((es) => es.forEach((e) => {
      const map = e.target.classList.contains('a2-map');
      if (e.isIntersecting && e.intersectionRatio >= (map ? 0.3 : 0.4)) { flag(e.target, map ? 'data-mo-in' : 'data-mo-run', true); onceIO.unobserve(e.target); }
    }), { threshold: [0.3, 0.4] });
    cuIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { cuIO.unobserve(e.target); countUp(e.target); } }), { threshold: 0.6 });
    // Zeroed one screen before it comes into view. Watched until it has counted: a number that is scrolled past
    // while still at 0 (a very fast scroll) counts up right away, so it never stays at 0.
    cuZeroIO = new IntersectionObserver((es) => es.forEach((e) => {
      const el = e.target, c = el.__cu;
      if (c && c.state !== 'zero') { cuZeroIO.unobserve(el); return; }
      if (e.isIntersecting) { if (!c && (e.boundingClientRect.top > window.innerHeight || (pinOn && el.closest('.pin-01')))) zero(el); }
      else if (c && e.boundingClientRect.bottom <= 0) { cuIO.unobserve(el); countUp(el); }
    }), { rootMargin: '0px 0px 100% 0px' });
  }
  collect();
  measure();
  scanReveals();
  scanCounters();
  // the hero comes in on load
  if (E.hero) requestAnimationFrame(() => requestAnimationFrame(() => flag(E.hero, 'data-mo-in', true)));
  const onMode = () => { setModes(); collect(); measure(); scanReveals(); scanCounters(); motionFrame(); };
  [RM, WIDE, TALL].forEach((q) => { if (q.addEventListener) q.addEventListener('change', onMode); else if (q.addListener) q.addListener(onMode); });
  window.addEventListener('resize', remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.getElementById('app') || document.body);
  ready = true;
  motionFrame();
}

/** Called after every render: picks up elements the render created, re-applies the current frame. */
export function motionAfterRender() {
  if (!ready) return;
  const stale = (E.root && !E.root.isConnected) || (wide && !E.hero && $('.dkv.dk-hero')) || (!wide && !E.mpin && $('#compare .m-pin'));
  if (stale) { collect(); measure(); if (E.hero) flag(E.hero, 'data-mo-in', true); }
  scanReveals();
  scanCounters();
  motionFrame();
}
