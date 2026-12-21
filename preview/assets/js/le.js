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
  return {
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
    p.on('timeupdate', (d) => t.at(d.percent * 100));
    p.on('ended', t.end);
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
  v.addEventListener('timeupdate', () => { if (v.duration) t.at((v.currentTime / v.duration) * 100); });
  v.addEventListener('ended', t.end);
}
/** The furthest point watched in the training video, 0–100. */
export const videoMax = (label) => get('vid_max_' + (label || 'vsl')) || 0;

/** Common page start: pixel + the page's view event + heatmap tracking. */
export function startPage(viewEvent, props) {
  initPixel();
  if (viewEvent) ev(viewEvent, props);
  if (viewEvent) trackHeat(viewEvent.replace(/^view_/, ''));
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
    ev('click', { page, sec: where, el: label });
  }, true);
}
