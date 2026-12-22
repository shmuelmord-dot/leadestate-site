// Chapter 02 · "ככה זה נראה מבפנים" (package LeadEstate-section02-master 2026-12-21: SPEC-02.md, copy-02.md).
// Two parts under #inside:
//   1. the scan (pinned, driven by the scroll): a sweep over the 124 partners on the map, a lock on the focus site
//      (Charlotte), its leads graph and its month report, then back out to all of them. Track 450vh desktop, 400vh phone.
//   2. the master dashboard (a normal section, clicks): the 4 master numbers, the wall of 124 tiles (3 open, the rest
//      locked), the chosen site's panel, the locked block (a ready-made blurred image, never real text) and the office band.
// The whole chapter is one data-keep block (the island never re-renders it): s02Html() writes it in its final state (scan
// at p = 1, Charlotte chosen), so without JS, with reduced motion or on a desktop lower than 640px everything is there.
// s02Mount() wires it once; s02Frame() is called from the page's one scroll rAF (info.js).
// Data: S02 (generated from data/section02.json by tools/s02-data.mjs): no name or number of a locked site reaches here.
// Words: copy-02.md only (the partner and business-owner terms of 2026-12-21), and no count of the locked sites.
// Per frame only transform and opacity change (and the stage fill, as a transform), except the focus dot and the reticle:
// one element each, sized like the prototype (the dot grows on screen while the rest stay 8px).
// Open questions of 2026-12-21 are previewed with ?opt=<n>b (several: ?opt=7b,10b); without it every answer is A.
import { S02 } from './s02-data.js';
import * as LE from '../js/le.js';
import { applyHref } from './sections.js';

const MO = S02.master, TL = S02.tiles, OPEN = S02.open;
const SLUGS = Object.keys(OPEN);
const FOC = TL.findIndex((t) => t[5] === S02.focus);
const F = OPEN[S02.focus];
const FX = TL[FOC][3], FY = TL[FOC][4];
const STATE_OF = TL.map((t) => String(t[2]).split(', ').pop());
const ST = [0, 0.2, 0.36, 0.6, 0.8];
const STAGES = ['סריקה', 'ננעלים', 'הלידים', 'הכסף', 'כל האתרים'];
const STL = { r: 'עם בעל עסק', s: 'מוכר לידים', p: 'בקידום' };
const STC = { r: '#4ADE80', s: '#4282FA', p: '#C9D2E6' };
const STK = { rented: 'r', selling: 's', promotion: 'p' };
// the data month (asOf.month, "2026-11") in the copy: "לידים בנובמבר", "לעומת אוקטובר", "דוח נובמבר", NOV
const HE_M = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const EN_M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MI = Math.max(0, (+String(S02.asOf.month || '').split('-')[1] || 11) - 1);
const MON = HE_M[MI], PREV = HE_M[(MI + 11) % 12], MON_EN = EN_M[MI];

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const num = (n) => Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ltr = (s) => '<bdi dir="ltr">' + esc(s) + '</bdi>';
/** "22 בספטמבר 2025" → "מספטמבר 2025" */
const fromDate = (s) => { const m = /^\d+\s+ב(\S+)\s+(\d{4})$/.exec(String(s || '').trim()); return m ? 'מ' + m[1] + ' ' + m[2] : 'מ-' + s; };
const LOCK = (n) => '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
const MARK = 'assets/img/icon-leadestate-app.svg';
const lockImg = (slug, k) => 'assets/img/s02/' + slug + '-' + k + '.webp';
const st = (o) => STK[o.status] || 'p';
const OFFICE = 'apply?type=office', ZOOM = 'apply?type=zoom';

// ---------------------------------------------------------------- the open questions (?opt=7b,10b), A without it
const hasDom = typeof document !== 'undefined';
const OPT = hasDom ? (new URLSearchParams(location.search).get('opt') || '').toLowerCase().split(/[\s,]+/).filter(Boolean) : [];
export const optB = (n) => OPT.indexOf(n + 'b') >= 0;
/** The lines outside chapter 02 that question 5 is about: today's text (A) unless ?opt=5b (question 4, the hero bullet, Shmuel settled 2026-12-21: "120+ שותפים פעילים"). */
export const OUTSIDE = {
  officeLine: optB(5) ? 'לא וובינר בזום. בוא לרעננה ותראה הכול מבפנים.' : 'לא וובינר בזום. בוא לרעננה ותראה את הדשבורדים בלייב.',
  faqLive: optB(5) ? 'כן. במשרד שלנו ברעננה, התעשייה 15, תראה הכול מבפנים.' : '',
};

// ---------------------------------------------------------------- the scan, at p = 1
const REPORT = (() => {
  const r = F.report;
  return [[r[0][0], money(r[0][1])], [r[1][0], money(r[1][1])], [r[2][0], money(r[2][1])],
    ['לשותף (60%)', '<span data-v="inv2">' + money(F.inv) + '</span> · ₪' + num(F.inv_ils)], ['לחברה (40%)', money(F.co)]];
})();
const MX = Math.max(1, Math.max.apply(null, F.leads));
const STATES_ALL = new Set(STATE_OF).size;

