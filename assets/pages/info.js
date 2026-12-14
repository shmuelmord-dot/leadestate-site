// The home page "/" · the full LeadEstate site (handoff-fullsite 2026-12-09, copy.md; the home page since 2026-12-14).
// The team sends it as a personal link, /info?lid=… (info.html: the same page, its address swapped to "/"). Order (Shmuel, 2026-12-13): header (chapters + contents), hero (headline only),
// "איך זה עובד?" (explainer), 01 the first question, 02 the US map (#inside), 03 the full video (#vsl), 04 two iPhones
// (#compare), 05 AI (#ai), 06 how an asset is built, 07 exclusive leads, 08 the numbers (#numbers), 09 where the money
// goes, 10 the asset's value (×36, added 2026-12-14), 11 crash test (the signed asset file), 12 timeline, 13 who we are,
// 14 check us, 15 who puts what + terms, 16 the long training, 17 before you continue, 18 FAQ, then the form, the closing and the footer. A floating
// "לקביעת שיחה" button replaces the hero's booking buttons.
// Events (INTEGRATIONS §2–4): stage info_viewed (once per lead per day, never moves last_stage), view_info,
// ViewContent info-hub, info_nav_<anchor>, info_menu_open, cta_apply (where: fab / menu / …), whatsapp_click, ix_*.
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view, setDesk } from './views/info.view.js';
import { wireWhatsApp, explainerHtml, trackExplainer, playExplainerNow } from './signup.js';
import { sectionsState, sectionsVals, wireApplyCta, applyHref, FLOW, DD, STAGES, COST_BASE } from './sections.js';
import { motionMount, motionFrame, motionAfterRender } from '../js/motion.js';

const hasDom = typeof window !== 'undefined';
const B1 = '#2E59F4';
const money = (n) => '$' + n.toLocaleString('en-US');

// ---- copy that differs from /training (copy.md: payment wording, appendix A FAQ, appendix C fit answer) ----
const TIERS = [
  { label: 'אתר אחד', sites: 1, you: 59400, ours: 6600, sub: 'עיר אחת ותחום אחד · תשלום בחתימה' },
  { label: '2 אתרים', sites: 2, you: 99000, ours: 11000, sub: 'עלות הקמה של ₪55,000 לאתר · תשלום בחתימה' },
  { label: '5 אתרים', sites: 5, you: 198000, ours: 22000, sub: 'עלות הקמה של ₪44,000 לאתר · תשלום בחתימה' },
];
const FIT = [['אני עלול להזדקק לכסף הזה בשנים הקרובות', 'נכס כזה מתאים רק לכסף שלא תצטרך בשנים הקרובות.'], ['אני מחפש התחייבות לתשואה', 'אין התחייבות לתשואה, ואפשר להפסיד את כל הסכום.'], ['אני רוצה לראות הכנסה כבר בחודש הראשון', 'כ-30 יום מאישור השוק עד שהאתר באוויר, וכשנה עד שוכר קבוע.'], ['אין לי ₪59,400 + מע״מ פנויים', 'החלק שלך בנכס אחד הוא ₪59,400 + מע״מ. אפשר לפרוס באשראי עד 12 תשלומים או לבדוק מימון דרך פיימנט, אבל זה עדיין כסף שצריך להיות פנוי.']];
export const FAQ = [['אם זה כל כך טוב, למה אתם לא שומרים את זה לעצמכם?', 'כי כדי לבנות הרבה נכסים צריך הון. יש לנו יותר בעלי מקצוע שרוצים לשכור אתרים ממה שאנחנו מסוגלים לבנות לבד. זה כמו יזם נדל״ן שכבר יש לו את הבנקים, הקבלנים והאדריכלים, ומביא משקיעים כדי לבנות בגדול: אתה מביא את ההון, אנחנו מביאים את הרשת, הצוותים והשוכרים. ו-10% מעלות ההקמה יוצאים מהכסף שלנו.'], ['יש תשואה מובטחת?', 'לא. אין התחייבות לתשואה, ואפשר להפסיד את כל הסכום. מה שאנחנו כן נותנים: נכס על שמך, צוות שעובד עליו כל חודש, ושקיפות מלאה על כל ליד וכל דולר בדשבורד.'], ['האתר באמת שלי?', 'כן. הדומיין, הטלפון, החברה האמריקאית (LLC), מסוף הסליקה וחשבון הבנק רשומים על שמך, ואתה מאשר כל שוכר. הרישום תלוי בגורמים חיצוניים, ולפי הניסיון שלנו הוא מסתיים בדרך כלל תוך כחודש וחצי מתחילת העבודה. מה שמשותף לנו: 60/40 ברווח הנקי, ו-40% מהשווי אם הנכס נמכר. כל התנאים מופיעים בכתב לפני שחותמים.'], ['מה קורה אם השוכר עוזב?', 'האתר נשאר שלך, והקידום ממשיך. הצוות שלנו מחפש את השוכר הבא. בתקופה בלי שוכר ההכנסה יכולה לרדת או להיעצר. זה סיכון אמיתי, ולכן הוא כתוב כאן.'], ['מתי מתחילים לראות הכנסה?', 'האתר עולה לאוויר כ-30 יום מאישור השוק, ואז מתחיל הקידום האורגני, וזה לוקח זמן. בחודשים הראשונים אין הכנסה, וזה צפוי. עד שוכר קבוע עובר בערך שנה, ובדרך הלידים נמכרים אחד אחד. זה נכס לטווח ארוך.'], ['מה אם גוגל משנה את האלגוריתם?', 'בגלל זה הקידום אצלנו לא נגמר: עובדים על האתר כל חודש כל עוד הנכס פעיל, ומקדמים אותו גם במנועי AI כמו ChatGPT, כדי שהפניות לא יגיעו ממקור אחד בלבד. ועדיין, שינויים בגוגל הם חלק מהסיכון.'], ['צריך לדעת אנגלית או להבין באתרים?', 'לא. אנחנו בונים, מקדמים, מוצאים שוכר ומתפעלים. אתה רואה הכל בעברית, בדשבורד ובדוח החודשי, ואנחנו זמינים בעברית לכל שאלה.'], ['איך אתם מרוויחים, ויש דמי ניהול?', 'אין דמי ניהול חודשיים. ההכנסה שלנו מהנכס היא 40% מהרווח הנקי שלו, כל חודש לכל חיי הנכס, ו-40% מהשווי אם הוא נמכר. 60% מהרווח הנקי הם שלך. ו-10% מעלות ההקמה יוצאים מהכסף שלנו.'], ['כמה זה עולה, ואיך משלמים?', 'עלות ההקמה של אתר היא ₪66,000 + מע״מ: ₪59,400 + מע״מ ממך, ו-₪6,600 מהכסף שלנו. יש גם חבילות של 2 אתרים (₪99,000 + מע״מ) ו-5 אתרים (₪198,000 + מע״מ). התשלום בחתימה: בהעברה בנקאית, בכרטיס אשראי עד 12 תשלומים (ריבית חברת האשראי לא כלולה), או במימון דרך פיימנט בהוראת קבע, בכפוף לבדיקת זכאות. יש 48 שעות לביטול בניכוי 5%, ואחריהן אין ביטול ואין החזר. אף פעם לא נבקש עוד כסף. בפגישה פותחים את כל המספרים, ולפני שמשלמים מקבלים מסמך עם כל התנאים.'], ['מה אפשר לעשות עם האתר בהמשך?', 'הנכס רשום על שמך. אפשר למכור אותו, ואז 40% מהשווי עוברים אלינו. אפשר גם להחליף מפעיל או לנהל אותו בעצמך: שמאי חיצוני לנכסים דיגיטליים מעריך את האתר, ואתה קונה מאיתנו את ה-40% לפי ההערכה. הכל מפורט במסמך התנאים. אין התחייבות למחיר או לקונה.'], ['הנכס עולה בשווי?', 'הוא יכול לעלות. לפי ביצועי הלקוחות שלנו, אתר מניב שווה בערך פי 36 מהרווח הגולמי החודשי שלו, והמכפיל משתנה בין תחומים ובין ערים. ככל שהאתר ותיק יותר, מביא יותר לידים ויש לו שוכר קבוע, הוא שווה יותר. אם מוכרים, 60% מהשווי שלך ו-40% שלנו. זו הערכה, לא הבטחה, ואין התחייבות למחיר או לקונה.'], ['מה עם מיסוי ומטבע?', 'השכירות משולמת בדולרים, אז שער הדולר משפיע על מה שמגיע אליך בשקלים. בפגישה נסביר איך הכסף עובר אליך. הדיווח למס בישראל ובארה״ב, כולל הדיווחים השנתיים של ה-LLC, באחריות רואה החשבון שלך. נשמח להמליץ על רו״ח, אבל זה לא חלק מהשירות.'], ['מה זה בעצם ״ליד״?', 'פנייה של לקוח אמיתי שמחפש שירות. למשל, מישהו בצפון קרוליינה שהעץ שלו נפל על הגדר, מחפש בגוגל ״tree removal near me״, מגיע לאתר שלך ומתקשר. השיחה הזו היא ליד, והיא עוברת לעסק המקומי ששוכר את האתר.'], ['איך אני יודע מה קורה עם האתר?', 'דשבורד חי ודוח חודשי: איפה האתר מופיע בגוגל, כמה שיחות נכנסו, הקלטות השיחות, אילו לידים נמכרו, חשבוניות, ההכנסה בדולרים והחלק שלך.'], ['זה עומד בכללים של גוגל?', 'כן. כל עמוד נכתב כדי לעזור לאנשים אמיתיים ונבדק על ידי אדם לפני שהוא עולה. אנחנו לא פותחים פרופילים מזויפים בגוגל מפות ולא ממציאים כתובות.']];

