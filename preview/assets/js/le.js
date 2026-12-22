// LeadEstate · shared funnel logic for every page:
// browser storage, UTM + fbclid capture, sid and lead_id, Meta pixel (with eventID for CAPI dedup),
// our own analytics events (for /dash), lead stages (for the Google Sheet), WhatsApp to Gil,
// Israeli phone normalising, and the Vimeo progress tracker.
// The backend is the Apps Script web app at LE_CONFIG.API_URL (apps-script/Code.gs).
// Storage keys and event names are the same as the previous site, so /dash history stays comparable.

// In the browser: assets/config.js. At build time (Node): tools/build.mjs loads the same file into globalThis.LE_CONFIG.
export const C = (typeof window !== 'undefined' && window.LE_CONFIG) || globalThis.LE_CONFIG || {};
const hasWindow = typeof window !== 'undefined';

// ---- tiny safe storage (private windows can throw) ----
export function get(k) { try { return JSON.parse(localStorage.getItem('le_' + k) || 'null'); } catch (e) { return null; } }
export function set(k, v) { try { localStorage.setItem('le_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

const qs = hasWindow ? new URLSearchParams(location.search) : new URLSearchParams();

// ---- UTM + click id, kept from the first landing; a new ad click replaces them ----
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
if (hasWindow) {
  const u = get('utm') || {};
  let changed = false;
  UTM_KEYS.forEach((k) => { if (qs.get(k)) { u[k] = qs.get(k); changed = true; } });
  if (changed) set('utm', u);
}
export const utm = () => get('utm') || {};

// ---- test mode: ?test=1 marks this browser's leads and events as tests until ?test=0 ----
if (hasWindow && qs.has('test')) set('test', qs.get('test') !== '0');
export const isTest = () => !!get('test');

// ---- ids ----
let sid = hasWindow ? get('sid') : 'build';
if (hasWindow && !sid) { sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); set('sid', sid); }
export { sid };
export function uuid() {
  if (hasWindow && window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); });
}
export function eventId() { return 'le-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

// The current lead: ?lid= in the URL wins (links from emails / WhatsApp), then this browser's last sign-up.
if (hasWindow && qs.get('lid') && /^[0-9a-f-]{36}$/i.test(qs.get('lid'))) set('lid', qs.get('lid'));
export const leadId = () => get('lid') || '';
/** The sign-up details stored at submit: {lead_id, name, phone, phoneRaw, email, consent, capital_bucket}. */
export function lead() { const l = get('lead'); return l && (!leadId() || l.lead_id === leadId()) ? l : (leadId() ? { lead_id: leadId() } : null); }

function cookie(name) {
  if (!hasWindow) return '';
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}
export const fbp = () => cookie('_fbp');
export const fbc = () => cookie('_fbc') || (utm().fbclid ? 'fb.1.' + Date.now() + '.' + utm().fbclid : '');

// ---- Meta pixel ----
const STANDARD = { Lead: 1, Schedule: 1, ViewContent: 1, Contact: 1, SubmitApplication: 1, PageView: 1 };
export function initPixel() {
  if (!hasWindow || !C.META_PIXEL_ID || window.fbq) return;
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !qs.has('pixel')) return; // local dev: keep the live pixel clean
  /* eslint-disable */
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', C.META_PIXEL_ID);
  window.fbq('track', 'PageView');
}
export function track(event, params, id) {
  if (!hasWindow || !window.fbq) return;
  window.fbq(STANDARD[event] ? 'track' : 'trackCustom', event, params || {}, id ? { eventID: id } : undefined);
}

// ---- backend (Apps Script web app) ----
// text/plain keeps the request "simple" (no CORS preflight, which Apps Script cannot answer).
export function api(action, body) {
  if (!C.API_URL) return Promise.resolve({ ok: false, offline: true });
  const payload = JSON.stringify(Object.assign({ action, sid, is_test: isTest() }, body));
  // keepalive: the request completes even if the page navigates away meanwhile (so no second "backup" send is needed)
  return fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload, redirect: 'follow', keepalive: payload.length < 60000 })
    .then((r) => r.json());
}
/** Fire and forget (survives page navigation). */
export function beacon(action, body) {
  if (!hasWindow || !C.API_URL) return;
  const payload = JSON.stringify(Object.assign({ action, sid, is_test: isTest() }, body));
  try { if (navigator.sendBeacon && navigator.sendBeacon(C.API_URL, new Blob([payload], { type: 'text/plain;charset=utf-8' }))) return; } catch (e) { /* fall through */ }
  try { fetch(C.API_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload, keepalive: true }); } catch (e) { /* offline */ }
}

// ---- our own analytics events (/dash). Same shape as before: e, s, ad, p. ----
export function ev(name, props) {
  if (!hasWindow) return;
  const u = utm();
  beacon('ev', { e: name, s: sid, ad: u.utm_content || u.utm_campaign || '', lid: leadId(), p: props || {} });
}