// The chapter's headers are the site's own (2026-12-21, Shmuel: the chapter must look like the rest of the site): on a
// desktop the .dkv .dk-head of info-desk.css (label in a box, 52px heading whose words rise one by one, motion.js), on a
// phone or tablet the .pg .lbl / .h2 / .sub of info.css ("02 · …", 30px), above the pinned scan as in chapter 04.
const words = (t) => t.split(' ').map((w, i) => '<span class="wr"><span class="wi" style="--d:' + (0.08 + i * 0.045).toFixed(3) + 's">' + w + '</span></span>').join(' ');
const LBL = 'ככה זה נראה מבפנים', H_SCAN = 'כל ליד וכל דולר, מול העיניים שלך.';
const LBL_M = 'המאסטר דשבורד', H_M = 'שלושה שותפים פתוחים לך כאן. את כל השאר רואים בפגישה.';
const SUB_M = 'זה המאסטר שאנחנו מנהלים בו את כל השותפים. פתחנו לך שלושה, אחד מכל שלב';
const dkHead = (lbl, tag, h, lead) => '<div class="dkv"><div class="dk-head"><div class="dk-lbl"><span class="n">02</span><span>' + lbl + '</span></div><' + tag + ' class="dk-h2">' + words(h) + '</' + tag + '>' + (lead ? '<p class="dk-lead">' + lead + '</p>' : '') + '</div></div>';
const pgHead = (cls, lbl, tag, h, sub) => '<div class="pg s2-mh ' + cls + '"><div class="lbl">02 · ' + lbl + '</div><' + tag + ' class="h2">' + h + '</' + tag + '>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';