// 09 · where the money goes, in plain words (Shmuel, 2026-12-14: the investor does not know yet what an LLC or Stripe is)
const FLOW_INFO = FLOW.map((f, i) => (i === 1 ? ['ישר לחשבון הבנק האמריקאי שלך', 'חשבון שפתחנו עבורך, בבעלותך הבלעדית.'] : f));
const STAGES_INFO = STAGES.map((s, i) => (i === 0 ? Object.assign({}, s, { text: 'האתר, הטלפון, החברה האמריקאית וחשבון הבנק, הכול על שמך. זה החלק הקל: אתר עם דומיין, לבד, שווה מעט.' })
  : i === 3 ? Object.assign({}, s, { text: 'השוכר משלם ישר לחשבון הבנק האמריקאי שלך. הרווח הנקי מתחלק 60/40 כל חודש, לכל חיי הנכס.' }) : s));
// 13 · check us: 8 questions (the first two in plain words; "where does my money go" and "any more costs" added 2026-12-14)
const DD_INFO = [
  ['על שם מי הנכס?', 'על שמך', 'האתר, הטלפון, החברה האמריקאית, מסוף הסליקה וחשבון הבנק, הכול על שמך. ואתה מאשר כל שוכר.'],
  ['לאן נכנס הכסף?', 'לחשבון שלך', 'השוכר משלם ישר לחשבון הבנק האמריקאי שפתחנו עבורך, בבעלותך הבלעדית. יורדות העלויות הישירות, הרווח הנקי מתחלק 60/40 כל חודש בפיצול אוטומטי, וכל דולר מופיע בדשבורד.'],
  ['לאן ההשקעה הראשונית שלי הולכת?', 'לנכס שלך', 'כל השקל הולך להקמה ולקידום של הנכס שלך:', [
    'הקמת הנכסים על שמך: חברה אמריקאית, מסוף סליקה וחשבון בנק.',
    'מחקר שוק מעמיק ומדויק, גם על האזור וגם על התחום.',
    'פרסום מקומי שמוצא שוכרים פוטנציאליים עוד לפני שבנינו את האתר.',
    'בניית האתר.',
    'קידום בגוגל ובמנועי AI כמו ChatGPT.',
    'שיפורים ואופטימיזציות שלא נגמרים, כל עוד הנכס פעיל.',
  ]],
  ['יש הוצאות נוספות?', 'לא', 'לא. ההשקעה הראשונית כוללת הכל, ואין הוצאות נוספות עד שהאתר מתחיל להכניס. מהרגע שיש הכנסה, העלויות הישירות (אחסון, טלפון ותחזוקה) יורדות מהשכירות לפני החלוקה, לא מהכיס שלך.'],
].concat(DD.slice(2));

