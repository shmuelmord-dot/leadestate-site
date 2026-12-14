// The sign-up form + explainer video, shared by / and /info.
// Step 1: capital (4 options; the first shows the low-capital message + WhatsApp to Gil and does not advance).
// Step 2: name, Israeli mobile, email, consent (unchecked by default; the CTA stays disabled until checked).
// Submit: lead_id (UUID v4) -> Lead pixel (browser, eventID) -> backend "lead" (signed_up, Zapier + Sheet + CAPI
// with the same event_id) -> /training?lid=…
import * as LE from '../js/le.js';

export const CAPITAL = ['פחות מ-60 אלף ₪', '60–100 אלף ₪', '100–200 אלף ₪', 'מעל 200 אלף ₪'];
const BUCKET = ['lt60', '60_100', '100_200', 'gt200'];
const ERR = { name: 'צריך שם מלא', phone: 'מספר נייד ישראלי, 10 ספרות (05X)', email: 'כתובת אימייל לא תקינה' };
const BAD = '#F87171';
const B1 = '#2E59F4';

export function signupState() {
  return { capital: -1, details: false, consent: false, errors: {}, submitting: false, playing: false };
}

function field(id) {
  const el = typeof document !== 'undefined' && document.getElementById(id);
  return el ? String(el.value || '').trim() : '';
}

function validate() {
  const errors = {};
  if (field('lp-name').length < 2) errors.name = ERR.name;
  if (!LE.normPhone(field('lp-phone'))) errors.phone = ERR.phone;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field('lp-email'))) errors.email = ERR.email;
  return errors;
}

/** Sends the sign-up, then moves to /training. opts: {contentName, page}. */
async function submit(st, set, opts) {
  const leadId = LE.uuid();
  const lead = {
    lead_id: leadId,
    name: field('lp-name'),
    phone: LE.normPhone(field('lp-phone')),
    phoneRaw: field('lp-phone'),
    email: field('lp-email'),
    consent: true,
    capital_bucket: CAPITAL[st.capital],
  };
  LE.set('lead', lead);
  LE.set('lid', leadId);
  const id = LE.eventId();
  LE.track('Lead', { content_name: opts.contentName }, id);
  const u = LE.utm();
  const body = {
    stage: 'signed_up', lead_id: leadId, name: lead.name, phone: lead.phone, email: lead.email, consent: true,
    capital_bucket: lead.capital_bucket, content_name: opts.contentName,
    utm_source: u.utm_source || '', utm_medium: u.utm_medium || '', utm_campaign: u.utm_campaign || '',
    utm_content: u.utm_content || '', utm_term: u.utm_term || '', fbclid: u.fbclid || '',
    fbp: LE.fbp(), fbc: LE.fbc(), eventId: id, page: location.href, userAgent: navigator.userAgent,
  };
  const done = LE.get('stages_' + leadId) || {};
  done.signed_up = new Date().toISOString();
  LE.set('stages_' + leadId, done);
  // Wait for the backend up to 2.5s so the lead is safe, then move on regardless (the beacon is the fallback).
  // The fallback beacon only fires for a real network failure while still on the page; once we navigate,
  // an aborted request must not be re-sent (the server already has it, and a second send would reach Zapier twice).
  let leaving = false;
  const sent = LE.api('lead', body).catch(() => { if (!leaving) LE.beacon('lead', body); });
  await Promise.race([sent, new Promise((r) => setTimeout(r, 1500))]); // keepalive: the request finishes after we leave
  leaving = true;
  location.href = 'training?lid=' + encodeURIComponent(leadId);
}