function scanHtml() {
  const cap = (i, inner) => '<div class="s2-cap' + (i === 4 ? ' s2-on' : '') + '">' + inner + '</div>';
  const pins = TL.map((t, i) => {
    const me = i === FOC, s = t[0];
    return '<span class="s2-cp s2-' + s + ' s2-hit s2-amb' + (me ? ' s2-me' : '') + '" style="left: ' + t[3] + '%; top: ' + t[4] + '%' + '' + '">'
      + '<i></i><span class="s2-pg3" style="animation-delay: ' + (((t[3] + 7) / 107) * 5).toFixed(2) + 's"></span>' + (me ? '<span class="s2-rg" hidden></span>' : '') + '</span>';
  }).join('');
  const bars = F.leads.map((v, i) => {
    const last = i === F.leads.length - 1;
    return '<div class="s2-b s2-in' + (F.rent_i !== null && i < F.rent_i ? ' s2-pre' : '') + '"><em>' + (last ? v : '') + '</em><i style="--v: ' + Math.max(0.02, v / MX).toFixed(3) + '"></i>'
      + '<span>' + (i % 2 === 0 || last ? esc(F.months[i]) : '') + '</span></div>';
  }).join('');
  const rows = REPORT.map((r, j) => '<div class="s2-rp' + (j === 2 ? ' s2-k' : '') + (j === 3 ? ' s2-inv' : '') + '"><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b></div>').join('');
  const ticks = STAGES.map((t, i) => '<button class="s2-btn" type="button" aria-pressed="' + (i === 4) + '"><span class="s2-tr"><i></i></span>' + t + '</button>').join('');
  const rentI = F.rent_i === null ? 0 : F.rent_i / F.leads.length;
  return '<div class="s2-track"><div class="s2-stick s2-pg"><div class="s2-cs">'
    + '<div class="s2-grid"><div class="s2-side">'
    + '<div class="s2-head">' + dkHead(LBL, 'h2', H_SCAN) + '</div>'
    + '<div class="s2-caps">'
    + cap(0, '<span class="s2-k">01 · SCAN</span><span class="s2-num"><span data-v="n">' + MO.partners + '</span><span class="s2-of">/' + MO.partners + '</span></span><span class="s2-big">שותפים פעילים, חיים במדינת ישראל</span><p>ומרוויחים בדולרים מבעלי עסקים בארה״ב. כל נקודה היא נכס של שותף: נישה אחת בעיר אחת, והמספרים למטה מצטברים.</p>')
    + cap(1, '<span class="s2-k">02 · LOCK</span><span class="s2-big">' + ltr(F.name) + '</span><span class="s2-sub">' + esc(F.trade) + ' · ' + ltr(F.city) + '</span><p>ננעלים על נכס פעיל: בעל עסק ' + esc(F.trade) + ' מקומי מקבל ממנו לידים ופגישות כל חודש.</p>')
    + cap(2, '<span class="s2-k">03 · LEADS</span><span class="s2-num" data-v="leads">' + F.nov + '</span><span class="s2-big">לידים ב' + MON + '.</span><p><span data-v="launch">' + F.since_launch + '</span> לידים מאז ההשקה. ' + fromDate(F.launched) + ' האתר עלה בגוגל, ו' + fromDate(F.rented_since) + ' בעל עסק מקומי מקבל את הלידים.</p>')
    + cap(3, '<span class="s2-k">04 · MONEY</span><span class="s2-num s2-blue" data-v="inv">' + money(F.inv) + '</span><span class="s2-big">לשותף ב' + MON + ', מהאתר הזה.</span><p>בעל העסק משלם ' + money(F.report[0][1]) + ' בחודש. אחרי ' + money(-F.report[1][1]) + ' עלויות ישירות, 60% מהרווח הנקי הולכים לשותף. מצטבר עד היום: <span data-v="cum">' + money(F.inv_cum) + '</span>.</p><span class="s2-disc">נתוני ביצוע בפועל · לא הבטחה לתשואה</span>')
    + cap(4, '<span class="s2-k">05 · ALL SITES</span><span class="s2-big">וככה נראים כל ' + MO.partners + ' השותפים.</span><p>אצל ' + MO.businessOwners + ' כבר עובד בעל עסק אמריקאי, ' + MO.selling + ' מוכרים לידים, ו-' + MO.early + ' עדיין בתחילת העשייה. גלול למטה ותראה שלושה מהם מבפנים.</p>')
    + '</div></div>'
    + '<div class="s2-crw"><div class="s2-cr">'
    + '<div class="s2-cr-top"><div class="s2-cr-brand"><img loading="lazy" decoding="async" src="' + MARK + '" alt="" width="26" height="26"><b>LEADESTATE</b><span class="s2-d">מאסטר דשבורד</span></div>'
    + '<div class="s2-leg"><span><i style="background: #4ADE80"></i>' + STL.r + '</span><span><i style="background: #4282FA"></i>' + STL.s + '</span><span><i style="box-shadow: inset 0 0 0 2px #8D97B5"></i>' + STL.p + '</span></div></div>'
    + '<div class="s2-cr-body">'
    + '<div class="s2-inner" style="transform-origin: ' + FX + '% ' + FY + '%">'
    + '<div class="s2-map" role="img" aria-label="מפת ' + MO.partners + ' השותפים"><img loading="lazy" decoding="async" class="s2-tiles" src="assets/img/s02/us-map-tiles.svg" alt="" width="1000" height="620">' + pins
    + '<div class="s2-ret" aria-hidden="true" style="left: ' + FX + '%; top: ' + FY + '%; opacity: 0"><b></b><b></b><b></b><b></b></div></div></div>'
    + '<div class="s2-sweep2" aria-hidden="true" style="opacity: 0"></div><div class="s2-sweep2 s2-amb s2-run" aria-hidden="true"></div>'
    + '<span class="s2-scan" aria-hidden="true">SCAN · ' + MO.partners + ' SITES · ' + MO.states + ' STATES</span>'
    + '<span class="s2-lock" aria-hidden="true" style="opacity: 0">TARGET LOCKED · ' + esc(F.name.toUpperCase()) + '</span>'
    + '<div class="s2-dim" style="opacity: 0"></div>'
    + '<div class="s2-ww s2-w1" aria-hidden="true" style="opacity: 0; transform: translateY(40px)">'
    + '<div class="s2-hd"><div class="s2-col"><b>' + esc(F.name) + '</b><span>לידים לפי חודש · כל שיחה וטופס מגוגל וממנועי ה-AI</span></div><span class="s2-live"><i></i>LIVE</span></div>'
    + '<div class="s2-wst"><div class="s2-col"><span class="s2-wl">לידים ב' + MON + '</span><span class="s2-wn s2-blue" data-v="leads2">' + F.nov + '</span><span class="s2-wup">▲ ' + F.d_oct + ' לעומת ' + PREV + '</span></div>'
    + '<div class="s2-col"><span class="s2-wl">לידים מאז ההשקה</span><span class="s2-wn" data-v="launch2">' + F.since_launch + '</span></div></div>'
    + '<div class="s2-bars"><div class="s2-rline" style="left: calc(14px + (100% - 28px) * ' + rentI.toFixed(4) + ')' + (F.rent_i === null ? '; display: none' : '') + '"><span>בעל עסק הצטרף · ' + money(F.rent) + '</span></div>' + bars + '</div></div>'
    + '<div class="s2-ww s2-w2" aria-hidden="true" style="opacity: 0; transform: translateY(40px)">'
    + '<div class="s2-hd"><div class="s2-col"><b>דוח ' + MON + '</b><span>כך מתחלק הכסף החודש</span></div><span class="s2-live"><i></i>' + MON_EN + '</span></div>' + rows + '</div>'
    + '</div>'
    + '<div class="s2-strip4">'
    + '<div><b><span data-v="sn">' + MO.partners + '</span><span class="s2-of">/' + MO.partners + '</span></b><span><span class="s2-d">שותפים פעילים</span><span class="s2-m">שותפים</span></span></div>'
    + '<div><b class="s2-green" data-v="sr">' + MO.businessOwners + '</b><span><span class="s2-d">בעלי עסקים שעובדים איתנו</span><span class="s2-m">בעלי עסקים</span></span></div>'
    + '<div><b data-v="sl">' + num(MO.leadsNov) + '</b><span>לידים ב' + MON + '</span></div>'
    + '<div><b data-v="sst">' + STATES_ALL + '</b><span><span class="s2-d">מדינות בארה״ב</span><span class="s2-m">מדינות</span></span></div>'
    + '</div></div></div></div>'
    + '<div class="s2-ticks" role="group" aria-label="שלבי הסצנה">' + ticks + '</div>'
    + '</div></div></div>';
}