// 15 · what the setup cost covers, in the same plain words
const COST_BASE_INFO = COST_BASE.map((x) => (x === 'פתיחת LLC וחשבון Stripe על שמך' ? 'פתיחת חברה אמריקאית, מסוף סליקה וחשבון בנק על שמך' : x));

const OPTS = { page: 'info', data: { faq: FAQ, fit: FIT, tiers: TIERS, flow: FLOW_INFO, dd: DD_INFO, stages: STAGES_INFO, costBase: COST_BASE_INFO, fitX: true } };

// ---- 00 · the chapters, in page order (Shmuel's order of 2026-12-13): [anchor, number, title as in the section label].
// They drive the header (rail on wide screens, the current chapter on phones), the reading-progress line under it and
// the table of contents. The opener ("איך זה עובד?") and the form ("השארת פרטים") frame them without a number.
const CHAPTERS = [['s03', '01', 'השאלה הראשונה'], ['inside', '02', 'ככה זה נראה מבפנים'], ['vsl', '03', 'הסרטון המלא'], ['compare', '04', 'נכס, בלי כאב הראש'], ['ai', '05', 'ומה היופי האמיתי?'], ['s01', '06', 'איך נכס נבנה באמת'], ['s02', '07', 'לידים בלעדיים'], ['numbers', '08', 'המספרים'], ['s04', '09', 'לאן הולך הכסף'], ['value', '10', 'השבחת הנכס'], ['s05', '11', 'מבחן ריסוק'], ['s07', '12', 'ציר זמן'], ['s08', '13', 'מי אנחנו'], ['s09', '14', 'תבדוק אותנו'], ['s10', '15', 'מי שם כמה'], ['training-video', '16', 'ההדרכה המלאה'], ['s11', '17', 'לפני שממשיכים'], ['s12', '18', 'שאלות נפוצות']];
const OPENER = ['explainer', 'איך זה עובד?'];
const CLOSER = ['contact', 'השארת פרטים'];
const NAV_IDS = [OPENER[0]].concat(CHAPTERS.map((c) => c[0]), [CLOSER[0]]);
const ACTIVE_TOP = 140; // a section is "in view" once its top passes this line under the sticky header

// ---- 08 · the business owner's bill (06-numbers-logic.js; "one job vs one lead" dropped 2026-12-14) ----
const NUM_TR = [['מערכות סולאריות', 243], ['גגות ומרזבים', 228], ['חלונות ודלתות', 200], ['קבלנים כלליים', 166], ['צביעה', 138], ['אינסטלציה', 129], ['חימום והסקה', 129], ['מיזוג אוויר', 128], ['גינון', 118], ['וילונות ותריסים', 113]];

// ---- 10 · the asset's value: about ×36 its monthly gross profit (Shmuel, 2026-12-14: from our clients' results; it moves
// between trades and cities). On a sale 60% of the value is the investor's and 40% ours (the terms). ----
const VAL_X = 36;
const VAL_OPTS = [1000, 1500, 2500, 3500];

// ---- 09 · inside: the US map (09-map-logic.js). [trade, city, rent $/mo, since, leads/mo] + pin position % ----
const SITES = [['ניקוי מרזבים', 'Knoxville, TN', 1000, 'ספט׳ 2026', 14], ['שטיפה בלחץ', 'Charleston, SC', 1075, 'אוג׳ 2026', 16], ['התקנת גדרות', 'Boise, ID', 1150, 'יולי 2026', 14], ['כריתת עצים', 'Chattanooga, TN', 1200, 'אוק׳ 2026', 14], ['בטון ושבילי גישה', 'Fort Worth, TX', 1250, 'יוני 2026', 20], ['הדברה', 'Jacksonville, FL', 1325, 'מאי 2026', 20], ['תיקון דלתות מוסך', 'Henderson, NV', 1400, 'אוג׳ 2026', 19], ['גינון', 'Greenville, SC', 1475, 'אפר׳ 2026', 22], ['חשמלאי', 'Colorado Springs, CO', 1550, 'ספט׳ 2026', 19], ['טיפול בעובש', 'Baton Rouge, LA', 1625, 'יוני 2026', 20], ['צביעת בתים', 'Nashville, TN', 1700, 'יולי 2026', 22], ['איטום מרתפים', 'Pittsburgh, PA', 1800, 'מאי 2026', 27], ['החלפת חלונות', 'Columbus, GA', 1875, 'אוג׳ 2026', 21], ['מיזוג אוויר', 'Phoenix, AZ', 1950, 'אפר׳ 2026', 26], ['אינסטלציה', 'Charlotte, NC', 2050, 'יוני 2026', 26], ['שיפוץ מטבחים', 'Austin, TX', 2150, 'מרץ 2026', 28], ['גגות', 'Oklahoma City, OK', 2200, 'יולי 2026', 26], ['נזקי מים', 'Orlando, FL', 2300, 'מאי 2026', 27], ['תיקון יסודות', 'Houston, TX', 2425, 'אפר׳ 2026', 30], ['מערכות סולאריות', 'Las Vegas, NV', 2500, 'מרץ 2026', 38]];
const PINS = [[73.2, 57.19], [81.69, 67.13], [17.9, 25.19], [70.89, 61.05], [48.49, 71.36], [79.26, 76.97], [16.39, 53.56], [76.33, 60.68], [35.45, 47.57], [60.6, 79.58], [67.92, 57.39], [78.59, 38.98], [72.18, 70.53], [20.64, 64.67], [79.07, 58.57], [47.6, 80.59], [48.22, 61.25], [80.44, 83.38], [52.29, 82.52], [16.17, 52.99]];
// The other dots on the map (a2-more in the views): the rest of the 120+ properties, placed on major US cities for now
// (Shmuel, 2026-12-14, until he sends the full list). "ליד חדש" pops over the map from the 20 open sites (LEAD_MS).
const LEAD_MS = 3400;
const LEAD_KIND = ['שיחה נכנסת', 'טופס מהאתר', 'שיחה נכנסת'];
const dash = (kind, i) => 'assets/img/dash/' + kind + '-' + String(i + 1).padStart(2, '0') + '.webp';
const MAP_START = 4; // Fort Worth, as in the mockup
const MAP_AUTO_MS = 4500;

