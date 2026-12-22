// Route "/apply" · one page, two steps.
// Step 1: three questions, one per screen (auto-advance 260ms, back, summary). The third answer sends the
//   application (backend "apply": stage qualified, Zapier + CAPI SubmitApplication with the same event id).
// Before step 2, a visitor we don't know (no lead id: came from the site, not from the ad funnel or a personal link) leaves
//   first name, last name, mobile, email and consent (Shmuel, 2026-12-22). They are saved with the visitor's history
//   whether or not a meeting is booked, and prefill the calendar. Everyone else goes straight to step 2.
// Step 2 (also apply?step=book): Zoom or office, one of the next 5 business days, a real free time from the
//   backend ("slots"), then "book", stage booked, then /thanks?type=…&start=…
//   Today (BOOK_IN_GHL_CALENDAR, Shmuel's decision) and without a scheduling API (error "no_api", or a local preview
//   without API_URL) the day/time picker is replaced by the GHL booking calendar for the chosen type, which
//   redirects to /thanks?type=…
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view as questionsView } from './views/apply-questions.view.js';
import { view as bookingView } from './views/apply-booking.view.js';
import { view as detailsView } from './views/apply-details.view.js';
import { validate, sendDetails } from './lead-form.js';
import { wireWhatsApp } from './signup.js';
import { businessDays, hhmm, WS } from './booking-time.js';

const B1 = '#2E59F4';
const BAD = '#F87171';
const ADVANCE_MS = 260;
const CAPITAL = 'יש 60 אלף פנויים';
const ERR = { name: 'צריך שם מלא', phone: 'מספר נייד ישראלי, 10 ספרות (05X)' };
const BOOK_TIMEOUT_MS = 30000;

// data/3-apply-questions.json
const Q = [
  { id: 'timing', short: 'מתי להתחיל', title: 'מתי היית רוצה שהנכס יתחיל לעבוד?', opts: ['כמה שיותר מהר', 'בשבועות הקרובים', 'בחודשים הקרובים', 'רק בודק'] },
  { id: 'sites', short: 'כמה נכסים', title: 'כמה נכסים מעניינים אותך?', opts: ['אתר אחד', '2 אתרים', '5 אתרים', 'עוד לא יודע'] },
  { id: 'focus', short: 'מה לבדוק', title: 'מה הכי חשוב לך לבדוק בפגישה?', opts: ['הבעלות והשליטה בנכס', 'המספרים האמיתיים', 'הצוות והתהליך', 'הסיכונים'] },
];
// data/4-apply-booking.json
const TYPES = [
  { key: 'zoom', title: 'שיחת היכרות בזום, ואחריה פגישה במשרד', sub: 'מתחילים מהבית. אם זה מתאים, קובעים פגישה ברעננה.' },
  { key: 'office', title: 'ישר לפגישה במשרד ברעננה', sub: 'פגישה של 90 דקות, התעשייה 15. רואים את הדשבורדים בלייב.' },
];

const hasDom = typeof window !== 'undefined';
const urlStep = () => (hasDom && new URLSearchParams(location.search).get('step') === 'book' ? 'book' : 'q');
// ?type=office|zoom (the site's chapter 02 buttons, 2026-12-16): the 3 questions come first as always, and step 2 opens
// with that meeting type already chosen (the visitor can still switch).
const urlType = () => { const k = hasDom ? new URLSearchParams(location.search).get('type') : ''; return TYPES.findIndex((x) => x.key === k); };
const reduceMotion = () => hasDom && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function knownLead() { const l = LE.lead(); return !!(l && l.name && l.phone); }

/** The step bar of a visitor of the site: the questions and then the details, or the details first when they were left on the
 *  home page. '' for an ad lead or a personal link: the ad funnel's own bar, with the training. */
function siteOrder() {
  if (!hasDom) return '';
  if (!LE.leadId()) return 'q';
  return (LE.lead() || {}).source === 'organic-site' ? 'd' : '';
}
function trackSteps(st, now) {
  if (!st.order) return null;
  const q = ['3 שאלות', now === 'details' || now === 'book', now === 'q'];
  const d = ['פרטים', !st.details, now === 'details'];
  return (st.order === 'q' ? [q, d] : [d, q]).concat([['פגישה', false, now === 'book']]);
}

