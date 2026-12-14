// The training sections 01–12, shared by /training and /info.
// State + display values for every interactive part (build-the-asset + hold-to-sign, exclusive tabs,
// slide-to-pay, crash test, demo dashboard, timeline scrubber, due-diligence checklist, tiers +
// fit check, FAQ), their timers, and the ix_* engagement events (INTEGRATIONS §4).
// Values and timings follow data/2-training.json and the approved motion videos.
// Demo-only content (the sample site, ranks and tenant card in 01, the dashboard feed in 06) is never
// wired to real data.
import * as LE from '../js/le.js';

const B1 = '#2E59F4';
const B2 = '#4282FA';

// ---- data (data/2-training.json) ----
const TRADES = [['אינסטלציה', 'Plumbing', 'plumbing'], ['גגות', 'Roofing', 'roofing'], ['מיזוג אוויר', 'HVAC', 'hvac'], ['הדברה', 'Pest Control', 'pestcontrol']];
const CITIES = [['דאלאס', 'Dallas', 'dallas'], ['יוסטון', 'Houston', 'houston'], ['פיניקס', 'Phoenix', 'phoenix'], ['אטלנטה', 'Atlanta', 'atlanta']];
const HE_IN = ['בדאלאס', 'ביוסטון', 'בפיניקס', 'באטלנטה'];
export const STAGES = [
  { title: 'האתר', chip: 'כ-30 יום', team: false, text: 'דומיין, טלפון, LLC וחשבון Stripe, הכול על שמך. זה החלק הקל: אתר עם דומיין, לבד, שווה מעט.', cap: 'האתר מוכן. זה החלק הקל. עכשיו מתחילה העבודה האמיתית.' },
  { title: 'הקידום', chip: 'צוות 10+', team: true, text: 'כאן רוב העבודה: מאמרים, קישורים, SEO ו-GEO. מעל 10 אנשי קידום אורגני עובדים על האתר כל חודש, כדי שמי שמחפש בגוגל ובמנועי AI ימצא אותו ויתקשר.', cap: 'צוות הקידום עובד על האתר כל חודש, עד שמי שמחפש מוצא אותו ומתקשר.' },
  { title: 'השוכר', chip: 'צוות 20+', team: true, text: 'מעל 20 אנשים מאתרים עסקים מקומיים שרוצים את הפניות וסוגרים איתם. אתה מאשר כל שוכר.', cap: 'צוות של מעל 20 אנשים מאתר עסק מקומי שרוצה את הפניות. אתה מאשר כל שוכר.' },
  { title: 'הכסף', chip: 'כל חודש', team: false, text: 'השוכר משלם לחשבון ה-Stripe של ה-LLC שלך. הרווח הנקי מתחלק 60/40 כל חודש, לכל חיי הנכס.', cap: 'השוכר משלם לחשבון שלך, והרווח הנקי מתחלק 60/40 כל חודש.' },
];
const BUILD_MS = { seo: 1800, tenant: 4800, money: 7600, deed: 9600, rank: [800, 1700] };
const RANKS = ['#38', '#14', '#3'];
const RANK_MONTHS = ['חודש 1', 'חודש 3', 'חודש 6'];
const HOLD_TICK_MS = 35; // +5% per tick: 700ms to sign
export const FLOW = [['השוכר משלם שכירות', 'עסק מקומי בארה״ב, שאתה אישרת.'], ['לחשבון ה-Stripe של ה-LLC שלך', 'החברה האמריקאית רשומה על שמך.'], ['יורדות העלויות הישירות', 'אחסון, טלפון ותחזוקה.'], ['הרווח הנקי מתחלק', 'בפיצול אוטומטי, כתשלום על העבודה של כל הצוותים מקצה לקצה.']];
const PAY_THRESHOLD = 94;
const PAY_STEP_MS = 700;
const BOARD = [['האתר', 'שלך · בקידום שוטף'], ['הלידים', 'מגיעים ונרשמים בדשבורד'], ['השוכר', 'משלם שכירות לחשבון שלך'], ['המפעיל', 'LeadEstate']];
const SCEN = {
  base: { label: 'הכול עובד', over: {}, text: 'ככה נראה נכס שעובד. בחר תרחיש וראה מה נשאר יציב.' },
  early: { label: 'אין הכנסה בהתחלה', over: { 1: 'עוד לא. קידום אורגני לוקח זמן', 2: 'עדיין אין' }, text: 'בחודשים הראשונים אין הכנסה, וזה צפוי: כ-30 יום מאישור השוק עד שהאתר באוויר, וכשנה עד שוכר קבוע.' },
  tenant: { label: 'השוכר עוזב', over: { 1: 'ממשיכים להגיע, ונמכרים אחד אחד', 2: 'עזב. מוצאים את הבא' }, text: 'האתר נשאר שלך, וגם הלידים ממשיכים להגיע. מוצאים את השוכר הבא, ובינתיים הלידים נמכרים אחד אחד.' },
  ai: { label: 'גוגל או AI משנים את החיפוש', over: { 0: 'שלך · עובדים עליו כל חודש, בגוגל ובמנועי AI', 1: 'עוקבים מאיפה מגיעה כל שיחה' }, text: 'בגלל זה הקידום לא נגמר: עובדים על האתר כל חודש, גם בגוגל וגם במנועי AI. AI לא יתקין מזגן, אבל הדרך שבה מוצאים בעל מקצוע משתנה, ולכן עוקבים מאיפה מגיעה כל שיחה.' },
  stop: { label: 'החברה מפסיקה לפעול', over: { 0: 'שלך, עם כל הגישות והגיבוי', 3: 'לפי מה שקבוע בחוזה' }, text: 'הנכס רשום על שמך ולא תלוי בנו כדי להתקיים. אתה מחזיק ״תיק נכס״ עם כל הגישות, גיבוי מלא של האתר והחוזה עם השוכר, ומה קורה עם התפעול קבוע בחוזה.' },
};
const SHAKE_MS = 560;
const FILE_ITEMS = [['כל הגישות', 'דומיין, אחסון, הטלפון ואנליטיקס.'], ['גיבוי מלא של האתר', 'עותק שלם, אצלך.'], ['החוזה עם השוכר', 'ההסכם שלפיו הוא משלם על הפניות.'], ['כל הנתונים', 'שיחות, לידים וחשבוניות, בדשבורד ובדוחות.']];
const DASH_MS = 2600;
const DASH_ROWS = 5;
const DASH_ORDER = ['call', 'form', 'call', 'spam', 'call', 'form'];
const FLASH_MS = 350;
// 07 · the asset built in 5 stages (reference/timeline-logic.js). H = the 5×5 pixel house: each cell lights at its stage.
const TL = [
  { name: 'אישור השוק', short: 'השוק', when: 'יום 0', text: 'אישור השוק אחרי מחקר, ומתחילים לבנות.', inc: 'עוד אין הכנסה', incC: '#8D97B5', lane: '#3A4670' },
  { name: 'האתר באוויר', short: 'האתר', when: 'כ-30 יום מאישור השוק', text: 'האתר באוויר, כ-30 יום מאישור השוק. מתחיל הקידום.', inc: 'עוד אין הכנסה', incC: '#8D97B5', lane: '#3A4670' },
  { name: 'קידום אורגני', short: 'קידום', when: 'כל חודש, בלי תאריך סיום', text: 'קידום: מאמרים, קישורים, SEO ו-GEO. כאן רוב העבודה, ועדיין אין הכנסה, וזה צפוי.', inc: 'עוד אין הכנסה, וזה צפוי', incC: '#8D97B5', lane: '#3A4670' },
  { name: 'לידים אחד אחד', short: 'לידים', when: 'בדרך לשוכר קבוע', text: 'הקידום ממשיך כל חודש. עד שהאתר מגיע לכמות לידים של שוכר קבוע, הלידים נמכרים אחד אחד.', inc: 'הלידים נמכרים אחד אחד', incC: '#4282FA', lane: B1 },
  { name: 'שוכר קבוע', short: 'שוכר', when: 'כשנה', text: 'כשנה עד שוכר קבוע. מכאן הרווח הנקי מתחלק 60/40 כל חודש, והקידום ממשיך בלי תאריך סיום.', inc: 'הרווח הנקי מתחלק 60/40 כל חודש', incC: '#4ADE80', lane: '#4ADE80' },
];
const TL_HOUSE = [[0, 0, 5, 0, 0], [0, 4, 4, 4, 0], [3, 3, 3, 3, 3], [0, 2, 2, 2, 0], [0, 1, 0, 1, 0]];
const COST_ENGINE = ['צוות של מעל 10 אנשי קידום אורגני, שמביאים את האתר למקומות הראשונים בגוגל ובמנועי AI, בלי תאריך סיום', 'צוות של מעל 20 אנשים שמאתרים שוכרים, סוגרים איתם ומטפלים בפניות', 'רשת קשרים עם בעלי עסקים בארה״ב, במגוון רחב של תחומים'];
export const COST_BASE = ['מחקר שוק לבחירת עיר ותחום', 'בניית האתר ותוכן', 'דומיין וטלפון על שמך', 'פתיחת LLC וחשבון Stripe על שמך', 'תפעול שוטף לאורך כל חיי הנכס'];
const TIERS = [{ label: 'אתר אחד', sites: 1, you: 59400, ours: 6600, sub: 'עיר אחת ותחום אחד · תשלום אחד בחתימה' }, { label: '2 אתרים', sites: 2, you: 99000, ours: 11000, sub: 'עלות הקמה של ₪55,000 לאתר · תשלום אחד בחתימה' }, { label: '5 אתרים', sites: 5, you: 198000, ours: 22000, sub: 'עלות הקמה של ₪44,000 לאתר · תשלום אחד בחתימה' }];
export const DD = [['על שם מי הנכס?', 'על שמך', 'דומיין, טלפון, LLC וחשבון Stripe, הכול על שמך. ואתה מאשר כל שוכר.'], ['לאן נכנס הכסף?', 'לחשבון שלך', 'השוכר משלם לחשבון ה-Stripe של ה-LLC שלך. הרווח הנקי מתחלק 60/40 כל חודש בפיצול אוטומטי, וכל דולר מופיע בדשבורד.'], ['מבטיחים לך תשואה?', 'לא', 'לא. אין התחייבות לתשואה, אפשר להפסיד את כל הסכום, והתרחישים הם הנחות מודל. מה שכן: נתונים אמיתיים בדשבורד, ו-10% מעלות ההקמה שיוצאים מהכסף שלנו.'], ['החברה שמה כסף משלה?', 'כן · 10%', 'כן. 10% מעלות ההקמה של כל נכס יוצאים מהכסף שלנו. באתר אחד: ₪6,600 מתוך ₪66,000.'], ['מה קורה אם החברה מפסיקה לפעול?', 'תיק נכס', 'הנכס רשום על שמך, ואתה מחזיק תיק נכס: כל הגישות, גיבוי מלא של האתר והחוזה עם השוכר. מה קורה עם התפעול קבוע בחוזה, ומקבלים אותו בכתב אחרי הפגישה.'], ['אפשר לראות את הפעילות לפני שמשלמים?', 'כן · ברעננה', 'כן. במשרד שלנו ברעננה, התעשייה 15, רואים את הדשבורדים האמיתיים בלייב.']];
const FIT = [['אני עלול להזדקק לכסף הזה בשנים הקרובות', 'נכס כזה מתאים רק לכסף שלא תצטרך בשנים הקרובות.'], ['אני מחפש התחייבות לתשואה', 'אין התחייבות לתשואה, ואפשר להפסיד את כל הסכום.'], ['אני רוצה לראות הכנסה כבר בחודש הראשון', 'כ-30 יום מאישור השוק עד שהאתר באוויר, וכשנה עד שוכר קבוע.'], ['אין לי ₪59,400 + מע״מ פנויים', 'החלק שלך בנכס אחד הוא ₪59,400 + מע״מ, בתשלום אחד בחתימה.']];
const FAQ = [['מה זה בעצם ״ליד״?', 'פנייה של לקוח אמיתי שמחפש שירות. למשל, מישהו בצפון קרוליינה שהעץ שלו נפל על הגדר, מחפש בגוגל ״tree removal near me״, מגיע לאתר שלך ומתקשר. השיחה הזו היא ליד, והיא עוברת לעסק המקומי ששוכר את האתר.'], ['צריך לדעת אנגלית או להבין באתרים?', 'לא. אנחנו בונים, מקדמים, מוצאים שוכר ומתפעלים. אתה רואה הכל בעברית, בדשבורד ובדוח החודשי.'], ['איך אני יודע מה קורה עם האתר?', 'דשבורד חי ודוח חודשי: איפה האתר מופיע בגוגל, כמה שיחות נכנסו, הקלטות השיחות, אילו לידים נמכרו, חשבוניות, ההכנסה בדולרים והחלק שלך.'], ['איך משלמים?', 'אחרי הפגישה מקבלים את כל התנאים בכתב. תשלום אחד בחתימה. יש 48 שעות לביטול בניכוי 5%, ואחריהן אין ביטול ואין החזר. בלי מימון, בלי הלוואות ובלי דמי ניהול חודשיים, ואף פעם לא נבקש עוד כסף.'], ['מה עם מיסוי?', 'בפגישה נסביר איך הכסף עובר אליך. את הצד המיסויי מומלץ לבדוק עם רואה החשבון שלך.'], ['זה עומד בכללים של גוגל?', 'כן. כל עמוד נכתב כדי לעזור לאנשים אמיתיים ונבדק על ידי אדם לפני שהוא עולה. אנחנו לא פותחים פרופילים מזויפים בגוגל מפות ולא ממציאים כתובות.']];