// ---------------------------------------------------------------- the master, Charlotte chosen
function siteVals(o) {
  const s = st(o);
  return {
    s, name: o.name, stl: STL[s], meta: esc(o.trade) + ' · ' + ltr(o.city),
    dOct: o.d_oct > 0 ? '▲ ' + o.d_oct + ' לעומת ' + PREV : 'עדיין אין לידים', launched: 'הושק ב-' + o.launched,
    rentLbl: s === 'r' ? 'תשלום חודשי' : 'סטטוס', rentSub: s === 'r' ? 'מבעל העסק, מאז ' + o.rented_since : s === 's' ? 'לידים בחודש עד שבעל עסק מצטרף' : 'האתר עולה בדירוג בגוגל',
    rentText: (v) => (s === 'r' ? money(v) : s === 's' ? o.progress + '/15' : 'בקידום'),
    v: { nov: o.nov, launch: o.since_launch, rent: o.rent || 0, gross: o.gross, inv: o.inv_cum, ils: o.inv_cum_ils },
  };
}
function barsHtml(o) {
  const mx = Math.max(1, Math.max.apply(null, o.leads)), n = o.leads.length;
  return o.leads.map((x, i) => '<div class="m2-b' + (o.rent_i === null || i < o.rent_i ? ' m2-pre' : '') + '"><em>' + (i === n - 1 ? x : '') + '</em><i style="--v: '
    + Math.max(x ? 0.02 : 0, x / mx).toFixed(3) + '"></i><span>' + (n < 10 || i % 2 === 0 || i === n - 1 ? esc(o.months[i]) : '') + '</span></div>').join('');
}
const chartLabel = (o) => 'לידים לפי חודש, ' + o.months.map((m, i) => m + ': ' + o.leads[i]).join(', ');
const rlLeft = (o) => (o.rent_i === null ? '0%' : 'calc((100% / ' + o.leads.length + ') * ' + o.rent_i + ')');
const rlText = (o) => 'בעל עסק הצטרף · ' + money(o.rent);
const tileTip = (t, open) => esc(t[1]) + ' · ' + ltr(t[2]) + ' · ' + (open ? 'לחץ לפתיחה' : 'נפתח בפגישה');
const WALL_LABEL = MO.partners + ' שותפים: אצל ' + MO.businessOwners + ' עובד בעל עסק, ' + MO.selling + ' מוכרים לידים, ' + MO.early + ' בקידום. שלושה פתוחים לצפייה, השאר נפתחים בפגישה';