function initialState() {
  return {
    step: urlStep(),
    q: 0,
    answers: [-1, -1, -1],
    days: businessDays(5),
    type: urlType(), // index in TYPES (-1: not chosen yet)
    day: -1, // index in days
    time: '', // ISO start of the chosen slot
    slots: {}, // { zoom|office: { status: 'loading' | 'ready' | 'error' | 'fallback', days: { 'YYYY-MM-DD': [ISO…] }, error } }
    noLead: !knownLead(),
    details: hasDom && !LE.leadId(), // the details form comes before the calendar
    order: siteOrder(),
    dErrors: {}, dConsent: false, dErrConsent: false, dSending: false,
    errors: {},
    booking: false,
    bookError: false,
  };
}

// Page-level (not visual) state.
let advanceTimer = null;
let bookingShown = false;
const BOOK_IN_GHL_CALENDAR = true;
let widgetScriptFor = ''; // the iframe id GHL's resize script was last loaded for
const widgetStamp = Date.now();

function field(id) {
  const el = hasDom && document.getElementById(id);
  return el ? String(el.value || '').trim() : '';
}

// ---------------------------------------------------------------- step 1 · questions

function pick(q, i) {
  const st = island.state;
  if (advanceTimer || st.q !== q) return; // one answer per screen; the selected state shows for 260ms
  const answers = st.answers.slice();
  answers[q] = i;
  island.set({ answers });
  LE.ev('quiz_' + Q[q].id, { value: Q[q].opts[i] });
  LE.visitStep('q', Q[q].short, Q[q].opts[i]);
  if (q === 2) submitApplication(answers);
  advanceTimer = setTimeout(() => {
    advanceTimer = null;
    if (island.state.q === q) island.set({ q: Math.min(3, q + 1) });
  }, ADVANCE_MS);
}

/** The application (once per lead; sent again only if the answers changed, with the same event id so Meta dedups). */
function submitApplication(answers) {
  const vals = answers.map((x, i) => (x >= 0 ? Q[i].opts[x] : ''));
  const key = 'applied_' + (LE.leadId() || LE.sid);
  const prev = LE.get(key);
  if (prev && prev.answers && prev.answers.join('|') === vals.join('|')) return;
  const eventId = (prev && prev.eventId) || LE.eventId();
  LE.set(key, { eventId, answers: vals });
  const l = LE.lead() || {};
  const u = LE.utm();
  const body = {
    lead_id: l.lead_id || LE.leadId(), name: l.name || '', phone: l.phone || '', email: l.email || '',
    timing: vals[0], sites: vals[1], focus: vals[2],
    watched: LE.videoMax('vsl') >= 90 ? 'עד הסוף' : 'חלקית',
    capital_bucket: l.capital_bucket || '',
    eventId, fbp: LE.fbp(), fbc: LE.fbc(), page: location.href, userAgent: navigator.userAgent,
    utm_source: u.utm_source || '', utm_medium: u.utm_medium || '', utm_campaign: u.utm_campaign || '',
    utm_content: u.utm_content || '', utm_term: u.utm_term || '',
  };
  LE.track('SubmitApplication', { capital: CAPITAL, timing: vals[0] }, eventId);
  LE.api('apply', body).catch(() => LE.beacon('apply', body));
}

function questionVals(st, set) {
  const q = Math.min(st.q, 2);
  const cur = Q[q];
  const opts = cur.opts.map((label, i) => {
    const on = st.answers[q] === i;
    return { label, pressed: String(on), border: on ? B1 : '#2E3A63', bg: on ? '#1E2C5C' : '#0F1426', ring: on ? '#4282FA' : '#3A4568', dot: on ? '#4282FA' : 'transparent', pick: () => pick(q, i) };
  });
  return {
    step: 'q',
    track: trackSteps(st, 'q'),
    asking: st.q < 3,
    done: st.q >= 3,
    qTag: 'שאלה ' + (q + 1) + ' מתוך 3',
    qPct: Math.round(((q + 1) / 3) * 100) + '%',
    qTitle: cur.title,
    opts,
    canBack: st.q > 0 && st.q < 3,
    back: () => {
      if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
      LE.ev('quiz_back', { from: Q[Math.min(island.state.q, 2)].id });
      set({ q: Math.max(0, island.state.q - 1) });
    },
    summary: Q.map((x, i) => ({ q: x.short, a: st.answers[i] >= 0 ? x.opts[st.answers[i]] : '' })),
    restart: () => set({ q: 0 }),
    toBook: (e) => { if (e && e.preventDefault) e.preventDefault(); enterBooking(true); },
  };
}