const pad = (n) => String(n).padStart(2, '0');
const ils = (n) => '₪' + Math.round(n).toLocaleString('en-US');
const hasWindow = typeof window !== 'undefined';
const reducedMotion = () => hasWindow && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One demo dashboard row (06). Demo only: random call length, the visitor's clock. */
function makeEvent(kind, id) {
  const d = new Date();
  const time = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  const secs = 70 + Math.floor(Math.random() * 200);
  const dur = Math.floor(secs / 60) + ':' + pad(secs % 60);
  const K = { call: ['שיחה נכנסת', dur + ' · מוקלטת · הועברה לשוכר', B2], form: ['טופס מהאתר', 'נשלח לשוכר', '#4ADE80'], spam: ['ספאם', 'סונן אוטומטית', '#8D97B5'] };
  return { id, t: K[kind][0], s: K[kind][1], c: K[kind][2], time };
}


/** Default state of every section (what the reference "default state" images show). */
export function sectionsState() {
  return {
    trade: 0, city: 1, name: '', stage: -1, rankStep: 0, built: false, hold: 0, signed: false, // 01
    mode: 'angi', anim: true, // 02
    slide: 0, paid: false, step: -1, // 04
    scen: 'base', shaking: false, // 05
    events: [makeEvent('call', 0), makeEvent('form', 1), makeEvent('spam', 2)], calls: 1, leads: 2, spam: 1, seq: 3, flash: false, // 06
    tl: 0, // 07 (stage 0–4)
    ddOpen: -1, ddSeen: [], // 09
    tier: 0, // 10
    fitSel: [], // 11
    faqOpen: -1, // 12
  };
}