function masterHtml() {
  const v = siteVals(F);
  const kpi = (lbl, val, sub, color) => '<div><small>' + lbl + '</small><b' + (color ? ' style="color: ' + color + '"' : '') + ' data-cu>' + val + '</b><em>' + sub + '</em></div>';
  const tiles = TL.map((t) => {
    if (t[5]) {
      const on = t[5] === S02.focus;
      return '<button class="m2-btn m2-tl m2-' + t[0] + ' m2-op' + (on ? ' m2-on' : '') + '" type="button" data-s="' + t[5] + '" aria-pressed="' + on + '" aria-label="' + esc(t[1] + ' · ' + t[2] + ' · לחץ לפתיחה') + '"><span class="m2-tt" aria-hidden="true">' + tileTip(t, true) + '</span></button>';
    }
    return '<span class="m2-tl m2-' + t[0] + ' m2-lk" aria-hidden="true"><span class="m2-tt">' + tileTip(t, false) + '</span></span>';
  }).join('');
  const chips = SLUGS.map((k) => { const o = OPEN[k], s = st(o); return '<button class="m2-btn m2-sw" type="button" data-s="' + k + '" aria-pressed="' + (k === S02.focus) + '"><i style="background: ' + STC[s] + '"></i>' + ltr(o.city.split(',')[0]) + ' · ' + STL[s] + '</button>'; }).join('');
  return '<div class="m2-pg"><div class="m2-sec">'
    + '<div class="m2-head">' + dkHead(LBL_M, 'h3', H_M, SUB_M + ': ' + STL.r + ', ' + STL.s + ' ו' + STL.p + '.') + pgHead('', LBL_M, 'h3', H_M, SUB_M + '.') + '</div>'
    + '<div class="m2-app"><div class="m2-abar"><div class="m2-abl"><div class="m2-wm"><img loading="lazy" decoding="async" src="' + MARK + '" alt="" width="28" height="28"><b>Lead<span>Estate</span></b></div><span class="m2-crumb"><b>מאסטר דשבורד</b></span></div>'
    + '<span class="m2-asof"><i></i>' + esc(S02.asOf.label) + '</span></div>'
    + '<div class="m2-body">'
    + '<div class="m2-kb"><div class="m2-kpis m2-k4">'
    + kpi('שותפים פעילים', num(MO.partners), 'חיים במדינת ישראל', '')
    + kpi('בעלי עסקים בארה״ב שעובדים איתנו', num(MO.businessOwners), 'מקבלים מאיתנו לידים ופגישות', '#15803D')
    + kpi('לידים ב' + MON, num(MO.leadsNov), 'שיחות וטפסים מכל האתרים', '')
    + kpi('מדינות בארה״ב', num(MO.states), MO.cities + ' ערים', '')
    + '</div><span class="m2-disc">נתוני ביצוע בפועל, מתוך המאסטר דשבורד שלנו</span></div>'
    + '<div class="m2-pnl m2-wp"><div class="m2-wh"><div class="m2-col"><h4>כל ' + MO.partners + ' השותפים</h4><span class="m2-sb">כל ריבוע הוא שותף אחד. שלושה פתוחים לך, השאר נפתחים בפגישה.</span></div>'
    + '<div class="m2-wleg"><span><i style="background: #4ADE80"></i>' + STL.r + ' ' + MO.businessOwners + '</span><span><i style="background: #4282FA"></i>' + STL.s + ' ' + MO.selling + '</span><span><i style="box-shadow: inset 0 0 0 2px #C9D2E6"></i>' + STL.p + ' ' + MO.early + '</span><span>' + LOCK(13) + 'נעול עד הפגישה</span></div></div>'
    + '<div class="m2-wall" role="group" aria-label="' + esc(WALL_LABEL) + '">' + tiles + '</div>'
    + '<div class="m2-opn" role="group" aria-label="השותפים הפתוחים">' + chips + '</div></div>'
    + '<div class="m2-site" aria-live="polite">'
    + '<div class="m2-nm"><div class="m2-nmr"><span class="m2-name" data-m="name">' + esc(v.name) + '</span><span class="m2-chip m2-' + v.s + '" data-m="chip">' + v.stl + '</span></div>'
    + '<span class="m2-meta"><span data-m="meta">' + v.meta + '</span> · רשום על שם השותף</span></div>'
    + '<div class="m2-kpis">'
    + '<div><small>לידים ב' + MON + '</small><b style="color: #2E59F4" data-m="nov">' + num(v.v.nov) + '</b><em class="m2-up" data-m="dOct">' + v.dOct + '</em></div>'
    + '<div><small>לידים מאז ההשקה</small><b data-m="launch">' + num(v.v.launch) + '</b><em data-m="launched">' + esc(v.launched) + '</em></div>'
    + '<div><small data-m="rentLbl">' + v.rentLbl + '</small><b data-m="rent">' + v.rentText(v.v.rent) + '</b><em data-m="rentSub">' + esc(v.rentSub) + '</em></div>'
    + '<div><small>הכנסה מצטברת</small><b data-m="gross">' + money(v.v.gross) + '</b><em>ברוטו, מכל החודשים</em></div>'
    + '<div><small>חלק השותף מצטבר</small><b style="color: #2E59F4" data-m="inv">' + money(v.v.inv) + '</b><em data-m="ils">₪' + num(v.v.ils) + ' · 60% מהרווח הנקי</em></div>'
    + '</div>'
    + '<span class="m2-disc">נתוני ביצוע בפועל · לא הבטחה לתשואה · שער ' + S02.asOf.usdIls + ' ₪ לדולר</span>'
    + '<div class="m2-g2"><div class="m2-pnl"><h4>לידים לפי חודש</h4><span class="m2-sb">כל שיחה וטופס שהגיעו מגוגל וממנועי ה-AI, מיום ההשקה</span>'
    + '<div class="m2-ch" role="img" aria-label="' + esc(chartLabel(F)) + '"><div class="m2-rl" style="left: ' + rlLeft(F) + '; opacity: ' + (F.rent_i === null ? 0 : 1) + '"><span>' + rlText(F) + '</span></div>' + barsHtml(F) + '</div>'
    + '<div class="m2-lgd"><span><i style="background: #9DB6FF"></i>לפני בעל עסק</span><span><i style="background: #2E59F4"></i>עם בעל עסק</span></div></div>'
    + '<div class="m2-lockw"><div class="m2-blur m2-im" aria-hidden="true"><picture><source media="(max-width: 1023px)" srcset="' + lockImg(S02.focus, 'mobile') + '"><img src="' + lockImg(S02.focus, 'desktop') + '" alt="" loading="lazy" decoding="async"></picture></div>'
    + '<div class="m2-ov"><span class="m2-lic">' + LOCK(22) + '</span><b>את הלידים והנתונים של כלל השותפים שלנו נפתח לך בפגישה.</b>'
    + '<p>במשרד ברעננה, פנים מול פנים.</p>'
    + '<a class="m2-cta" href="' + OFFICE + '" data-cta="section02-lock-office">לקביעת פגישה במשרד</a><a class="m2-cta2" href="' + ZOOM + '" data-cta="section02-lock-zoom">או שיחת היכרות קצרה בזום</a></div></div>'
    + '</div></div>'
    + '<div class="m2-band"><div><b>בפגישה נראה לך מבפנים את כל בעלי העסקים שעובדים איתנו בארה״ב, ואת כל הלידים והנתונים.</b><p>במשרד ברעננה, פנים מול פנים.</p></div>'
    + '<a class="m2-cta" href="' + OFFICE + '" data-cta="section02-band-office">לקביעת פגישה במשרד</a></div>'
    + '</div></div></div></div>';
}

/** The whole chapter (info.view.js puts it in place of the old #inside). */
export function s02Html() {
  return '<section id="inside" class="s2-sec" data-keep aria-label="ככה זה נראה מבפנים">' + pgHead('s2-mh-scan', LBL, 'h2', H_SCAN) + scanHtml() + masterHtml() + '</section>';
}

// ---------------------------------------------------------------- the scan: one frame
const WIDE = hasDom && window.matchMedia ? window.matchMedia('(min-width: 1024px)') : { matches: false };
let S = null; // the scan's elements and measures

function put(el, k, v) { // a style write, skipped when nothing changes
  const c = el.__s2 || (el.__s2 = {});
  if (c[k] === v) return;
  c[k] = v;
  if (k.charCodeAt(0) === 45) el.style.setProperty(k, v); else el.style[k] = v;
}
function txt(el, v) { if (el && el.__t !== v) { el.__t = v; el.textContent = v; } }
function cls(el, v) { if (el.__c !== v) { el.__c = v; el.className = v; } }