// ---------------------------------------------------------------- step 2 · meeting

const D_IDS = { First: 'd-first', Last: 'd-last', Phone: 'd-phone', Email: 'd-email' };
const DETAILS_WAIT_MS = 1500; // the calendar opens by then even if the backend is slow (the request goes on)

function submitDetails(e) {
  if (e && e.preventDefault) e.preventDefault();
  const st = island.state;
  if (st.dSending) return;
  const typed = {};
  Object.keys(D_IDS).forEach((k) => { typed[k] = field(D_IDS[k]); });
  const errors = validate(typed);
  const noConsent = !st.dConsent;
  if (Object.keys(errors).length || noConsent) {
    const wrong = Object.keys(errors).concat(noConsent ? ['consent'] : []).join(',');
    LE.ev('form_error', { page: 'apply', form: 'details', fields: wrong });
    LE.visitStep('f', 'apply', wrong);
    island.set({ dErrors: errors, dErrConsent: noConsent });
    const first = document.getElementById(D_IDS[Object.keys(D_IDS).find((k) => errors[k])]);
    if (first) first.focus();
    return;
  }
  // the answers: from this page, else the last ones in this browser (step 2 opened directly)
  const applied = LE.get('applied_' + LE.sid) || {};
  const ans = st.answers.every((x) => x >= 0) ? st.answers.map((x, i) => Q[i].opts[x]) : (applied.answers || []);
  island.set({ dSending: true, dErrors: {}, dErrConsent: false });
  const { leadId, sent } = sendDetails(typed, 'apply', { timing: ans[0] || '', sites: ans[1] || '', focus: ans[2] || '', watched: LE.videoMax('vsl') >= 90 ? 'עד הסוף' : 'חלקית' });
  if (applied.answers) LE.set('applied_' + leadId, applied); // the same application, now with a name
  let open = false;
  const next = () => {
    if (open) return;
    open = true;
    island.set({ details: false, dSending: false, noLead: false });
    window.scrollTo(0, 0);
    onBookingShown();
  };
  // Saved, refused or slow: the visitor always reaches the calendar, which asks for the details again.
  sent.then(next, next);
  setTimeout(next, DETAILS_WAIT_MS);
}

function detailsVals(st, set) {
  const er = st.dErrors || {};
  const v = { step: 'details', track: trackSteps(st, 'details'), submit: submitDetails, consent: !!st.dConsent, errConsent: !!st.dErrConsent, sending: !!st.dSending, busy: String(!!st.dSending), op: st.dSending ? '0.85' : '1', label: st.dSending ? 'שולח…' : 'המשך לבחירת מועד' };
  v.toggleConsent = () => set({ dConsent: !island.state.dConsent, dErrConsent: false });
  Object.keys(D_IDS).forEach((k) => {
    v['err' + k] = !!er[k];
    v['errText' + k] = er[k] || '';
    v['border' + k] = er[k] ? BAD : '#2E3A63';
    v['clear' + k] = () => { const cur = island.state.dErrors || {}; if (cur[k]) { const n = Object.assign({}, cur); delete n[k]; set({ dErrors: n }); } };
  });
  return v;
}

function enterBooking(push) {
  if (push && window.history && history.pushState) {
    const p = new URLSearchParams(location.search);
    p.set('step', 'book');
    history.pushState({ step: 'book' }, '', 'apply?' + p.toString());
  }
  island.set({ step: 'book' });
  window.scrollTo(0, 0);
  onBookingShown();
}