// ---- timers (one island per page, so module level is fine) ----
const T = { build: [], pay: [], hold: null, dash: null, flash: null, io: null };
const clearAll = (list) => { list.forEach((x) => clearTimeout(x)); list.length = 0; };
const fired = {};
/** An engagement event, once per page view. */
function ix(name, opts) {
  if (fired[name]) return;
  fired[name] = 1;
  LE.ev(name, { page: opts.page });
}
function buzz() { try { if (navigator.vibrate) navigator.vibrate(35); } catch (e) { /* not supported */ } }

/** Display values for sections 01–12. opts: {page}. */
export function sectionsVals(st, set, island, opts) {
  // A page can bring its own copy for a few lists (opts.data: faq, fit, tiers, flow, dd, stages, costBase); /training uses the defaults.
  const D = (opts && opts.data) || {};
  const FAQ_ = D.faq || FAQ, FIT_ = D.fit || FIT, TIERS_ = D.tiers || TIERS, FLOW_ = D.flow || FLOW, DD_ = D.dd || DD, STAGES_ = D.stages || STAGES, COST_BASE_ = D.costBase || COST_BASE;
  const cur = () => (island ? island.state : st);

  // 01 · build the asset
  const showStage = (i, auto) => {
    if (!auto) clearAll(T.build);
    set({ stage: i, rankStep: 0 });
    if (i === 1) BUILD_MS.rank.forEach((ms, k) => T.build.push(setTimeout(() => set({ rankStep: k + 1 }), ms)));
  };
  const build = () => {
    clearAll(T.build);
    clearInterval(T.hold);
    ix('ix_build', opts);
    set({ signed: false, hold: 0, built: false });
    showStage(0, true);
    T.build.push(setTimeout(() => showStage(1, true), BUILD_MS.seo));
    T.build.push(setTimeout(() => showStage(2, true), BUILD_MS.tenant));
    T.build.push(setTimeout(() => showStage(3, true), BUILD_MS.money));
    T.build.push(setTimeout(() => set({ built: true }), BUILD_MS.deed));
  };
  const sign = () => { clearInterval(T.hold); set({ hold: 100, signed: true }); buzz(); ix('ix_sign', opts); };
  const holdStart = () => {
    const s = cur();
    if (s.signed || !s.built) return;
    clearInterval(T.hold);
    T.hold = setInterval(() => {
      const h = Math.min(100, cur().hold + 5);
      if (h >= 100) sign(); else set({ hold: h });
    }, HOLD_TICK_MS);
  };
  const holdEnd = () => {
    if (cur().signed) return;
    clearInterval(T.hold);
    set({ hold: 0 });
  };

  const tr = TRADES[st.trade] || TRADES[0];
  const ct = CITIES[st.city] || CITIES[1];
  const trades = TRADES.map((x, i) => ({ he: x[0], en: x[1], pressed: String(i === st.trade), border: i === st.trade ? B1 : '#2E3A63', bg: i === st.trade ? B1 : '#141A2E', sub: i === st.trade ? '#DCE4FF' : '#8D97B5', pick: () => set({ trade: i }) }));
  const cities = CITIES.map((x, i) => ({ he: x[0], en: x[1], pressed: String(i === st.city), border: i === st.city ? B1 : '#2E3A63', bg: i === st.city ? B1 : '#141A2E', sub: i === st.city ? '#DCE4FF' : '#8D97B5', pick: () => set({ city: i }) }));
  const domain = st.stage >= 0 ? ct[2] + tr[2] + 'pro.com' : 'about:blank';
  const sIdx = st.stage;
  const stages = STAGES_.map((s, i) => {
    const done = st.built || sIdx > i;
    const current = sIdx === i;
    return { n: String(i + 1), title: s.title, chip: s.chip, text: s.text, done, notDone: !done, current: current ? 'step' : 'false', border: current ? B2 : '#26304D', glow: current ? '0 0 0 5px rgba(46, 89, 244, 0.28)' : 'none', chipBg: s.team ? B1 : '#1C2440', chipFg: s.team ? '#FFFFFF' : '#B8C0DA', pick: () => showStage(i, false) };
  });
  const rs = Math.min(2, Math.max(0, st.rankStep || 0));
  const youSlot = [3, 2, 0][rs];
  let fill = 0;
  const serp = [0, 1, 2, 3].map((k) => {
    const you = k === 0;
    let slot = youSlot;
    if (!you) { if (fill === youSlot) fill += 1; slot = fill; fill += 1; }
    return { you, other: !you, top: (slot * 48) + 'px', rank: RANKS[rs], bg: you ? '#141A2E' : '#121830', border: you ? B1 : '#1C2440' };
  });
  const owner = (st.name || '').trim() || 'שם המשקיע';
  const deedRows = [['הנכס', tr[1].toUpperCase() + ' × ' + ct[1].toUpperCase(), 'על שמך'], ['הדומיין', domain, 'על שמך'], ['הטלפון', 'PHONE NUMBER', 'על שמך'], ['ה-LLC וחשבון ה-Stripe', 'LLC · STRIPE ACCOUNT', 'על שמך'], ['מי מאשר שוכרים', 'TENANT APPROVAL', 'אתה']]
    .map((r, i) => ({ he: r[0], en: r[1], val: r[2], delay: (0.5 + i * 0.2).toFixed(2) + 's' }));

  // 02 · exclusive
  const setMode = (m) => {
    set({ mode: m, anim: false });
    setTimeout(() => set({ anim: true }), 40);
  };
  const angi = st.mode === 'angi';
  const orbs = angi ? [0, 1, 2, 3, 4].map((i) => ({ anim: 'fly' + i, delay: (i * 0.06).toFixed(2) + 's' })) : [{ anim: 'fly0', delay: '0s' }];
  const pros = [0, 1, 2, 3, 4].map((i) => {
    const ringing = angi || i === 0;
    return { label: (!angi && i === 0) ? 'השוכר שלך' : 'בעל מקצוע ' + (i + 1), ringing, op: ringing ? '1' : '0.3', border: ringing ? B2 : '#26304D', icon: ringing ? B2 : '#8D97B5', delay: (0.85 + i * 0.06).toFixed(2) + 's' };
  });

  // 04 · slide to pay
  const pay = () => {
    clearAll(T.pay);
    set({ paid: true, slide: 100, step: 0 });
    buzz();
    ix('ix_pay', opts);
    [1, 2, 3].forEach((k) => T.pay.push(setTimeout(() => set({ step: k }), k * PAY_STEP_MS)));
  };
  const onSlide = (e) => {
    if (cur().paid) return;
    const v = Number(e.target.value);
    if (v >= PAY_THRESHOLD) pay(); else set({ slide: v });
  };
  const step = st.step;
  const flow = FLOW_.map((f, i) => {
    const lit = st.paid && i <= step;
    return { n: String(i + 1), title: f[0], sub: f[1], hasLine: i < FLOW_.length - 1, ring: lit ? B2 : B1, dot: lit ? B1 : '#0F1426', num: lit ? '#FFFFFF' : B2, line: (st.paid && i < step) ? B2 : '#26304D', op: (!st.paid || i <= step) ? (st.paid ? '1' : '0.55') : '0.35' };
  });

  // 05 · crash test
  const pickScen = (k) => {
    if (k !== 'base') ix('ix_crash_' + k, opts);
    set({ scen: k, shaking: k !== 'base' && !reducedMotion() });
    setTimeout(() => set({ shaking: false }), SHAKE_MS);
  };
  const scenKey = SCEN[st.scen] ? st.scen : 'base';
  const sc = SCEN[scenKey];
  const board = BOARD.map((r, i) => {
    const changed = Object.prototype.hasOwnProperty.call(sc.over, i);
    return { name: r[0], value: changed ? sc.over[i] : r[1], changed: changed && i !== 0, always: i === 0, color: changed ? B2 : '#F4F6FC' };
  });
  const scens = Object.keys(SCEN).map((k) => ({ label: SCEN[k].label, pressed: String(k === scenKey), border: k === scenKey ? B1 : '#2E3A63', bg: k === scenKey ? B1 : '#141A2E', pick: () => pickScen(k) }));

  // 06 · demo dashboard (the feed is ticked by sectionsDidMount)
  const events = (st.events || []).map((e, i) => ({ t: e.t, s: e.s, c: e.c, time: e.time, bg: (i === 0 && st.flash) ? '#1E2C5C' : '#141A2E' }));

  // 07 · timeline (5 stages)
  const tlCur = Math.max(0, Math.min(4, Number(st.tl) || 0));
  const tlNum = tlCur + 1;
  const tlS = TL[tlCur];
  const tlTiles = [];
  TL_HOUSE.forEach((row) => row.forEach((v, c) => {
    const lit = v > 0 && v <= tlNum;
    tlTiles.push({
      bg: lit ? (v === 5 ? '#4ADE80' : B1) : 'transparent',
      bs: v > 0 && !lit ? 'dashed' : 'solid',
      bc: lit ? (v === 5 ? '#4ADE80' : B1) : (v > 0 ? '#3A4670' : '#161D35'),
      anim: lit && v === tlNum ? 'pop 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both' : 'none',
      delay: (c * 0.06).toFixed(2) + 's',
    });
  }));
  const tlSteps = TL.map((x, i) => ({
    n: String(i + 1), short: x.short, aria: 'שלב ' + (i + 1) + ' מתוך 5: ' + x.name, pressed: String(i === tlCur),
    ring: i <= tlCur ? B1 : '#3A4670', dot: i === tlCur ? B1 : (i < tlCur ? '#1E2C5C' : '#0F1426'), num: i <= tlCur ? '#FFFFFF' : '#B8C0DA',
    label: i === tlCur ? '#F4F6FC' : '#8D97B5', lane: x.lane,
    pick: () => { ix('ix_tl_' + (i + 1), opts); set({ tl: i }); },
  }));

  // 09 · due diligence
  const seenList = st.ddSeen || [];
  const dd = DD_.map((d, i) => {
    const open = st.ddOpen === i;
    const seen = seenList.indexOf(i) !== -1;
    return {
      q: d[0], verdict: d[1], a: d[2], items: d[3] || null, open, seen, expanded: String(open),
      border: open ? B2 : (seen ? '#2E3A63' : '#26304D'), ring: seen ? '#4ADE80' : '#3A4568', dot: seen ? '#4ADE80' : 'transparent', rot: open ? 'rotate(180deg)' : 'none',
      toggle: () => {
        const nextSeen = seen ? seenList : seenList.concat([i]);
        if (nextSeen.length === DD_.length && seenList.length < DD_.length) ix('ix_dd_complete', opts);
        set({ ddOpen: st.ddOpen === i ? -1 : i, ddSeen: nextSeen });
      },
    };
  });
  const ddCount = seenList.length;

  // 10 · tiers
  const tierIdx = TIERS_[st.tier] ? st.tier : 0;
  const ti = TIERS_[tierIdx];
  const tiers = TIERS_.map((x, i) => ({ label: x.label, pressed: String(i === tierIdx), bg: i === tierIdx ? B1 : 'transparent', fg: i === tierIdx ? '#FFFFFF' : '#B8C0DA', pick: () => { ix('ix_tier_' + x.sites, opts); set({ tier: i }); } }));

  // 11 · fit check
  const fitSel = st.fitSel || [];
  const fit = FIT_.map((f, i) => {
    const on = fitSel.indexOf(i) !== -1;
    const onC = D.fitX ? '#F87171' : '#F4F6FC';
    return { t: f[0], on, pressed: String(on), border: on ? onC : '#26304D', bg: on ? (D.fitX ? 'rgba(248, 113, 113, 0.08)' : '#1C2440') : '#141A2E', boxBorder: on ? onC : '#3A4568', boxBg: on ? onC : 'transparent', toggle: () => set({ fitSel: on ? fitSel.filter((x) => x !== i) : fitSel.concat([i]) }) };
  });
  const fitReasons = FIT_.filter((f, i) => fitSel.indexOf(i) !== -1).map((f) => ({ t: f[1] }));

  // 12 · FAQ
  const faq = FAQ_.map((f, i) => {
    const open = st.faqOpen === i;
    return { q: f[0], a: f[1], open, expanded: String(open), border: open ? B2 : '#26304D', rot: open ? 'rotate(180deg)' : 'none', toggle: () => { if (!open) ix('ix_faq_' + (i + 1), opts); set({ faqOpen: open ? -1 : i }); } };
  });

  return {
    wa: LE.whatsappUrl(),
    // 01
    trades, cities,
    name: st.name,
    onName: (e) => set({ name: e.target.value }),
    build,
    buildLabel: st.stage === -1 ? 'בנה את הנכס' : 'בנה מחדש',
    domain,
    brand: ct[1] + ' ' + tr[1] + ' Pros',
    siteHead: '24/7 ' + tr[1] + ' in ' + ct[1],
    vIdle: sIdx < 0, v0: sIdx === 0, v1: sIdx === 1, v2: sIdx === 2, v3: sIdx === 3,
    stageHead: sIdx < 0 ? 'הנכס שלך · לפני הבנייה' : 'שלב ' + (sIdx + 1) + ' מתוך 4 · ' + STAGES_[sIdx].title,
    hasChip: sIdx >= 0,
    stageChip: sIdx >= 0 ? STAGES_[sIdx].chip : '',
    stageChipBg: (sIdx >= 0 && STAGES_[sIdx].team) ? B1 : '#2E3A63',
    stageCaption: sIdx < 0 ? 'הנכס עובר ארבעה שלבים. תראה באיזה מהם נמצאת רוב העבודה.' : STAGES_[sIdx].cap,
    stages, serp,
    query: tr[1].toLowerCase() + ' ' + ct[1].toLowerCase(),
    rankMonth: RANK_MONTHS[rs],
    tenantLine: 'עסק ' + tr[0] + ' מקומי ' + HE_IN[st.city],
    showDeed: !!st.built,
    owner, deedRows,
    signed: !!st.signed, unsigned: !st.signed,
    holdW: st.hold + '%',
    holdLabel: st.hold > 0 ? 'ממשיך להחזיק…' : 'החזק כדי לחתום',
    holdStart, holdEnd,
    noMenu: (e) => { if (e && e.preventDefault) e.preventDefault(); },
    // keyboard path: Enter / Space on the focused button (a click with detail 0) signs at once
    keySign: (e) => { const s = cur(); if (e && e.detail === 0 && s.built && !s.signed) sign(); },
    // 02
    pickAngi: () => setMode('angi'), pickSite: () => setMode('site'),
    angiPressed: String(angi), sitePressed: String(!angi),
    angiBg: angi ? '#2E3A63' : 'transparent', angiFg: angi ? '#F4F6FC' : '#B8C0DA',
    siteBg: angi ? 'transparent' : B1, siteFg: angi ? '#B8C0DA' : '#FFFFFF',
    anim: !!st.anim, orbs, pros,
    caption: angi ? 'באתרים כמו Angi ו-Yelp, אותה פנייה נשלחת לכמה בעלי מקצוע במקביל, והם מתחרים עליה.' : 'ליד בלעדי: הפנייה מהאתר שלך מגיעה רק לשוכר, בלי מתחרים.',
    capColor: angi ? '#F4F6FC' : B2,
    // 04
    unpaid: !st.paid, paid: !!st.paid,
    slide: st.slide,
    onSlide,
    // keyboard path: arrows / Home / End move the slider; Enter pays
    slideKey: (e) => { if (e && e.key === 'Enter' && !cur().paid) { e.preventDefault(); pay(); } },
    release: () => { const s = cur(); if (!s.paid && s.slide < PAY_THRESHOLD) set({ slide: 0 }); },
    resetPay: () => { clearAll(T.pay); set({ paid: false, slide: 0, step: -1 }); },
    flow,
    splitOn: st.paid && step >= 3,
    // 05
    scens, scenName: sc.label, board,
    boardAnim: st.shaking ? 'shake2 0.5s ease' : 'none',
    boardBorder: st.shaking ? B2 : '#26304D',
    verdict: !st.shaking && scenKey !== 'base',
    explain: sc.text,
    showFile: scenKey === 'stop',
    fileItems: FILE_ITEMS.map((x, i) => ({ t: x[0], s: x[1], n: String(i + 1), tick: (2.1 + i * 0.2).toFixed(2) + 's' })),
    fileDomain: ct[2] + tr[2] + 'pro.com',
    fileTrade: tr[0] + ' · ' + ct[0],
    // 06 (demo)
    dashTitle: 'DEMO · ' + tr[1].toUpperCase() + ' · ' + ct[1].toUpperCase(),
    leads: st.leads, calls: st.calls, spam: st.spam, events,
    // 07
    tlTiles, tlSteps,
    tlNum: '0' + tlNum, tlName: tlS.name, tlWhen: tlS.when, tlText: tlS.text, tlInc: tlS.inc, tlIncC: tlS.incC,
    tlFill: ((tlCur / 4) * 80).toFixed(2) + '%',
    tlHouseLabel: 'הנכס בשלב ' + tlNum + ' מתוך 5: ' + tlS.name,
    tlHasPrev: tlCur > 0,
    tlPrev: () => set({ tl: Math.max(0, tlCur - 1) }),
    tlNext: () => { const n = tlCur < 4 ? tlCur + 1 : 0; if (n) ix('ix_tl_' + (n + 1), opts); set({ tl: n }); },
    tlNextLabel: tlCur < 4 ? 'השלב הבא: ' + TL[tlCur + 1].name : 'לצפייה מההתחלה',
    // 09
    dd, ddCount,
    ddPct: Math.round((ddCount / DD_.length) * 100) + '%',
    ddColor: ddCount === DD_.length ? '#4ADE80' : B2,
    ddDone: ddCount === DD_.length,
    ddTotal: String(DD_.length),
    // 10
    costEngine: COST_ENGINE.map((x) => ({ t: x })),
    costBase: COST_BASE_.map((x) => ({ t: x })),
    tiers,
    tierTotalLabel: tierIdx === 0 ? 'עלות ההקמה של אתר אחד' : 'עלות ההקמה של ' + ti.label,
    tierTotal: ils(ti.you + ti.ours),
    tierYou: ils(ti.you),
    tierOurs: ils(ti.ours),
    tierSub: ti.sub,
    // 11
    fit, fitOk: fitSel.length === 0, fitNo: fitSel.length > 0, fitReasons,
    // 12
    faq,
  };
}

