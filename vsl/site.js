/* LeadEstate · ad landing funnel: config, Meta Pixel, lead_id + journey tracking, videos, popup form → webhook */

// Local preview (localhost): webhook calls go to the preview server and nothing is sent to Meta.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const CONFIG = {
  PIXEL_ID: '1658216968840159',
  WEBHOOK_URL: LOCAL ? '/__hook' : 'https://hooks.zapier.com/hooks/catch/16015214/4rx3jnz/',
  TRAINING_URL: '/vsl/training',
  THANKYOU_URL: '/vsl/thank-you',
  // Case studies and testimonials page on the main site (B1). Empty = the block is not rendered.
  CASES_URL: '',
  // Stage events other than form_submitted (B4). Keep false until the Zap upserts the row by lead_id:
  // today every call to the webhook reaches the Zap as a new lead.
  STAGES_LIVE: false,
};

/* Meta Pixel base code (queue-safe) */
!function (f, b, e, v, n, t, s) {
  if (f.fbq) return;
  n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
  if (!f._fbq) f._fbq = n;
  n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  if (LOCAL) return; // calls stay in fbq.queue for checking
  t = b.createElement(e); t.async = true; t.src = v;
  s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
}(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

fbq('init', CONFIG.PIXEL_ID);
fbq('track', 'PageView');

/* lead_id and the lead's journey: one per visitor (browser tab), kept in sessionStorage.
   Every webhook call carries a snapshot of the whole journey so far: the furthest stage, visible time on each page,
   time in the form, video watching, when each stage was reached, and two Hebrew summaries for GHL / ToChat notes.
   Same lead_id + higher seq = newer snapshot, so the Zap can always overwrite the row with the latest one. */
const LE = (function () {
  const ID_KEY = 'le_lead_id';
  const SENT_KEY = 'le_stages_sent';
  const J_KEY = 'le_journey';
  // the funnel in order (furthest_stage never moves backwards)
  const STAGES = ['landing_view', 'step1_answered', 'step2_answered', 'form_submitted', 'training_viewed', 'booking_widget_viewed', 'thanks_viewed'];
  const STAGE_HE = ['נכנס לדף הנחיתה', 'ענה על שאלה 1', 'ענה על שאלה 2', 'השאיר פרטים', 'נכנס לדף ההדרכה', 'הגיע ליומן', 'קבע פגישה'];
  const VIDS = { main: 'סרטון ראשי', training: 'סרטון הדרכה', explainer: 'סרטון הסבר' };
  const SPOTS = ['landing', 'form', 'training', 'thanks']; // where visible time is counted
  const IDLE_MS = 60000; // no scroll, touch, mouse or key for a minute and no video playing = not counted
  let memId = null;
  let memJ = null;

  function store(fn) {
    try { return fn(window.sessionStorage); } catch (_) { return null; }
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'le-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function leadId() {
    let id = store((s) => s.getItem(ID_KEY)) || memId;
    if (!id) {
      id = newId();
      store((s) => s.setItem(ID_KEY, id));
    }
    memId = id;
    return id;
  }

  function journey() {
    if (!memJ) memJ = store((s) => JSON.parse(s.getItem(J_KEY) || 'null'));
    if (!memJ) memJ = { first_seen: new Date().toISOString(), seq: 0, sec: {}, at: {}, vid: {}, sent: {} };
    return memJ;
  }

  function save() {
    store((s) => s.setItem(J_KEY, JSON.stringify(memJ)));
  }

  const clock = (sec) => {
    sec = Math.round(sec || 0);
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = String(sec % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x;
  };

  function furthest(j) {
    for (let i = STAGES.length - 1; i >= 0; i--) if (j.at[STAGES[i]]) return i;
    return -1;
  }

  function vidText(j, k) {
    const v = j.vid[k];
    return v && v.sec >= 1 ? VIDS[k] + ' ' + clock(v.sec) + ', ' + v.pct + '%' : '';
  }

  // the whole path, step by step, with the time on each page and the videos watched there
  function report(j) {
    const page = (label, sec, keys) => {
      const v = keys.map((k) => vidText(j, k)).filter(Boolean);
      return label + ' ' + clock(sec) + (v.length ? ' (' + v.join(' · ') + ')' : '');
    };
    const out = [];
    if (j.at.landing_view || j.sec.landing) out.push(page('דף נחיתה', j.sec.landing, ['main']));
    if (j.at.step1_answered || j.sec.form >= 1) out.push('שאלון ' + clock(j.sec.form));
    if (j.at.form_submitted) out.push('השאיר פרטים');
    if (j.at.training_viewed || j.sec.training) out.push(page('דף הדרכה', j.sec.training, ['training', 'explainer']));
    if (j.at.booking_widget_viewed) out.push('הגיע ליומן');
    if (j.at.thanks_viewed) out.push('קבע פגישה');
    return out.join(' ← ');
  }

  // one short line for whoever calls the lead
  function card(j, far, total) {
    const out = [far >= 0 ? STAGE_HE[far] : 'ביקר באתר', 'באתר ' + clock(total)];
    Object.keys(VIDS).forEach((k) => { const v = j.vid[k]; if (v && v.sec >= 1) out.push(VIDS[k] + ' ' + v.pct + '%'); });
    return out.join(' · ');
  }

  const heat = (map) => (map && map.indexOf('1') !== -1 ? map.replace(/1/g, '■').replace(/0/g, '□') : '');

  function sums(j) {
    let t = 0, v = 0, p = 0;
    SPOTS.forEach((k) => { t += j.sec[k] || 0; });
    Object.keys(j.vid).forEach((k) => { v += j.vid[k].sec || 0; p += j.vid[k].pct || 0; });
    return { t: Math.round(t), v: Math.round(v), p: p, f: furthest(j) };
  }

  function snapshot(j) {
    const far = furthest(j);
    const out = {
      seq: j.seq,
      first_seen: j.first_seen,
      furthest_stage: far >= 0 ? STAGES[far] : '',
      furthest_stage_no: far + 1,
      furthest_stage_he: far >= 0 ? STAGE_HE[far] : '',
    };
    let total = 0;
    SPOTS.forEach((k) => { out['sec_' + k] = Math.round(j.sec[k] || 0); total += out['sec_' + k]; });
    out.sec_total = total;
    Object.keys(VIDS).forEach((k) => {
      const v = j.vid[k] || {};
      out['vid_' + k + '_sec'] = Math.round(v.sec || 0);
      out['vid_' + k + '_pct'] = v.pct || 0;
      out['vid_' + k + '_len'] = v.dur || 0;
      out['vid_' + k + '_map'] = heat(v.map);
    });
    STAGES.forEach((s) => { out['at_' + s] = j.at[s] || ''; });
    out.lead_card_he = card(j, far, total);
    out.journey_report_he = report(j);
    return out;
  }

  function post(body) {
    // text/plain keeps this a simple request (no CORS preflight); Zapier reads the JSON body.
    return fetch(CONFIG.WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(body),
      keepalive: true,
    });
  }

  // the fields every webhook call starts with; each call gets the next seq
  function base(stage) {
    const j = journey();
    j.seq += 1;
    j.sent = sums(j);
    save();
    return Object.assign({ lead_id: leadId(), stage: stage, page: location.href, timestamp: new Date().toISOString() }, snapshot(j));
  }

  // the moment a stage is first reached (kept even while stage events are off, so form_submitted carries it)
  function mark(name) {
    const j = journey();
    if (!j.at[name]) { j.at[name] = new Date().toISOString(); save(); }
  }

  const live = () => LOCAL || CONFIG.STAGES_LIVE;

  // A stage is sent once per visitor, so the sheet's "last stage" never moves backwards.
  function stage(name, extra) {
    mark(name);
    if (!live()) return;
    const sent = store((s) => JSON.parse(s.getItem(SENT_KEY) || '[]')) || [];
    if (sent.indexOf(name) !== -1) return;
    sent.push(name);
    store((s) => s.setItem(SENT_KEY, JSON.stringify(sent)));
    post(Object.assign(base(name), extra || {})).catch(() => {});
  }

  /* video watching: seconds actually played, the furthest point reached while playing, which tenths were seen */
  const playing = new Set();
  function video(key, from, to, dur) {
    const j = journey();
    const v = j.vid[key] || (j.vid[key] = { sec: 0, pct: 0, dur: 0, map: '0000000000' });
    if (dur > 0 && isFinite(dur)) v.dur = Math.round(dur);
    const d = to - from;
    if (from == null || !(d > 0 && d < 2.5)) return; // a seek or a pause, not watching
    v.sec += d;
    if (v.dur) {
      v.pct = Math.max(v.pct, Math.min(100, Math.round((to / v.dur) * 100)));
      const m = v.map.split('');
      for (let i = Math.floor((from / v.dur) * 10); i <= Math.min(9, Math.floor((to / v.dur) * 10)); i++) m[i] = '1';
      v.map = m.join('');
    }
    save();
  }
  function setPlaying(el, on) { if (on) playing.add(el); else playing.delete(el); }

  /* visible time on the page (the popup form counts apart), not counted while idle */
  let spot = null, lastTick = 0, lastAct = Date.now();
  function tick() {
    const now = performance.now();
    if (spot && lastTick && document.visibilityState === 'visible' && (Date.now() - lastAct < IDLE_MS || playing.size)) {
      const j = journey();
      const k = document.documentElement.classList.contains('modal-open') ? 'form' : spot;
      j.sec[k] = (j.sec[k] || 0) + Math.min((now - lastTick) / 1000, 5);
      save();
    }
    lastTick = now;
  }

  // when the visitor leaves or hides the page: one journey_update, only if something moved since the last call
  function flush() {
    if (!live()) return;
    const j = journey();
    const now = sums(j), last = j.sent || {};
    if (now.f < 0) return;
    if (now.t - (last.t || 0) < 5 && now.v - (last.v || 0) < 5 && now.p === last.p && now.f === last.f) return;
    const body = JSON.stringify(base('journey_update'));
    if (!(navigator.sendBeacon && navigator.sendBeacon(CONFIG.WEBHOOK_URL, new Blob([body], { type: 'text/plain' })))) {
      fetch(CONFIG.WEBHOOK_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: body, keepalive: true }).catch(() => {});
    }
  }

  function track(where) {
    spot = where;
    lastTick = performance.now();
    setInterval(tick, 1000);
    ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach((t) =>
      addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { tick(); flush(); } else { lastTick = performance.now(); lastAct = Date.now(); }
    });
    addEventListener('pagehide', () => { tick(); flush(); });
  }

  function once(key) {
    if (store((s) => s.getItem(key))) return false;
    store((s) => s.setItem(key, '1'));
    return true;
  }

  return { leadId, stage, mark, base, post, once, track, video, setPlaying, flush };
})();