function onBookingShown() {
  if (bookingShown || island.state.details) return;
  bookingShown = true;
  LE.stage('scheduling_started');
  LE.ev('scheduling_started');
}

function setSlots(key, val) {
  island.set((s) => ({ slots: Object.assign({}, s.slots, { [key]: val }) }));
}

/** Free start times for the 5 days shown, one request per meeting type (cached). */
function loadSlots(key, force) {
  // Shmuel's decision (2026-12-02): booking happens in GHL's own calendars. After the type step the matching GHL
  // calendar opens; the designed day/time picker on the scheduling API stays off (set to false to turn it on).
  if (BOOK_IN_GHL_CALENDAR) { setSlots(key, { status: 'fallback' }); return; }
  const cur = island.state.slots[key];
  if (!force && cur && cur.status !== 'error') return;
  setSlots(key, { status: 'loading' });
  const days = island.state.days;
  const fail = (error) => {
    setSlots(key, { status: 'error', error });
    LE.ev('booking_error', { error: 'slots_' + error, type: key });
  };
  LE.api('slots', { type: key, from: days[0].iso, to: days[days.length - 1].iso })
    .then((r) => {
      if (r && r.ok) setSlots(key, { status: 'ready', days: r.days || {} });
      else if (r && (r.offline || r.error === 'no_api')) setSlots(key, { status: 'fallback' });
      else fail((r && r.error) || 'unknown');
    })
    .catch(() => fail('network'));
}

function pickType(i) {
  const st = island.state;
  if (st.booking) return;
  if (st.type !== i) { LE.ev('meeting_type_' + TYPES[i].key); LE.visitStep('q', 'איך נפגשים', TYPES[i].key === 'zoom' ? 'שיחה בזום' : 'פגישה במשרד'); }
  island.set({ type: i, time: st.type === i ? st.time : '', bookError: false });
  loadSlots(TYPES[i].key);
}

function pickDay(i) {
  const st = island.state;
  if (st.booking) return;
  island.set({ day: i, time: st.day === i ? st.time : '', bookError: false });
  if (st.type >= 0) loadSlots(TYPES[st.type].key);
}

function pickTime(iso) {
  if (island.state.booking) return;
  island.set({ time: iso, bookError: false });
  // as in the motion reference: bring the confirm button into view once a time is chosen
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const b = document.getElementById('b-confirm');
    if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
  }));
}

/** The chosen day's free times, sorted. */
function slotList(st) {
  if (st.type < 0 || st.day < 0) return null;
  const cur = st.slots[TYPES[st.type].key];
  const day = st.days[st.day];
  if (!cur || cur.status !== 'ready' || !day) return null;
  return ((cur.days || {})[day.iso] || []).slice().sort((x, y) => new Date(x) - new Date(y));
}

function confirm() {
  const st = island.state;
  const list = slotList(st);
  if (st.booking || !list || list.indexOf(st.time) < 0) return;
  let l = LE.lead() || {};
  if (st.noLead) {
    const name = field('b-name');
    const raw = field('b-phone');
    const phone = LE.normPhone(raw);
    const errors = {};
    if (name.length < 2) errors.name = ERR.name;
    if (!phone) errors.phone = ERR.phone;
    if (Object.keys(errors).length) {
      LE.ev('form_error', { page: 'apply', fields: Object.keys(errors).join(',') });
      island.set({ errors });
      return;
    }
    const lid = LE.leadId() || LE.uuid();
    l = Object.assign({}, l, { lead_id: lid, name, phone, phoneRaw: raw });
    LE.set('lead', l);
    LE.set('lid', lid);
  }
  island.set({ booking: true, bookError: false, errors: {} });
  const type = TYPES[st.type].key;
  const start = st.time;
  const eventId = LE.eventId();
  // the answers: from this page, else from the last application in this browser (step 2 opened directly)
  const applied = LE.get('applied_' + l.lead_id) || LE.get('applied_' + LE.sid) || {};
  const ans = st.answers.every((x) => x >= 0) ? st.answers.map((x, i) => Q[i].opts[x]) : (applied.answers || []);
  const body = {
    type, start, lead_id: l.lead_id || LE.leadId(), name: l.name || '', phone: l.phone || '', email: l.email || '',
    eventId, fbp: LE.fbp(), fbc: LE.fbc(), page: location.href,
    timing: ans[0] || '', sites: ans[1] || '', focus: ans[2] || '',
  };
  const timeout = new Promise((r) => setTimeout(() => r({ ok: false, error: 'timeout' }), BOOK_TIMEOUT_MS));
  Promise.race([LE.api('book', body), timeout])
    .then((r) => {
      if (r && r.ok) {
        const at = r.start || start;
        LE.stage('booked', { meeting_type: type, meeting_start: at });
        LE.set('sched', { eventId, type, start: at, appointment_id: r.appointment_id || '' });
        location.href = 'thanks?type=' + type + '&start=' + encodeURIComponent(at);
        return;
      }
      bookFailed((r && (r.offline ? 'offline' : r.error)) || 'unknown', type);
    })
    .catch(() => bookFailed('network', type));
}