// ---- engagement events, once per page view ----
const fired = {};
const ix = (name) => { if (fired[name]) return; fired[name] = 1; LE.ev(name, { page: 'info' }); };

// ---- "הסרטון המלא" (#vsl): the process video, self-hosted, play and pause only ----
const PLAY_ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"></path></svg>';
const PAUSE_ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';
/** Is any video on the page playing? The page's own timers (the map, "ליד חדש") wait meanwhile, so the video gets the
 *  phone's attention (2026-12-14). */
const vidPlaying = () => Array.prototype.some.call(document.querySelectorAll('video'), (v) => !v.paused && !v.ended);

/** Shmuel's rule (2026-12-10): the visitor can play and pause, never jump forward or back. The player sits in a
 *  data-keep block, so the island's re-renders never touch it; this wires it once. Tracked as process_video_*. */
function wireProcessVideo() {
  const box = document.querySelector('#vsl .pv');
  if (!box || box.__wired) return;
  box.__wired = true;
  const v = box.querySelector('video'), big = box.querySelector('.pv-big'), bar = box.querySelector('.pv-bar');
  const tog = box.querySelector('.pv-toggle'), fill = box.querySelector('.pv-fill');
  let last = 0;
  const seen = {};
  const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const showBar = (on) => { big.style.display = on ? 'none' : ''; bar.style.opacity = on ? '1' : '0'; bar.style.pointerEvents = on ? 'auto' : 'none'; };
  const sync = () => {
    const playing = !v.paused && !v.ended;
    tog.innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
    tog.setAttribute('aria-label', playing ? 'השהה את הסרטון' : 'המשך לנגן את הסרטון');
  };
  big.addEventListener('click', () => {
    if (!seen.play) { seen.play = 1; LE.ev('process_video_play', { page: 'info' }); }
    showBar(true);
    play();
  });
  tog.addEventListener('click', () => (v.paused ? play() : v.pause()));
  v.addEventListener('click', () => { if (big.style.display === 'none') (v.paused ? play() : v.pause()); });
  v.addEventListener('contextmenu', (e) => e.preventDefault());
  v.addEventListener('play', sync);
  v.addEventListener('pause', sync);
  v.addEventListener('timeupdate', () => {
    if (!v.seeking) last = v.currentTime;
    if (!v.duration) return;
    const pct = (v.currentTime / v.duration) * 100;
    fill.style.width = pct.toFixed(2) + '%';
    [25, 50, 75, 100].forEach((m) => {
      if (pct >= m - 1 && !seen[m]) { seen[m] = 1; LE.ev('process_video_' + m, { page: 'info' }); LE.track('VideoProgress', { percent: m, video: 'process' }); }
    });
  });
  // No seeking: any jump (a scrubber, keys, the lock-screen controls) goes back to where the video was.
  v.addEventListener('seeking', () => { if (Math.abs(v.currentTime - last) > 0.75) v.currentTime = last; });
  if (navigator.mediaSession && navigator.mediaSession.setActionHandler) {
    ['seekbackward', 'seekforward', 'seekto', 'previoustrack', 'nexttrack'].forEach((a) => { try { navigator.mediaSession.setActionHandler(a, () => {}); } catch (e) { /* unsupported action */ } });
  }
  v.addEventListener('ended', () => { last = 0; v.currentTime = 0; showBar(false); sync(); });
  sync();
}

/** The long training video (same Vimeo video as /training), now in section 14 (#training-video), tracked as vsl-info. */
function vslHtml() {
  const id = LE.C.VIMEO_ID;
  if (!id) return '';
  const q = 'autoplay=1&playsinline=1&title=0&byline=0&portrait=0&dnt=1' + (LE.C.VIMEO_HASH ? '&h=' + encodeURIComponent(LE.C.VIMEO_HASH) : '');
  return '<iframe id="vsl-player" data-keep src="https://player.vimeo.com/video/' + encodeURIComponent(id) + '?' + q + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="הסרטון המלא" style="position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: #000000"></iframe>';
}

/** 00 · the header: where the reader is (chapter rail / current chapter), and the table of contents. */
function navVals(st, set) {
  const act = st.navActive;
  const open = !!st.menuOpen;
  const close = () => set({ menuOpen: false });
  const pos = NAV_IDS.indexOf(act); // -1 at the top of the page: nothing read yet
  const stage = (id) => { const i = NAV_IDS.indexOf(id); return i < pos ? 'is-done' : i === pos ? 'is-on' : 'is-next'; };
  const ch = CHAPTERS.find((c) => c[0] === act);
  const n = CHAPTERS.length;
  const where = ch ? ['פרק ' + ch[1] + ' / ' + n, ch[2]] : act === OPENER[0] ? ['פתיחה', OPENER[1]] : act === CLOSER[0] ? ['לסיום', CLOSER[1]] : [n + ' פרקים', 'תוכן העניינים'];
  const row = (id, label, num, icon) => ({ href: '#' + id, label, num, icon, aria: num ? num + ' · ' + label : label, cls: stage(id), here: id === act, current: id === act ? 'location' : false, close });
  return {
    rail: CHAPTERS.map((c) => ({ href: '#' + c[0], num: c[1], label: c[2], aria: c[1] + ' · ' + c[2], cls: stage(c[0]), on: c[0] === act, current: c[0] === act ? 'location' : false })),
    chapKicker: where[0],
    chapTitle: where[1],
    chapKey: 'nvt-' + (act || 'top'), // a new key per chapter, so the title animates in
    progSegs: CHAPTERS.map((c) => c[0]),
    toc: [row(OPENER[0], OPENER[1], '', 'play')].concat(CHAPTERS.map((c) => row(c[0], c[2], c[1], '')), [row(CLOSER[0], CLOSER[1], '', 'mail')]),
    tocCount: n + ' פרקים',
    menuOpen: open,
    menuExpanded: String(open),
    menuLabel: open ? 'סגירה' : 'תוכן העניינים',
    menuAria: open ? 'סגירת תוכן העניינים' : ch ? 'תוכן העניינים. עכשיו: פרק ' + ch[1] + ', ' + ch[2] : 'תוכן העניינים',
    toggleMenu: () => { if (!open) LE.ev('info_menu_open', { page: 'info' }); set({ menuOpen: !open }); },
    // the floating "לקביעת שיחה" button steps aside for the form, the closing section and the footer, the menu and the zoom
    fabCls: st.fabHide || open || st.zoom ? 'is-off' : '',
    fabHidden: st.fabHide || open || st.zoom ? 'true' : false,
    fabTab: st.fabHide || open || st.zoom ? '-1' : false,
  };
}