/** Demo dashboard feed (06): a new row every 2.6s with a short flash, only while the section is on screen. */
function dashTick(set, island) {
  const st = island.state;
  const kind = DASH_ORDER[st.seq % DASH_ORDER.length];
  set({
    events: [makeEvent(kind, st.seq)].concat(st.events).slice(0, DASH_ROWS),
    seq: st.seq + 1,
    calls: st.calls + (kind === 'call' ? 1 : 0),
    leads: st.leads + (kind === 'spam' ? 0 : 1),
    spam: st.spam + (kind === 'spam' ? 1 : 0),
    flash: true,
  });
  clearTimeout(T.flash);
  T.flash = setTimeout(() => set({ flash: false }), FLASH_MS);
}

/** Start the section timers that run on their own. Call from the island's didMount. */
export function sectionsDidMount(set, island) {
  // Reduced motion: the feed stays still (no auto-updating content).
  if (reducedMotion()) return;
  const sec = document.getElementById('s06');
  const start = () => { if (!T.dash) T.dash = setInterval(() => { if (!document.hidden) dashTick(set, island); }, DASH_MS); };
  const stop = () => { clearInterval(T.dash); T.dash = null; };
  if (!sec || !('IntersectionObserver' in window)) { start(); return; }
  T.io = new IntersectionObserver((entries) => { entries.forEach((en) => (en.isIntersecting ? start() : stop())); }, { threshold: 0.15 });
  T.io.observe(sec);
}

/** CTA clicks to /apply anywhere in the island: cta_apply with where the click came from. */
export function wireApplyCta(root, page) {
  root.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href^="apply"]');
    if (link) LE.ev('cta_apply', { page, where: link.getAttribute('data-cta') || '' });
  });
}

/** The /apply link, keeping the lead id. */
export function applyHref() {
  const lid = LE.leadId();
  return 'apply' + (lid ? '?lid=' + encodeURIComponent(lid) : '');
}