function bookFailed(error, type) {
  island.set({ booking: false, bookError: true });
  LE.ev('booking_error', { error, type });
  if (error === 'slot_taken') { island.set({ time: '' }); loadSlots(type, true); }
}

/** The GHL booking widget for a type, prefilled with what we know (fallback without the scheduling API). */
function widgetHtml(key, typed) {
  const id = key === 'zoom' ? LE.C.GHL_CAL_ZOOM_ID : LE.C.GHL_CAL_OFFICE_ID;
  const l = Object.assign({}, LE.lead() || {}, typed);
  const parts = String(l.name || '').trim().split(/\s+/).filter(Boolean);
  const p = new URLSearchParams();
  if (parts[0]) p.set('first_name', parts[0]);
  if (parts.length > 1) p.set('last_name', parts.slice(1).join(' '));
  if (l.email) p.set('email', l.email);
  if (l.phone) p.set('phone', l.phone);
  const src = 'https://api.leadconnectorhq.com/widget/booking/' + id + (p.toString() ? '?' + p.toString() : '');
  const title = (TYPES.find((x) => x.key === key) || TYPES[1]).title;
  return '<iframe src="' + esc(src) + '" allow="payment" title="' + esc(title) + '" style="width:100%;height:820px;border:none;overflow:hidden" scrolling="no" id="' + esc(id + '_' + widgetStamp) + '" data-keep></iframe>';
}

// GHL's form_embed.js sizes only the iframes that exist when it runs. Switching Zoom <-> office swaps the iframe,
// so the script is loaded again for each new iframe (otherwise the new calendar stays ~150px tall and looks cut).
function loadWidgetScript() {
  if (!hasDom) return;
  const f = document.querySelector('iframe[src^="https://api.leadconnectorhq.com/widget/booking/"]');
  if (!f || widgetScriptFor === f.id) return;
  widgetScriptFor = f.id;
  document.querySelectorAll('script[data-ghl-embed]').forEach((x) => x.remove());
  const s = document.createElement('script');
  s.src = 'https://link.msgsndr.com/js/form_embed.js?t=' + Date.now();
  s.type = 'text/javascript';
  s.setAttribute('data-ghl-embed', '1');
  document.body.appendChild(s);
}