// ---- lead stages (Google Sheet "LeadEstate · Leads"): each stage once per lead_id ----
export function stage(name, extra) {
  const lid = leadId();
  if (!lid) return;
  const done = get('stages_' + lid) || {};
  if (done[name]) return;
  done[name] = new Date().toISOString();
  set('stages_' + lid, done);
  const u = utm();
  beacon('stage', Object.assign({ stage: name, lead_id: lid, at: done[name], page: location.href, utm_campaign: u.utm_campaign || '', utm_content: u.utm_content || '' }, extra || {}));
}

// ---- WhatsApp to Gil ----
export function whatsappUrl() {
  return 'https://wa.me/' + (C.WHATSAPP_NUMBER || '972557278140') + '?text=' + encodeURIComponent(C.WHATSAPP_TEXT || '');
}
/** Call from a WhatsApp link's click handler. content_name per INTEGRATIONS §3. */
export function whatsappClick(contentName, page) {
  ev('whatsapp_click', { page: page || '', where: contentName });
  track('Contact', { content_name: contentName });
}

// ---- Israeli mobile: 050-1234567 / +972501234567 -> +972501234567 (null when invalid) ----
export function normPhone(raw) {
  let d = String(raw || '').replace(/[\s-]/g, '');
  if (/^\+9725\d{8}$/.test(d)) return d;
  d = d.replace(/[^\d]/g, '');
  if (/^05\d{8}$/.test(d)) return '+972' + d.slice(1);
  return null;
}

// ---- Vimeo progress: each milestone once per browser ----
// The training video ('vsl') sends video_play / video_<n> (the names /dash has always read) and the lead stages
// video_50 / video_100. Any other video sends <label>_play / <label>_<n> (e.g. explainer_25) and no stages.
function videoProgress(label, onPercent) {
  const marks = [10, 25, 50, 75, 90, 100];
  const seen = get('vid_' + label) || {};
  const isVsl = label === 'vsl' || label === 'vsl-info'; // the training video, on /training or on /info
  const prefix = isVsl ? 'video' : label;
  function hit(k) {
    if (seen[k]) return;
    seen[k] = 1; set('vid_' + label, seen);
    if (!(k === 'play' && label === 'explainer')) ev(prefix + '_' + k, { video: label }); // explainer_play is sent by the play button
    if (k !== 'play') track('VideoProgress', { percent: k, video: label });
    if (isVsl && k === 50) stage('video_50', { video_max_percent: 50 });
    if (isVsl && k === 100) stage('video_100', { video_max_percent: 100 });
  }
  const w = watch(label);
  return {
    time: w.time,
    stop: w.stop,
    play: () => hit('play'),
    at: (pct) => {
      const max = Math.max(get('vid_max_' + label) || 0, Math.round(pct));
      set('vid_max_' + label, max);
      marks.forEach((m) => { if (pct >= m - 0.5) hit(m); });
      if (onPercent) onPercent(pct);
    },
    end: () => { set('vid_max_' + label, 100); hit(100); },
  };
}
export function trackVimeo(iframe, label, onPercent) {
  if (!iframe) return;
  const t = videoProgress(label, onPercent);
  function start() {
    const p = new window.Vimeo.Player(iframe);
    p.on('play', t.play);
    p.on('timeupdate', (d) => { t.time(d.seconds, d.duration); t.at(d.percent * 100); });
    p.on('pause', t.stop);
    p.on('ended', () => { t.stop(); t.end(); });
  }
  if (window.Vimeo && window.Vimeo.Player) return start();
  const s = document.createElement('script');
  s.src = 'https://player.vimeo.com/api/player.js';
  s.onload = start;
  document.head.appendChild(s);
}
/** The same milestones for a self-hosted <video> (the explainer when it is not on Vimeo). */
export function trackVideoEl(v, label, onPercent) {
  if (!v) return;
  const t = videoProgress(label, onPercent);
  v.addEventListener('play', t.play);
  v.addEventListener('timeupdate', () => { if (v.duration) { t.time(v.currentTime, v.duration); t.at((v.currentTime / v.duration) * 100); } });
  v.addEventListener('pause', t.stop);
  v.addEventListener('ended', () => { t.stop(); t.end(); });
}
/** The furthest point watched in the training video, 0–100. */
export const videoMax = (label) => get('vid_max_' + (label || 'vsl')) || 0;

/** Common page start: pixel + the page's view event + heatmap tracking + the visit log.
 *  names: {section id: readable name} for the visit log (else the section's id is sent). */
export function startPage(viewEvent, props, names) {
  initPixel();
  if (!viewEvent) return;
  const page = viewEvent.replace(/^view_/, '');
  ev(viewEvent, props);
  trackVisit(page, names);
  trackHeat(page);
}