function collect(root) {
  const q = (s) => root.querySelector(s), qa = (s) => Array.prototype.slice.call(root.querySelectorAll(s));
  const v = {};
  qa('[data-v]').forEach((el) => { el.__fin = el.textContent; (v[el.getAttribute('data-v')] = v[el.getAttribute('data-v')] || []).push(el); });
  const pins = qa('.s2-cp');
  return {
    root, track: q('.s2-track'), stick: q('.s2-stick'), inner: q('.s2-inner'), map: q('.s2-map'),
    pins, me: pins[FOC], rg: q('.s2-rg'), ret: q('.s2-ret'),
    sweep: q('.s2-sweep2:not(.s2-amb)'), amb: q('.s2-sweep2.s2-amb'), lock: q('.s2-lock'), dim: q('.s2-dim'),
    w1: q('.s2-w1'), w2: q('.s2-w2'), bars: qa('.s2-bars .s2-b'), rline: q('.s2-rline'), rows: qa('.s2-rp'),
    caps: qa('.s2-cap'), v, ticks: qa('.s2-ticks button'), fills: qa('.s2-ticks .s2-tr i'),
    p: -1, pinned: false,
  };
}
// 8b: on a screen too low for the scene (a phone with less than SHORT px under the header) the scan is not pinned. Decided
// again only when the width changes: Safari's bars change the height while scrolling, and the pin must not come and go.
const SHORT = 600;
let shortW = -1, shortNow = false;
function measure() {
  if (!S) return;
  const d = document.documentElement;
  const head = document.querySelector('header.site-head');
  // 7b: the header slides away while the scene is on screen, so the scene starts at the top of the screen
  const top = optB(7) || !head ? 0 : Math.round(head.getBoundingClientRect().height);
  put(S.root, '--s2-top', top + 'px');
  const motion = WIDE.matches ? d.hasAttribute('data-mo-pin') : d.hasAttribute('data-mo');
  if (window.innerWidth !== shortW) { shortW = window.innerWidth; shortNow = window.innerHeight - top < SHORT; }
  const short = optB(8) && !WIDE.matches && shortNow;
  S.root.classList.toggle('s2-short', short);
  S.pinned = motion && !short;
  const r = S.track.getBoundingClientRect();
  S.top = top;
  S.trackTop = r.top + window.scrollY;
  S.range = Math.max(1, S.track.offsetHeight - S.stick.offsetHeight);
  S.wide = WIDE.matches;
  S.Z = S.wide ? 2.6 : 2.2; S.R = S.wide ? 150 : 110;
  put(S.ret, 'width', S.R + 'px'); put(S.ret, 'height', S.R + 'px');
  // each running number holds its final width (as motion.js does for the page's other numbers), so counting moves
  // nothing around it and no layout shift is recorded
  Object.keys(S.v).forEach((key) => S.v[key].forEach((el) => {
    const now = el.textContent;
    el.style.minWidth = '';
    el.textContent = el.__fin;
    el.style.minWidth = el.getBoundingClientRect().width.toFixed(2) + 'px';
    el.textContent = now;
  }));
  S.p = -1;
}
function progress() {
  if (!S.pinned) return S.forced === undefined ? 1 : S.forced;
  return clamp((window.scrollY + S.top - S.trackTop) / S.range);
}