/** Display values for the form + explainer. opts: {contentName, page}. */
export function signupVals(st, set, opts, isl) {
  const er = st.errors || {};
  const clear = (k) => () => { if (er[k]) { const n = Object.assign({}, er); delete n[k]; set({ errors: n }); } };
  const capOpts = CAPITAL.map((label, i) => ({
    label,
    pressed: String(st.capital === i),
    border: st.capital === i ? B1 : '#2E3A63',
    bg: st.capital === i ? B1 : '#0F1426',
    pick: () => {
      LE.ev('form_capital_' + BUCKET[i], { page: opts.page });
      if (i === 0) { LE.ev('form_low_capital', { page: opts.page }); LE.track('NotQualified', { capital: BUCKET[i] }); }
      set({ capital: i, details: i > 0 });
    },
  }));
  return {
    wa: LE.whatsappUrl(),
    capOpts,
    showCapital: !st.details,
    showDetails: !!st.details,
    lowCap: st.capital === 0,
    backCap: () => set({ details: false, errors: {} }),
    stepTag: st.details ? 'שלב 2 מתוך 2' : 'שלב 1 מתוך 2',
    consent: !!st.consent,
    toggleConsent: () => set({ consent: !st.consent }),
    ctaOp: st.consent ? (st.submitting ? '0.85' : '1') : '0.45',
    ctaEvents: st.consent ? 'auto' : 'none',
    ctaDisabled: String(!st.consent || !!st.submitting),
    ctaLabel: st.submitting ? 'שולח…' : 'לצפייה בהדרכה',
    submitting: !!st.submitting,
    submitClick: (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!st.consent || st.submitting) return;
      const errors = validate();
      if (Object.keys(errors).length) { LE.ev('form_error', { page: opts.page, fields: Object.keys(errors).join(',') }); set({ errors }); return; }
      set({ errors: {}, submitting: true });
      submit(st, set, opts);
    },
    errName: !!er.name, errNameText: er.name || '', nameBorder: er.name ? BAD : '#2E3A63',
    errPhone: !!er.phone, errPhoneText: er.phone || '', phoneBorder: er.phone ? BAD : '#2E3A63',
    errEmail: !!er.email, errEmailText: er.email || '', emailBorder: er.email ? BAD : '#2E3A63',
    clearName: clear('name'), clearPhone: clear('phone'), clearEmail: clear('email'),
    playing: !!st.playing,
    notPlaying: !st.playing,
    playExplainer: () => { LE.ev('explainer_play', { page: opts.page }); set({ playing: true }); playExplainerNow(isl); },
    explainerHtml: explainerHtml(),
  };
}

// The explainer file, re-encoded 2026-12-14 (peaks capped, a keyframe every 2s): phones get 540×960 (11.8 MB, plays
// without stopping on a 1.6 Mbps link), wider screens 720×1280. Picked once at load, so a render never swaps the src
// under a playing video.
const EXPLAINER_SRC = 'assets/video/' + (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 1023px)').matches ? 'le-explainer-540.mp4' : 'le-explainer-720-v2.mp4');

// No autoplay attribute: the island renders into a detached copy first, and with autoplay each copy started its own
// download of the whole file (17 parallel downloads in 20s on a phone, measured 2026-12-14). The tap starts it instead.
export function explainerHtml() {
  const id = LE.C.EXPLAINER_VIMEO_ID;
  const style = 'position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; background: #000000; border: 0';
  if (id) {
    return '<iframe id="explainer-player" src="https://player.vimeo.com/video/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1&title=0&byline=0&portrait=0&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="ההסבר" style="' + style + '"></iframe>';
  }
  return '<video id="explainer-player" src="' + EXPLAINER_SRC + '" poster="assets/video/le-explainer-poster.webp" controls playsinline preload="none" style="' + style + '"></video>';
}

/** Start tracking the explainer once its player exists (after play). */
export function trackExplainer(opts) {
  const p = document.getElementById('explainer-player');
  if (p && !p.__tracked) {
    p.__tracked = true;
    if (p.tagName === 'IFRAME') LE.trackVimeo(p, 'explainer');
    else LE.trackVideoEl(p, 'explainer');
  }
}

/** After each render: start tracking the explainer once the player exists; Enter in a field submits. */
export function signupDidRender(island, opts) {
  trackExplainer(opts);
  ['lp-name', 'lp-phone', 'lp-email'].forEach((fid) => {
    const el = document.getElementById(fid);
    if (el && !el.__enter) {
      el.__enter = true;
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const cta = el.closest('#form').querySelector('[aria-disabled]');
        if (cta) cta.click();
      });
    }
  });
}

/** The self-hosted explainer starts inside the tap itself: iPhone plays sound only from the tap, not from autoplay. */
export function playExplainerNow(isl) {
  if (LE.C.EXPLAINER_VIMEO_ID || !isl || !isl.render) return;
  isl.render();
  const v = document.getElementById('explainer-player');
  if (v && v.play) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
}

/** WhatsApp clicks anywhere in the island: event + pixel Contact with the right content_name. */
export function wireWhatsApp(root, contentNameFor, page) {
  root.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (a) LE.whatsappClick(contentNameFor(a), page);
  });
}