function bookingVals(st, set) {
  const office = st.type !== 0;
  const typeKey = st.type >= 0 ? TYPES[st.type].key : '';
  const cur = typeKey ? st.slots[typeKey] : null;
  const status = cur ? cur.status : '';
  const fallback = status === 'fallback';
  const both = st.type >= 0 && st.day >= 0;
  const list = slotList(st);
  const slotsLoading = both && status === 'loading';
  const noSlots = !!list && list.length === 0;
  const slotsReady = !!list && list.length > 0;
  const ready = slotsReady && list.indexOf(st.time) >= 0;
  const er = st.errors || {};
  const clear = (k) => () => { const e = island.state.errors || {}; if (e[k]) { const n = Object.assign({}, e); delete n[k]; set({ errors: n }); } };
  const typed = st.noLead ? { name: field('b-name'), phone: LE.normPhone(field('b-phone')) || '' } : {};
  if (!typed.name) delete typed.name;
  if (!typed.phone) delete typed.phone;
  return {
    step: 'book',
    track: trackSteps(st, 'book'),
    picking: true,
    confirmed: false,
    wa: LE.whatsappUrl(),
    noLead: !!st.noLead && !fallback,
    errName: !!er.name, errNameText: er.name || '', nameBorder: er.name ? BAD : '#2E3A63', clearName: clear('name'),
    errPhone: !!er.phone, errPhoneText: er.phone || '', phoneBorder: er.phone ? BAD : '#2E3A63', clearPhone: clear('phone'),
    types: TYPES.map((x, i) => {
      const on = st.type === i;
      return { title: x.title, sub: x.sub, pressed: String(on), border: on ? B1 : '#2E3A63', bg: on ? '#1E2C5C' : '#0F1426', ring: on ? '#4282FA' : '#3A4568', dot: on ? '#4282FA' : 'transparent', pick: () => pickType(i) };
    }),
    days: st.days.map((x, i) => {
      const on = st.day === i;
      return { wd: 'יום ' + WS[x.w], date: x.day + '.' + x.month, pressed: String(on), border: on ? B1 : '#2E3A63', bg: on ? B1 : '#0F1426', sub: on ? '#DCE4FF' : '#8D97B5', pick: () => pickDay(i) };
    }),
    times: (list || []).map((iso) => {
      const on = st.time === iso;
      return { label: hhmm(iso), pressed: String(on), border: on ? B1 : '#2E3A63', bg: on ? B1 : '#0F1426', pick: () => pickTime(iso) };
    }),
    fallback,
    fallbackKey: typeKey,
    widgetHtml: fallback ? widgetHtml(typeKey, typed) : '',
    slotsIdle: !slotsLoading && !noSlots && !slotsReady,
    slotsLoading,
    noSlots,
    slotsReady,
    confirm,
    confirmDisabled: String(!ready),
    confirmOp: ready ? '1' : '0.45',
    confirmLabel: st.booking ? (office ? 'קובעים את הפגישה…' : 'קובעים את השיחה…') : (ready ? (office ? 'קביעת הפגישה' : 'קביעת השיחה') : 'בחר סוג, יום ושעה'),
    booking: !!st.booking,
    bookError: !!st.bookError || status === 'error',
  };
}

// ---------------------------------------------------------------- island

export const island = {
  state: initialState(),
  vals: (st, set) => (st.step === 'book' ? (st.details ? detailsVals(st, set) : bookingVals(st, set)) : questionVals(st, set)),
  view: (v, h, t, a) => (v.step === 'details' ? detailsView(v, h, t, a) : v.step === 'book' ? bookingView(v, h, t, a) : questionsView(v, h, t, a)),
  didRender: () => {
    // the GHL widget script, once, after its iframe exists
    if (document.querySelector('iframe[src^="https://api.leadconnectorhq.com/widget/booking/"]')) loadWidgetScript();
    // no-lead fields: prefill what we already know; Enter books
    ['b-name', 'b-phone'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.__wired) return;
      el.__wired = true;
      const l = LE.lead() || {};
      if (!el.value) el.value = id === 'b-name' ? (l.name || '') : (l.phoneRaw || '');
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const b = document.getElementById('b-confirm');
        if (b) b.click();
      });
    });
  },
};

if (typeof window !== 'undefined') {
  const root = document.getElementById('app');
  mount(root, island);
  if (island.state.type >= 0) loadSlots(TYPES[island.state.type].key); // a type from the link: its calendar is ready at step 2
  document.documentElement.classList.remove('le-wait');
  wireWhatsApp(root, () => 'whatsapp-before-booking', 'apply');
  LE.startPage('view_apply');
  if (island.state.step === 'book') onBookingShown();
  else LE.stage('apply_started');
  window.addEventListener('popstate', () => {
    const step = urlStep();
    island.set({ step });
    window.scrollTo(0, 0);
    if (step === 'book') onBookingShown();
    else LE.stage('apply_started');
  });
  window.__le = island; // screenshot/test hook: __le.set({...}) then __le.render()
}