/* Page events */
(function () {
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);

  LE.leadId();

  if (page === 'landing') {
    fbq('track', 'ViewContent');
    LE.track('landing');
    LE.stage('landing_view');
  }

  if (page === 'training') {
    if (params.get('lead') === '1') {
      fbq('track', 'Lead');
      history.replaceState(null, '', location.pathname); // so a refresh does not count twice
    }
    LE.track('training');
    LE.stage('training_viewed');

    const booking = document.getElementById('booking');
    if (booking && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          LE.stage('booking_widget_viewed');
          io.disconnect();
        }
      }, { rootMargin: '0px 0px -30% 0px' }); // once the section's top passes 70% of the screen
      io.observe(booking);
    }
  }

  if (page === 'thanks') {
    if (LE.once('le_px_submitapp')) fbq('track', 'SubmitApplication');
    LE.track('thanks');
    LE.stage('thanks_viewed');
  }

  // Case studies link (training + thank-you): rendered only when CASES_URL is set
  document.querySelectorAll('[data-cases]').forEach((mount) => {
    if (!CONFIG.CASES_URL) { mount.remove(); return; }
    const p = document.createElement('p');
    p.className = 'mu cases';
    p.append('לא מוכנים לקבוע עכשיו? עוד ');
    const a = document.createElement('a');
    a.href = CONFIG.CASES_URL;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'case studies והמלצות';
    p.append(a, ' באתר.');
    mount.append(p);
    mount.hidden = false;
  });
})();

