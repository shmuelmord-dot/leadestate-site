/* LeadEstate · ad landing funnel: config, Meta Pixel, lead_id stage tracking, popup form → webhook */

// Local preview (localhost): webhook calls go to the preview server and nothing is sent to Meta.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const CONFIG = {
  PIXEL_ID: '1091354160584773',
  WEBHOOK_URL: LOCAL ? '/__hook' : 'https://hooks.zapier.com/hooks/catch/16015214/4rx3jnz/',
  TRAINING_URL: '/VSL/training',
  THANKYOU_URL: '/VSL/thank-you',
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

/* lead_id: one per visitor, kept in sessionStorage, sent with every event */
const LE = (function () {
  const ID_KEY = 'le_lead_id';
  const SENT_KEY = 'le_stages_sent';
  let memId = null;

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

  function base(stage) {
    return { lead_id: leadId(), stage: stage, page: location.href, timestamp: new Date().toISOString() };
  }

  // A stage is sent once per visitor, so the sheet's "last stage" never moves backwards.
  function stage(name, extra) {
    if (!LOCAL && !CONFIG.STAGES_LIVE) return;
    const sent = store((s) => JSON.parse(s.getItem(SENT_KEY) || '[]')) || [];
    if (sent.indexOf(name) !== -1) return;
    sent.push(name);
    store((s) => s.setItem(SENT_KEY, JSON.stringify(sent)));
    post(Object.assign(base(name), extra || {})).catch(() => {});
  }

  function once(key) {
    if (store((s) => s.getItem(key))) return false;
    store((s) => s.setItem(key, '1'));
    return true;
  }

  return { leadId, stage, base, post, once };
})();

/* Page events */
(function () {
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);

  LE.leadId();

  if (page === 'landing') {
    fbq('track', 'ViewContent');
    LE.stage('landing_view');
  }

  if (page === 'training') {
    if (params.get('lead') === '1') {
      fbq('track', 'Lead');
      history.replaceState(null, '', location.pathname); // so a refresh does not count twice
    }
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