// ---- the visit log: what this visitor did on this page, in order, and for how long ----
// One record per page view (pv), sent as the backend action "visit" when the page is hidden or closed, and along with a
// form. Every send holds the whole record so far with a higher seq, so a lost one costs nothing. The backend keeps it in
// the Visits tab by sid, and once the visitor leaves details it becomes the lead's history (Leads + the "מסע" tab).
//   steps: [seconds since the page opened, kind, …]
//     s: section, seconds read     c: click label, section     v: video, seconds watched, % reached
//     q: question id, answer       f: form, 'ok' or the fields with an error
// Only active time counts: the tab is visible, and there was input in the last minute (or a video is playing, or the
// visitor is inside an embedded calendar / player). Never what was typed.
const IDLE_MS = 60000;
const MAX_STEPS = 300;
let visit = null;
const playingNow = new Set(); // videos playing right now
const r1 = (ms) => Math.round(ms / 1000);

function visitTick() {
  const now = Date.now();
  const inFrame = document.activeElement && document.activeElement.tagName === 'IFRAME';
  const awake = document.visibilityState === 'visible' && (now - visit.input < IDLE_MS || playingNow.size > 0 || inFrame);
  if (awake && visit.awake) visit.act += Math.min(now - visit.tick, 5000);
  visit.tick = now;
  visit.awake = awake;
}
function addStep(step) {
  if (!visit || visit.steps.length >= MAX_STEPS) return;
  visit.steps.push(step);
}
/** The section being read changed (or is closed: name ''). Less than a second is a scroll past, not reading. */
function visitSection(name) {
  if (!visit || visit.sec === name) return;
  visitTick();
  const dur = r1(visit.act - visit.secAct);
  if (visit.sec && dur >= 1) addStep([visit.secAt, 's', visit.sec, dur]);
  visit.sec = name;
  visit.secAct = visit.act;
  visit.secAt = r1(Date.now() - visit.t0);
}
const secName = (key) => (visit && visit.names[key]) || key;
function visitClick(label, where) {
  if (!visit) return;
  visit.clickAt = Date.now();
  addStep([r1(Date.now() - visit.t0), 'c', label, secName(where)]);
}
/** A step with a better name than the click that caused it (a quiz answer): it takes that click's place. */
export function visitStep(kind, what, value) {
  if (!visit) return;
  const last = visit.steps[visit.steps.length - 1];
  if (last && last[1] === 'c' && visit.clickAt && Date.now() - visit.clickAt < 100) visit.steps.pop();
  addStep([r1(Date.now() - visit.t0), kind, String(what), String(value || '').slice(0, 80)]);
}
/** Seconds really watched of a video (jumps are not counted), the furthest point reached and which tenths were played,
 *  for the visit log. */
export function watch(label) {
  let last = -1, seg = 0, at = 0, pct = 0;
  const stop = () => {
    playingNow.delete(label);
    last = -1;
    if (visit && seg >= 1) addStep([at, 'v', label, Math.round(seg), pct]);
    seg = 0;
  };
  if (visit) visit.stops.push(stop); else early.push(stop);
  return {
    time: (sec, dur) => {
      if (!visit || !dur) return;
      const d = sec - last;
      if (last < 0) at = r1(Date.now() - visit.t0);
      const v = visit.vid[label] = visit.vid[label] || { s: 0, m: 0, d: Math.round(dur), t: '0000000000' };
      if (last >= 0 && d > 0 && d < 2.5) {
        seg += d; v.s += d;
        const i = Math.min(9, Math.floor((sec / dur) * 10)); // the tenth of the video being played
        if (v.t[i] === '0') v.t = v.t.slice(0, i) + '1' + v.t.slice(i + 1);
      }
      last = sec;
      pct = Math.min(100, Math.round((sec / dur) * 100));
      v.m = Math.max(v.m, pct);
      playingNow.add(label);
    },
    stop,
  };
}
const early = []; // players made before the visit log started