function paint(p) {
  const s = S, fin = p >= 0.97;
  const stage = p < ST[1] ? 0 : p < ST[2] ? 1 : p < ST[3] ? 2 : p < ST[4] ? 3 : 4;
  const sw = -7 + 107 * clamp(p / 0.2);
  const z = ease(clamp((p - 0.2) / 0.14)), zo = ease(clamp((p - 0.8) / 0.08)), zf = z * (1 - zo), k = 1 + s.Z * zf;
  // the dots: lit by the sweep, faded during the zoom, the focus dot grows on screen while the rest stay 8px
  let n = 0, nr = 0;
  const states = new Set();
  put(s.map, '--q', (1 / k).toFixed(4)); put(s.map, '--hl', ((8 + 6 * k) / 14).toFixed(4)); put(s.map, '--pg', ((1 + k) / 2).toFixed(4));
  const opOn = (1 - 0.88 * zf).toFixed(2);
  for (let i = 0; i < TL.length; i++) {
    const t = TL[i], me = i === FOC, on = p >= 0.2 || t[3] <= sw + 4;
    if (on) { n++; if (t[0] === 'r') nr++; states.add(STATE_OF[i]); }
    const el = s.pins[i];
    put(el, 'opacity', !on ? '0.14' : me ? '1' : opOn);
    cls(el, 's2-cp s2-' + t[0] + (on ? ' s2-hit' : '') + (me ? ' s2-me' : '') + (me && zf > 0.3 ? ' s2-f' : '') + (fin ? ' s2-amb' : ''));
  }
  // the focus dot: 9px, grown on screen to 9 + 9zf px by a scale; its halo, ring and glow kept at the prototype's size on
  // screen (there they sit in the zoomed map). No layout change during the scroll, so no layout shift.
  const g1 = 1 + zf;
  put(s.me, '--m', (g1 / k).toFixed(4)); put(s.me, '--mh', ((9 * g1 + 6 * k) / (15 * g1)).toFixed(4));
  put(s.me, '--mr', ((9 * g1 + 12 * k) / (21 * g1)).toFixed(4)); put(s.me, '--g', (k / g1).toFixed(4));
  put(s.me, '--mp', ((9 * g1 + 8 * k) / (17 * g1)).toFixed(4));
  // line widths of the ping and the ring: 2px in the zoomed map, as in the prototype
  put(s.me, '--pb', ((17 * k) / (9 * g1 + 8 * k)).toFixed(4)); put(s.me, '--rb', ((21 * k) / (9 * g1 + 12 * k)).toFixed(4));
  // the ring appears at the lock and its pulse starts there (as in the prototype, where it is created then)
  if (s.rg) { const ring = zf > 0.5; if (s.rg.hidden === ring) s.rg.hidden = !ring; }
  put(s.inner, 'transform', 'translate(' + ((50 - FX) * zf).toFixed(3) + '%, calc(-50% + ' + ((50 - FY) * zf).toFixed(3) + '%)) scale(' + k.toFixed(4) + ')');
  // the reticle: R px shrunk by a scale to (R - .55R·zf) on screen; its corners are inset shadows, 2px in the zoomed map
  const rs = (1 - 0.55 * zf) / k;
  put(s.ret, 'transform', 'translate(-50%, -50%) scale(' + rs.toFixed(4) + ')'); put(s.ret, '--bw', (2 / rs).toFixed(3) + 'px');
  put(s.ret, 'opacity', (z * (1 - zo)).toFixed(2));
  put(s.lock, 'opacity', zf > 0.85 && stage === 1 ? '1' : '0');
  put(s.sweep, 'transform', 'translateX(' + ((sw / 7) * 100).toFixed(2) + '%)'); put(s.sweep, 'opacity', stage === 0 ? '1' : '0');
  cls(s.amb, 's2-sweep2 s2-amb' + (fin ? ' s2-run' : ''));
  // the two windows
  const e3 = ease(clamp((p - 0.36) / 0.07)), e4 = ease(clamp((p - 0.6) / 0.07)), out = ease(clamp((p - 0.8) / 0.06));
  const win = (el, e, f) => { put(el, 'opacity', (e * (1 - out) * f).toFixed(3)); put(el, 'transform', 'translateY(' + ((1 - e) * 60 + out * 40).toFixed(1) + 'px)'); };
  win(s.w1, e3, 1 - (1 - (s.wide ? 0.55 : 0)) * e4);
  win(s.w2, e4, 1);
  put(s.dim, 'opacity', (0.4 * Math.max(e3, e4) * (1 - out)).toFixed(3));
  const nb = Math.round(F.leads.length * clamp((p - 0.39) / 0.17));
  s.bars.forEach((b, i) => { const want = 's2-b' + (i < nb ? ' s2-in' : '') + (F.rent_i !== null && i < F.rent_i ? ' s2-pre' : ''); cls(b, want); });
  if (s.rline) put(s.rline, 'opacity', F.rent_i !== null && nb > F.rent_i ? '1' : '0');
  const lk = clamp((p - 0.42) / 0.14);
  const leadsN = String(Math.round(F.nov * lk)), launchN = String(Math.round(F.since_launch * lk));
  s.rows.forEach((r, j) => { const e = ease(clamp((p - 0.62 - j * 0.03) / 0.05)); put(r, 'opacity', e.toFixed(2)); put(r, 'transform', 'translateX(' + (-18 * (1 - e)).toFixed(1) + 'px)'); });
  const im = ease(clamp((p - 0.7) / 0.08));
  // numbers: the leads of the lit dots are a share of the month's total (no per-site number reaches the page)
  const V = s.v, all = (key, val) => (V[key] || []).forEach((el) => txt(el, val));
  all('n', String(n)); all('sn', String(n)); all('sr', String(nr)); all('sst', String(states.size));
  all('sl', num((MO.leadsNov * n) / MO.partners));
  all('leads', leadsN); all('leads2', leadsN); all('launch', launchN); all('launch2', launchN);
  all('inv', money(F.inv * im)); all('inv2', money(F.inv * im)); all('cum', money(F.inv_cum * im));
  // captions and the stage bar
  s.caps.forEach((c, i) => cls(c, 's2-cap' + (i === stage ? ' s2-on' : '')));
  s.ticks.forEach((b, i) => {
    const a = ST[i], e = i < 4 ? ST[i + 1] : 1;
    put(s.fills[i], 'transform', 'scaleX(' + clamp((p - a) / (e - a)).toFixed(3) + ')');
    const on = String(i === stage);
    if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
  });
  // 7b: the header steps aside while the pinned scene fills the screen
  if (optB(7)) document.documentElement.toggleAttribute('data-s2-head-off', s.pinned && s.inView);
}

/** One frame, from the page's scroll rAF. */
export function s02Frame() {
  if (!S || !S.track.isConnected) return;
  if (optB(7)) {
    const y = window.scrollY;
    const inView = S.pinned && y >= S.trackTop - 1 && y <= S.trackTop + S.range;
    if (inView !== S.inView) { S.inView = inView; S.p = -1; }
  }
  const p = progress();
  if (p === S.p) return;
  S.p = p;
  paint(p);
}