/* Videos: the landing's main video, the training video (Vimeo) and the explainer, each marked data-vid */
(function () {
  document.querySelectorAll('video[data-vid]').forEach((el) => {
    const key = el.dataset.vid;
    let last = null;
    el.addEventListener('play', () => { last = el.currentTime; LE.setPlaying(el, true); });
    ['pause', 'ended'].forEach((t) => el.addEventListener(t, () => LE.setPlaying(el, false)));
    el.addEventListener('seeked', () => { last = el.currentTime; });
    el.addEventListener('timeupdate', () => {
      if (!el.paused && !el.seeking) LE.video(key, last, el.currentTime, el.duration);
      last = el.currentTime;
    });
  });

  const frame = document.querySelector('iframe[data-vid]');
  if (!frame) return;
  const s = document.createElement('script');
  s.src = 'https://player.vimeo.com/api/player.js';
  s.async = true;
  s.onload = () => {
    const player = new window.Vimeo.Player(frame);
    const key = frame.dataset.vid;
    let last = null, on = false;
    player.on('play', (d) => { on = true; last = d.seconds; LE.setPlaying(frame, true); });
    ['pause', 'ended'].forEach((t) => player.on(t, () => { on = false; LE.setPlaying(frame, false); }));
    player.on('seeked', (d) => { last = d.seconds; });
    player.on('timeupdate', (d) => {
      if (on) LE.video(key, last, d.seconds, d.duration);
      last = d.seconds;
    });
  };
  document.head.append(s);
})();