/** 04 · the two phones; on a phone one at a time, with the switch or a tap on the phone. */
function compareVals(st, set) {
  const apt = st.side !== 'le';
  return {
    aptOn: String(apt), leOn: String(!apt),
    abg: apt ? '#3A3F4F' : 'transparent', ac: apt ? '#FFFFFF' : '#B8C0DA',
    cmpLbg: !apt ? B1 : 'transparent', cmpLc: !apt ? '#FFFFFF' : '#B8C0DA',
    showApt: () => set({ side: 'apt' }),
    showLe: () => { ix('ix_compare_le'); set({ side: 'le' }); },
    // phones: a tap on the phone (or the hint under it) shows the other one (2026-12-14, instead of the scroll scene)
    tapPhone: () => { if (island.state.wide) return; if (apt) ix('ix_compare_le'); set({ side: apt ? 'le' : 'apt' }); },
    tapLabel: apt ? 'לחץ על הטלפון, ותראה את בעל נכס הלידים' : 'לחץ שוב, וחזור לבעל הדירה',
    cmpIn: st.cmpIn || false,
  };
}

/** 08 · one Google lead × 15 a month. */
function numbersVals(st, set) {
  const ti = NUM_TR[st.numT] ? st.numT : 1;
  const x = NUM_TR[ti];
  return {
    trades: NUM_TR.map((r, i) => ({ n: r[0], sel: String(i === ti), bg: i === ti ? B1 : '#10162A', bc: i === ti ? B1 : '#26304D', c: i === ti ? '#FFFFFF' : '#B8C0DA', pick: () => { ix('ix_num_trade_' + (i + 1)); set({ numT: i }); } })),
    tn: x[0], cpl: money(x[1]), monthly: money(x[1] * 15),
  };
}

/** 10 · the value calculator: pick a monthly gross profit, see the asset's estimated value and the split on a sale. */
function valueVals(st, set) {
  const i = VAL_OPTS[st.valI] ? st.valI : 1;
  const worth = VAL_OPTS[i] * VAL_X;
  return {
    valOpts: VAL_OPTS.map((n, k) => ({ label: money(n), sel: String(k === i), pick: () => { ix('ix_value_' + (k + 1)); set({ valI: k }); } })),
    valGross: money(VAL_OPTS[i]), valWorth: money(worth), valYou: money(Math.round(worth * 0.6)), valUs: money(Math.round(worth * 0.4)),
  };
}

/** 09 · the map: 20 pins, the card, leads dashboard / tenant charges, zoom. */
function mapVals(st, set) {
  const cur = SITES[st.mapCur] ? st.mapCur : MAP_START;
  const view = st.mapView === 'rent' ? 'rent' : 'leads';
  const x = SITES[cur];
  const imgs = [];
  // real dashboards (identifying details blurred on purpose), so no "illustration" wording
  SITES.forEach((s, i) => imgs.push({ src: dash('leads', i), op: view === 'leads' && i === cur ? '1' : '0', alt: 'דשבורד הלידים: ' + s[0] + ', ' + s[1] }));
  SITES.forEach((s, i) => imgs.push({ src: dash('rent', i), op: view === 'rent' && i === cur ? '1' : '0', alt: 'חיובי השוכר: ' + s[0] + ', ' + s[1] }));
  return {
    imgs, title: x[0] + ' · ' + x[1], rent: money(x[2]), leads: String(x[4]), since: x[3],
    viewName: view === 'leads' ? 'דשבורד הלידים' : 'חיובי השוכר',
    leadsOn: String(view === 'leads'), rentOn: String(view === 'rent'),
    lbg: view === 'leads' ? B1 : 'transparent', lc: view === 'leads' ? '#FFFFFF' : '#B8C0DA',
    rbg: view === 'rent' ? B1 : 'transparent', rc: view === 'rent' ? '#FFFFFF' : '#B8C0DA',
    showLeads: () => set({ mapView: 'leads', mapAuto: false }),
    showRent: () => { ix('ix_map_rent'); set({ mapView: 'rent', mapAuto: false }); },
    zoom: !!st.zoom, zoomSrc: dash(view, cur),
    zoomAlt: (view === 'leads' ? 'דשבורד הלידים: ' : 'חיובי השוכר: ') + x[0] + ', ' + x[1],
    openZoom: () => { ix('ix_map_zoom'); set({ zoom: true, mapAuto: false }); },
    closeZoom: () => set({ zoom: false }),
    pins: SITES.map((s, i) => {
      const on = i === cur;
      return {
        x: PINS[i][0], y: PINS[i][1], z: on ? 5 : 2, sel: String(on), aria: s[0] + ', ' + s[1] + ': ' + money(s[2]) + ' לחודש',
        s: on ? '16px' : '10px', c: on ? '#4ADE80' : '#4282FA', op: on ? '1' : '0', ring: on ? 'pulse 1.6s ease-out infinite' : 'none',
        tn: s[0], tr: money(s[2]) + '/mo', chip: s[1].split(',')[0] + ' · ' + s[0],
        cbg: on ? B1 : '#10162A', cbc: on ? B1 : '#26304D', cc: on ? '#FFFFFF' : '#B8C0DA',
        pick: () => { ix('ix_map_pin'); set({ mapCur: i, mapAuto: false }); },
      };
    }),
  };
}