/** The record so far. Closes what is open (the section, the videos), so a step that was sent never changes. */
export function visitNow() {
  if (!visit) return null;
  const sec = visit.sec;
  visit.stops.forEach((f) => f());
  visitSection('');
  visitTick();
  if (sec) { visit.sec = sec; visit.secAct = visit.act; visit.secAt = r1(Date.now() - visit.t0); }
  const root = document.documentElement;
  visit.depth = Math.max(visit.depth, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / Math.max(1, root.scrollHeight)) * 100)));
  visit.seq += 1;
  const vid = {};
  Object.keys(visit.vid).forEach((k) => { vid[k] = Object.assign({}, visit.vid[k], { s: Math.round(visit.vid[k].s) }); });
  return {
    pv: visit.pv, seq: visit.seq, page: visit.page, t0: new Date(visit.t0).toISOString(), act: r1(visit.act), depth: visit.depth,
    dev: window.innerWidth < 768 ? 'phone' : window.innerWidth < 1024 ? 'tablet' : 'desktop', steps: visit.steps.slice(), vid,
  };
}
function trackVisit(page, names) {
  if (!hasWindow || visit) return;
  const now = Date.now();
  visit = { pv: 'p' + now.toString(36) + Math.random().toString(36).slice(2, 8), seq: 0, page, names: names || {}, t0: now, tick: now, input: now, act: 0, awake: true, depth: 0, steps: [], vid: {}, sec: '', secAct: 0, secAt: 0, stops: early.splice(0), sent: '' };
  setInterval(visitTick, 1000);
  ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'].forEach((e) => window.addEventListener(e, () => { visit.input = Date.now(); }, { passive: true, capture: true }));
  let raf = 0;
  window.addEventListener('scroll', () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const h = document.documentElement.scrollHeight; visit.depth = Math.max(visit.depth, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / Math.max(1, h)) * 100))); });
  }, { passive: true });
  // the section being read = the one crossing the middle of the screen
  const secs = Array.prototype.filter.call(document.querySelectorAll('section'), (x) => !(x.parentElement && x.parentElement.closest('section')));
  if ('IntersectionObserver' in window && secs.length) {
    const on = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? on.add(e.target) : on.delete(e.target)));
      const cur = secs.find((x) => on.has(x));
      visitSection(cur ? secName(sectionKey(cur)) : '');
    }, { rootMargin: '-50% 0px -50% 0px' });
    secs.forEach((x) => io.observe(x));
  }
  const flush = () => {
    const v = visitNow();
    const sig = v.act + '|' + v.steps.length + '|' + v.depth;
    if (sig === visit.sent) return;
    visit.sent = sig;
    beacon('visit', { lead_id: leadId(), visit: v });
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { visitTick(); if (document.visibilityState === 'hidden') flush(); else visit.input = Date.now(); });
}

// ---- heatmaps (weekly PDF + /dash) ----
// One "heat" event per page view: which sections the visitor reached (a section counts once its top passes 60%
// of the screen) and the deepest scroll %. Sent when the page is hidden or closed; again only if it grew.
// Plus a "click" event for each click on a link / button, with its label and section (never what was typed).
const sectionKey = (el) => el.id || String(el.className || '').split(/\s+/)[0] || 'section';
export function trackHeat(page) {
  if (!hasWindow || window.__leHeat) return;
  window.__leHeat = true;
  const secs = Array.prototype.slice.call(document.querySelectorAll('section'));
  const seen = new Set();
  const root = document.documentElement;
  let depth = 0;
  let sent = '';
  const measure = () => { depth = Math.max(depth, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / Math.max(1, root.scrollHeight)) * 100))); };
  if ('IntersectionObserver' in window && secs.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) seen.add(sectionKey(e.target)); }), { rootMargin: '0px 0px -40% 0px' });
    secs.forEach((s) => io.observe(s));
  }
  measure();
  window.addEventListener('scroll', measure, { passive: true });
  const flush = () => {
    measure();
    // the last sections can't scroll up past 60% of the screen: count what is on screen when the page is left
    secs.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top < window.innerHeight * 0.9 && r.bottom > 0) seen.add(sectionKey(s)); });
    const keys = secs.map(sectionKey).filter((k, i, all) => seen.has(k) && all.indexOf(k) === i);
    const sig = keys.join(',') + '|' + depth;
    if (sig === sent) return;
    sent = sig;
    ev('heat', { page, s: keys.join(','), d: depth });
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  let last = '';
  let lastAt = 0;
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('a, button, [role="button"], input[type="checkbox"]');
    if (!el) return;
    const text = (n) => (n && n.textContent ? n.textContent.replace(/\s+/g, ' ').trim() : '');
    const label = (el.getAttribute('data-cta') || el.getAttribute('aria-label') || text(el) || (el.type === 'checkbox' ? text(el.closest('label')) : '') || el.id || el.tagName)
      .replace(/\s*\d{1,2}\.\d{1,2}(\.\d{2,4})?/g, '').slice(0, 40); // dates change every week: "יום ג׳ 1.12" -> "יום ג׳"
    const sec = el.closest('section');
    const where = sec ? sectionKey(sec) : (el.closest('header') ? 'header' : (el.closest('[class*="sticky"]') ? 'sticky' : 'page'));
    const k = where + '|' + label;
    if (k === last && Date.now() - lastAt < 1000) return;
    last = k; lastAt = Date.now();
    visitClick(el.type === 'checkbox' ? 'סימון תיבת האישור' : label, where);
    ev('click', { page, sec: where, el: label });
  }, true);
}