/* Popup "בדיקת התאמה": opens from every #check link, closes on ✕, backdrop or Escape */
(function () {
  const modal = document.getElementById('check');
  if (!modal) return;
  const root = document.documentElement;

  function open() {
    modal.classList.add('open');
    root.classList.add('modal-open');
    modal.querySelector('.sheet').focus({ preventScroll: true });
  }

  function close() {
    modal.classList.remove('open');
    root.classList.remove('modal-open');
    if (location.hash === '#check') history.replaceState(null, '', location.pathname + location.search);
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('a[href="#check"]')) { e.preventDefault(); open(); return; }
    if (e.target === modal || e.target.closest('#check .x')) { e.preventDefault(); close(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) close();
  });
  if (location.hash === '#check') open();
})();

/* Lead form: three steps, then send to the webhook and move to the training page */
(function () {
  const form = document.getElementById('leadForm');
  if (!form) return;

  const steps = form.querySelectorAll('.step');
  const dots = form.querySelectorAll('.prog .d');
  const err = document.getElementById('formErr');
  let current = 1;

  function showError(msg) {
    err.textContent = msg || '';
    err.hidden = !msg;
  }

  function show(n) {
    current = n;
    steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
    dots.forEach((d) => d.classList.toggle('on', Number(d.dataset.step) <= n));
    showError('');
  }

  form.addEventListener('click', (e) => {
    // an answer click moves on to the next step (no second click needed)
    const opt = e.target.closest('.step[data-step="1"] .bo, .step[data-step="2"] .bo');
    if (opt) {
      const n = Number(opt.closest('.step').dataset.step);
      const input = document.getElementById(opt.getAttribute('for'));
      LE.stage('step' + n + '_answered', { answer: input ? input.value : '' });
      show(n + 1);
      return;
    }
    const back = e.target.closest('[data-back]');
    if (back) show(current - 1);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const picked = (name) => {
      const el = form.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : '';
    };
    LE.mark('form_submitted');
    const payload = Object.assign(LE.base('form_submitted'), {
      capital: picked('capital'),
      timing: picked('timing'),
      fullname: form.querySelector('[name=fullname]').value.trim(),
      phone: form.querySelector('[name=phone]').value.trim(),
      email: form.querySelector('[name=email]').value.trim(),
      consent: form.querySelector('[name=consent]').checked,
      submitted_at: new Date().toISOString(),
      pixel_id: CONFIG.PIXEL_ID,
    });

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await LE.post(payload);
      location.href = CONFIG.TRAINING_URL + '?lead=1';
    } catch (_) {
      btn.disabled = false;
      showError('לא הצלחנו לשלוח כרגע. נסו שוב.');
    }
  });

  show(1);
})();