// ---- "השארת פרטים" (#contact): first name, last name, Israeli mobile, email, consent → backend "organic" ----
// Source of these leads: the organic site (not the ad funnel). The backend forwards them to their own Zap.
const C_ERR = { First: 'צריך שם פרטי, לפחות 2 אותיות', Last: 'צריך שם משפחה, לפחות 2 אותיות', Phone: 'מספר נייד ישראלי, 10 ספרות (05X)', Email: 'כתובת אימייל לא תקינה' };
const C_FIELDS = { First: 'c-first', Last: 'c-last', Phone: 'c-phone', Email: 'c-email' };
const cField = (k) => { const el = hasDom && document.getElementById(C_FIELDS[k]); return el ? String(el.value || '').trim() : ''; };
/** A name: at least 2 letters, only letters, spaces, hyphens and apostrophes / geresh. */
export const validName = (x) => (x.match(/\p{L}/gu) || []).length >= 2 && /^[\p{L}][\p{L}\s'׳"״.\-]*$/u.test(x);
/** An email with one @, a dot after it and a domain ending of 2+ letters. */
export const validEmail = (x) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(x);
function cValidate() {
  const e = {};
  if (!validName(cField('First'))) e.First = C_ERR.First;
  if (!validName(cField('Last'))) e.Last = C_ERR.Last;
  if (!LE.normPhone(cField('Phone'))) e.Phone = C_ERR.Phone;
  if (!validEmail(cField('Email'))) e.Email = C_ERR.Email;
  return e;
}
function contactVals(st, set) {
  const er = st.cErrors || {};
  const v = {};
  Object.keys(C_FIELDS).forEach((k) => {
    v['cErr' + k] = !!er[k];
    v['cErr' + k + 'Text'] = er[k] || '';
    v['c' + k + 'Border'] = er[k] ? '#F87171' : '#2E3A63';
    // read the live state: autofill can fill several fields within one frame, before the next render
    v['cClear' + k] = () => { const cur = island.state.cErrors || {}; if (cur[k]) { const n = Object.assign({}, cur); delete n[k]; set({ cErrors: n }); } };
  });
  return Object.assign(v, {
    cSent: !!st.cSent,
    cDoneTitle: 'תודה' + (st.cFirst ? ', ' + st.cFirst : '') + '.',
    cConsent: !!st.cConsent,
    cToggleConsent: () => set({ cConsent: !island.state.cConsent, cErrConsent: false }),
    cErrConsent: !!st.cErrConsent,
    cFailed: !!st.cFailed,
    cSubmitting: !!st.cSubmitting,
    cBusy: String(!!st.cSubmitting),
    cOp: st.cSubmitting ? '0.85' : '1',
    cLabel: st.cSubmitting ? 'שולח…' : 'שליחה',
    cSubmit: (e) => {
      if (e && e.preventDefault) e.preventDefault();
      const cur = island.state;
      if (cur.cSubmitting || cur.cSent) return;
      const errors = cValidate();
      const noConsent = !cur.cConsent;
      if (Object.keys(errors).length || noConsent) {
        LE.ev('form_error', { page: 'info', form: 'contact', fields: Object.keys(errors).concat(noConsent ? ['consent'] : []).join(',') });
        set({ cErrors: errors, cErrConsent: noConsent, cFailed: false });
        const first = Object.keys(C_FIELDS).find((k) => errors[k]);
        if (first) { const el = document.getElementById(C_FIELDS[first]); if (el) el.focus(); }
        return;
      }
      const firstName = cField('First'), lastName = cField('Last');
      const leadId = LE.uuid();
      const eventId = LE.eventId();
      const u = LE.utm();
      const body = {
        source: 'organic-site', lead_id: leadId, ref_lead_id: LE.leadId(), first_name: firstName, last_name: lastName, name: firstName + ' ' + lastName,
        phone: LE.normPhone(cField('Phone')), email: cField('Email'), consent: true,
        utm_source: u.utm_source || '', utm_medium: u.utm_medium || '', utm_campaign: u.utm_campaign || '', utm_content: u.utm_content || '', utm_term: u.utm_term || '', fbclid: u.fbclid || '',
        fbp: LE.fbp(), fbc: LE.fbc(), eventId, page: location.href, userAgent: navigator.userAgent,
      };
      set({ cSubmitting: true, cErrors: {}, cErrConsent: false, cFailed: false });
      LE.track('Lead', { content_name: 'organic-site' }, eventId);
      LE.ev('organic_lead', { page: 'info' });
      const done = () => set({ cSubmitting: false, cSent: true, cFirst: firstName });
      LE.api('organic', body)
        .then((r) => { if (r && r.ok === false && r.error) set({ cSubmitting: false, cFailed: true }); else done(); })
        .catch(() => { LE.beacon('organic', body); done(); }); // network trouble: the beacon still delivers it
    },
  });
}

/** 13 · the terms: an accordion on mobile (one open at a time, "הון הקמה" open first); a table on desktop (CSS). */
function termVals(st, set) {
  const o = st.openTerm == null ? 0 : st.openTerm;
  const r = {};
  for (let i = 0; i < 9; i++) { r['t' + i + 'open'] = String(o === i); r['t' + i + 'tog'] = () => { if (o !== i) ix('ix_term_' + (i + 1)); set({ openTerm: o === i ? -1 : i }); }; }
  return r;
}

const WIDE = '(min-width: 1024px)';

let spyNow = null; // the scroll spy, once mounted

export const island = {
  state: Object.assign(sectionsState(), { playing: false, vsl: false, menuOpen: false, navActive: '', fabHide: false, side: 'apt', cmpIn: false, numT: 1, valI: 1, mapCur: MAP_START, mapView: 'leads', mapAuto: true, zoom: false, openTerm: 0, cErrors: {}, cConsent: false, cSubmitting: false, cSent: false }),
  vals: (st, set, isl) => Object.assign(sectionsVals(st, set, isl, OPTS), navVals(st, set), compareVals(st, set), numbersVals(st, set), valueVals(st, set), mapVals(st, set), termVals(st, set), contactVals(st, set), {
    applyHref: applyHref(),
    wa: LE.whatsappUrl(),
    playing: !!st.playing,
    notPlaying: !st.playing,
    playExplainer: () => { LE.ev('explainer_play', { page: 'info' }); set({ playing: true }); playExplainerNow(isl); },
    // st.wide: the desktop layout (1024px and up) is showing. undefined while pre-rendering: both layouts are rendered.
    // The players exist once, in the layout on screen (their ids are read by the trackers).
    deskOn: st.wide !== false,
    explainerHtml: st.playing && !st.wide ? explainerHtml() : '',
    explainerHtmlD: st.playing && st.wide ? explainerHtml() : '',
    vslPoster: !st.vsl,
    vslPlaying: !!st.vsl,
    vslHtml: st.vsl && !st.wide ? vslHtml() : '',
    vslHtmlD: st.vsl && st.wide ? vslHtml() : '',
    trainMin: '20',
    playVsl: () => set({ vsl: true }),
  }),
  view,
  didMount: (set, isl) => {
    // The training page's demo dashboard feed (sectionsDidMount) is not started here: this page never shows it, and on a
    // phone its ticks re-rendered the whole page every 2.6s, which also made the videos stutter (2026-12-14).
    wireProcessVideo();
    // Desktop or phone layout: follows the window across 1024px.
    if (window.matchMedia) { const mq = window.matchMedia(WIDE); const on = () => { if (mq.matches === isl.state.wide) return; const go = () => { if (mq.matches === isl.state.wide) return; set({ wide: mq.matches }); if (spyNow) spyNow(); }; if (mq.matches) loadDesk().then(go, () => {}); else go(); }; if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on); }
    motionMount(isl);
    // The chapter in view (header and contents), and how far into each chapter the reader is (the progress line under
    // the header: one segment per chapter, filled straight in the DOM, since that strip is data-keep).
    const secs = NAV_IDS.map((id) => document.getElementById(id));
    // While a video plays, the phone header's chapter is written straight in the DOM, without a whole-page render (a
    // render costs up to half a second on a slow phone); the page catches up when the video pauses or ends.
    let navLag = false;
    const patchChap = (cur) => {
      isl.state = Object.assign({}, isl.state, { navActive: cur });
      const nv = navVals(isl.state, set);
      const k = document.querySelector('.nv-k'), tt = document.querySelector('.nv-t'), btn = document.querySelector('.nv-btn');
      if (k) k.textContent = nv.chapKicker;
      if (tt) tt.textContent = nv.chapTitle;
      if (btn) btn.setAttribute('aria-label', nv.menuAria);
      navLag = true;
    };
    const catchUp = () => { if (navLag && !vidPlaying()) { navLag = false; set({}); } };
    document.addEventListener('pause', catchUp, true);
    document.addEventListener('ended', catchUp, true);
    const segs = Array.prototype.slice.call(document.querySelectorAll('.nv-prog b'));
    let raf = 0;
    const spy = () => {
      raf = 0;
      motionFrame();
      let cur = '';
      const tops = secs.map((el) => (el ? el.getBoundingClientRect().top : Infinity));
      NAV_IDS.forEach((id, i) => { if (tops[i] <= ACTIVE_TOP) cur = id; });
      // chapter i runs from its top to the next anchor's top (the last one to the form)
      segs.forEach((b, i) => {
        const top = tops[i + 1], end = tops[i + 2];
        const p = top === Infinity ? 0 : Math.max(0, Math.min(1, (ACTIVE_TOP - top) / Math.max(1, end - top)));
        b.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      });
      // the phone header shows the chapter; on the desktop layout the top menu is marked by motion.js, so the page is
      // only re-rendered for it while the contents sheet is open
      if (cur !== isl.state.navActive && (!isl.state.wide || isl.state.menuOpen)) {
        if (!isl.state.wide && !isl.state.menuOpen && vidPlaying()) patchChap(cur); else set({ navActive: cur });
      }
    };
    spyNow = () => { if (!raf) raf = requestAnimationFrame(spy); };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
    window.addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(spy); });
    spy();
    // The floating booking button hides while the form, the closing section or the footer is on screen.
    if ('IntersectionObserver' in window) {
      const near = new Set();
      const io = new IntersectionObserver((es) => {
        es.forEach((en) => (en.isIntersecting ? near.add(en.target) : near.delete(en.target)));
        const hide = near.size > 0;
        if (hide === isl.state.fabHide) return;
        if (!isl.state.wide) { set({ fabHide: hide }); return; }
        // desktop layout (a bigger page): the button is set straight in the DOM, as the next render would write it, and
        // the state follows, so a render costs no frame here
        isl.state = Object.assign({}, isl.state, { fabHide: hide });
        const fab = document.querySelector('.nv-fab');
        const off = hide || !!isl.state.menuOpen || !!isl.state.zoom;
        if (!fab) return;
        fab.classList.toggle('is-off', off);
        if (off) { fab.setAttribute('aria-hidden', 'true'); fab.setAttribute('tabindex', '-1'); } else { fab.removeAttribute('aria-hidden'); fab.removeAttribute('tabindex'); }
      });
      [document.getElementById(CLOSER[0]), document.getElementById('cta'), document.querySelector('.site-foot')].forEach((el) => { if (el) io.observe(el); });
    }
    // Escape closes the zoomed screenshot, then the contents.
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (isl.state.zoom) { set({ zoom: false }); return; }
      if (isl.state.menuOpen) { set({ menuOpen: false }); const b = document.querySelector('.nv-btn'); if (b) b.focus(); }
    });
    // 09 · the map moves to the next site every 4.5s until the visitor picks one (only while it is on screen).
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sec = document.getElementById('inside');
    let timer = 0;
    const start = () => { if (!timer && !reduce) timer = setInterval(() => { const s = isl.state; if (s.mapAuto && !document.hidden && !vidPlaying()) set({ mapCur: ((SITES[s.mapCur] ? s.mapCur : MAP_START) + 1) % SITES.length }); }, MAP_AUTO_MS); };
    const stop = () => { clearInterval(timer); timer = 0; };
    // 02 · "ליד חדש": a small notification over the map, and a ping on that site's pin. Straight in the DOM (the feed is
    // data-keep), so it never re-renders the page. One note at a time on a phone, two on a wide screen.
    let leadT = 0, leadN = 0;
    const pushLead = () => {
      const box = Array.prototype.find.call(document.querySelectorAll('.a2-feed'), (el) => el.offsetParent);
      if (!box || document.hidden || vidPlaying()) return;
      let list = box.querySelector('.a2-notes');
      if (!list) { list = document.createElement('div'); list.className = 'a2-notes'; box.appendChild(list); }
      const i = (leadN * 7 + 3) % SITES.length;
      const kind = LEAD_KIND[leadN % LEAD_KIND.length];
      leadN += 1;
      const note = document.createElement('div');
      note.className = 'a2-note';
      const dot = document.createElement('i');
      const txt = document.createElement('span');
      const b = document.createElement('b'); b.textContent = 'ליד חדש · ' + kind;
      const sm = document.createElement('small'); sm.textContent = SITES[i][0] + ' · ' + SITES[i][1];
      const now = document.createElement('em'); now.textContent = 'עכשיו';
      txt.appendChild(b); txt.appendChild(sm);
      note.appendChild(dot); note.appendChild(txt); note.appendChild(now);
      list.insertBefore(note, list.firstChild);
      const max = isl.state.wide ? 2 : 1;
      Array.prototype.slice.call(list.children, max).forEach((old) => { if (old.__out) return; old.__out = true; old.classList.add('is-out'); setTimeout(() => old.remove(), 450); });
      const ping = document.createElement('span');
      ping.className = 'a2-ping';
      ping.style.left = PINS[i][0] + '%';
      ping.style.top = PINS[i][1] + '%';
      box.appendChild(ping);
      setTimeout(() => ping.remove(), 1700);
    };
    const leadOn = () => { if (!leadT && !reduce) { leadT = setInterval(pushLead, LEAD_MS); setTimeout(pushLead, 900); } };
    const leadOff = () => { clearInterval(leadT); leadT = 0; };
    if (sec && 'IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((en) => (en.isIntersecting ? (start(), leadOn()) : (stop(), leadOff()))), { threshold: 0.2 }).observe(sec);
    else start();
    // 04 · the comparison rows come in one after the other the first time the table scrolls into view.
    const tbl = document.querySelector('.c2-tbl');
    if (tbl && !reduce && 'IntersectionObserver' in window && tbl.getBoundingClientRect().top > window.innerHeight) {
      set({ cmpIn: 'wait' });
      const tio = new IntersectionObserver((es) => { if (es.some((en) => en.isIntersecting)) { tio.disconnect(); set({ cmpIn: 'go' }); } }, { threshold: 0.2 });
      tio.observe(tbl);
    }
  },
  didRender: () => {
    if (spyNow && island.state.wide && island.state.menuOpen) spyNow(); // desktop contents sheet: mark the chapter now
    motionAfterRender();
    trackExplainer({ page: 'info' });
    const f = document.getElementById('vsl-player');
    if (f && !f.__tracked) { f.__tracked = true; LE.trackVimeo(f, 'vsl-info'); }
    // 09 · keep the selected city chip in view in its scrolling row (mobile), as the mockup does.
    const cur = island.state.mapCur;
    if (island.__lastMapCur !== undefined && island.__lastMapCur !== cur) {
      const row = document.querySelector('.a2-chips');
      const on = row && row.querySelector('[aria-selected="true"]');
      if (row && on) {
        const r = row.getBoundingClientRect(), o = on.getBoundingClientRect();
        const dx = o.left < r.left || o.right > r.right ? (o.left + o.width / 2) - (r.left + r.width / 2) : 0;
        if (dx) row.scrollBy({ left: dx, behavior: 'smooth' });
      }
    }
    island.__lastMapCur = cur;
  },
};