// ---------------------------------------------------------------- the master: choosing a site
let cur = S02.focus, curV = null, tweenRaf = 0;
const seen = {};
function choose(M, slug, fromChip) {
  if (!OPEN[slug] || slug === cur) return;
  const o = OPEN[slug], v = siteVals(o), q = (k) => M.querySelector('[data-m="' + k + '"]');
  if (!seen[slug]) { seen[slug] = 1; LE.ev('ix_master_site', { page: 'info', site: slug }); }
  const from = curV || siteVals(OPEN[cur]).v;
  cur = slug;
  M.querySelectorAll('[data-s]').forEach((b) => {
    const on = b.getAttribute('data-s') === slug;
    b.setAttribute('aria-pressed', String(on));
    if (b.classList.contains('m2-tl')) b.classList.toggle('m2-on', on);
    if (on && fromChip !== undefined && b.classList.contains('m2-sw') && !WIDE.matches) {
      const bar = b.parentElement, br = bar.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (r.left < br.left || r.right > br.right) bar.scrollTo({ left: bar.scrollLeft + (r.left - br.left) - (br.width - r.width) / 2, behavior: 'smooth' });
    }
  });
  // what changes at once: the name, the chip, the lines, the graph, the locked image
  q('name').textContent = o.name;
  const chip = q('chip'); chip.className = 'm2-chip m2-' + v.s; chip.textContent = v.stl;
  q('meta').innerHTML = v.meta;
  q('dOct').textContent = v.dOct; q('launched').textContent = v.launched; q('rentLbl').textContent = v.rentLbl; q('rentSub').textContent = v.rentSub;
  const ch = M.querySelector('.m2-ch'), rl = ch.querySelector('.m2-rl');
  ch.setAttribute('aria-label', chartLabel(o));
  // reuse the bars by position (their height moves, as in the prototype), add or drop the rest
  const tmp = document.createElement('div'); tmp.innerHTML = barsHtml(o);
  const want = Array.prototype.slice.call(tmp.children), have = Array.prototype.slice.call(ch.querySelectorAll('.m2-b'));
  want.forEach((w, i) => {
    const h = have[i];
    if (!h) { ch.appendChild(w); return; }
    h.className = w.className;
    h.querySelector('em').textContent = w.querySelector('em').textContent;
    h.querySelector('span').textContent = w.querySelector('span').textContent;
    h.querySelector('i').style.setProperty('--v', w.querySelector('i').style.getPropertyValue('--v'));
  });
  have.slice(want.length).forEach((h) => h.remove());
  rl.style.left = rlLeft(o); rl.style.opacity = o.rent_i === null ? '0' : '1';
  rl.querySelector('span').textContent = rlText(o);
  const pic = M.querySelector('.m2-lockw picture');
  pic.querySelector('source').srcset = lockImg(slug, 'mobile'); pic.querySelector('img').src = lockImg(slug, 'desktop');
  // the numbers run from the old values to the new ones in 800ms
  const to = v.v, t0 = performance.now();
  cancelAnimationFrame(tweenRaf);
  const show = (x) => {
    curV = x;
    q('nov').textContent = num(x.nov); q('launch').textContent = num(x.launch); q('rent').textContent = v.rentText(x.rent);
    q('gross').textContent = money(x.gross); q('inv').textContent = money(x.inv); q('ils').textContent = '₪' + num(x.ils) + ' · 60% מהרווח הנקי';
  };
  const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (RM) { show(to); curV = null; return; }
  const step = (t) => {
    const e = ease(Math.min(1, (t - t0) / 800)), x = {};
    Object.keys(to).forEach((key) => { x[key] = from[key] + (to[key] - from[key]) * e; });
    show(x);
    if (e < 1) tweenRaf = requestAnimationFrame(step); else curV = null;
  };
  tweenRaf = requestAnimationFrame(step);
}

// ---------------------------------------------------------------- once, from info.js's didMount
export function s02Mount() {
  const root = document.getElementById('inside');
  if (!root || root.__s2m) return;
  root.__s2m = true;
  if (OPT.length) document.documentElement.setAttribute('data-opt', OPT.join(' '));
  // the booking links keep the lead id, with the meeting type chosen (1b: straight to that type's calendar, after the
  // questions are skipped)
  root.querySelectorAll('a[data-cta^="section02"]').forEach((a) => {
    const base = applyHref(), type = a.getAttribute('href').split('type=')[1];
    a.setAttribute('href', base + (base.indexOf('?') < 0 ? '?' : '&') + (optB(1) ? 'step=book&' : '') + 'type=' + type);
  });
  // the scan
  S = collect(root);
  measure();
  S.ticks.forEach((b, i) => b.addEventListener('click', () => {
    const want = Math.min(1, ST[i] + (i === 4 ? 0.2 : 0.07));
    if (!S.pinned) { S.forced = want; S.p = -1; s02Frame(); return; }
    window.scrollTo({ top: Math.round(S.trackTop - S.top + want * S.range), behavior: 'smooth' });
  }));
  const re = () => { measure(); s02Frame(); };
  window.addEventListener('resize', re);
  if ('ResizeObserver' in window) new ResizeObserver(re).observe(document.getElementById('app') || document.body);
  [WIDE, window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null].forEach((m) => { if (m && m.addEventListener) m.addEventListener('change', re); });
  // html[data-mo*] may change after load (motion.js on a mode change, or the head's fallback), so look again then
  new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mo', 'data-mo-pin'] });
  s02Frame();
  // the master
  const M = root.querySelector('.m2-pg');
  M.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-s]');
    if (b) choose(M, b.getAttribute('data-s'), b.classList.contains('m2-sw') ? 1 : undefined);
  });
  // the other two blurred images, ready before they are chosen
  const k = WIDE.matches ? 'desktop' : 'mobile';
  const pre = () => SLUGS.forEach((s) => { if (s !== cur) { const im = new Image(); im.decoding = 'async'; im.src = lockImg(s, k); } });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); pre(); } }, { rootMargin: '600px 0px' });
    io.observe(M);
  } else pre();
}
/** Measure again (a page height change above the chapter moves the track). */
export function s02Measure() { if (S) { measure(); s02Frame(); } }