/** info_viewed: the lead opened the site from the personal link. Once per lead per day; never moves last_stage. */
function infoViewed() {
  const lid = LE.leadId();
  if (!lid || !new URLSearchParams(location.search).get('lid')) return;
  const day = new Date().toISOString().slice(0, 10);
  const key = 'info_viewed_' + lid;
  if (LE.get(key) === day) return;
  LE.set(key, day);
  const u = LE.utm();
  LE.beacon('stage', { stage: 'info_viewed', lead_id: lid, at: new Date().toISOString(), page: location.href, utm_campaign: u.utm_campaign || '', utm_content: u.utm_content || '' });
}

// The desktop view code (info-desk.view.js) is loaded only on a wide screen, before the first render there (a phone never
// downloads it). The build pre-renders both layouts. If it fails to load, the page mounts in the phone layout.
let deskReady = null, deskOk = false;
function loadDesk() { if (!deskReady) deskReady = import('./views/info-desk.view.js').then((m) => { setDesk(m.desk); deskOk = true; }, (e) => { deskReady = null; throw e; }); return deskReady; }
if (!hasDom || (window.matchMedia && window.matchMedia(WIDE).matches)) await loadDesk().catch(() => {});

if (hasDom) {
  const root = document.getElementById('app');
  island.state.wide = deskOk && !!(window.matchMedia && window.matchMedia(WIDE).matches);
  // desktop only: chapter 14 (check us) starts on its first question (answer shown, ticked), so its answer panel is never empty
  if (island.state.wide && island.state.ddOpen === -1) { island.state.ddOpen = 0; island.state.ddSeen = [0]; }
  mount(root, island);
  wireWhatsApp(root, () => 'whatsapp-info-page', 'info');
  wireApplyCta(root, 'info');
  // info_nav_<anchor> on every navigation link (header bar, menu, footer), so /dash shows what existing leads look for.
  root.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1 && a.getAttribute('href') !== '#top') LE.ev('info_nav_' + a.getAttribute('href').slice(1), { page: 'info' });
  });
  LE.startPage('view_info');
  LE.track('ViewContent', { content_name: 'info-hub' });
  infoViewed();
  window.__le = island; // screenshot/test hook: __le.set({...}) then __le.render()
}
