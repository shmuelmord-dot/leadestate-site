// Israel-time helpers shared by /apply (step 2) and /thanks.
// Every date the visitor sees is in Asia/Jerusalem, whatever the device's own time zone is.
const TZ = 'Asia/Jerusalem';
export const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const WS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const WK = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

let fmt = null;
/** {y, m, d, w (0 = Sunday), hh, mm} of a moment, in Israel time. */
export function ilParts(date) {
  fmt = fmt || new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const o = {};
  fmt.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, w: WK[o.weekday], hh: o.hour === '24' ? '00' : o.hour, mm: o.minute };
}

/** The next n business days (Sunday to Thursday), starting tomorrow in Israel: [{iso: 'YYYY-MM-DD', w, day, month}]. */
export function businessDays(n, now) {
  const p = ilParts(now || new Date());
  const out = [];
  for (let k = 1; out.length < n && k < 15; k++) {
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + k, 12));
    const w = dt.getUTCDay();
    if (w <= 4) out.push({ iso: dt.toISOString().slice(0, 10), w, day: dt.getUTCDate(), month: dt.getUTCMonth() + 1 });
  }
  return out;
}

export const validIso = (s) => !!s && /^\d{4}-\d{2}-\d{2}T/.test(s) && !isNaN(new Date(s).getTime());
/** "13:00" */
export const hhmm = (iso) => { const p = ilParts(new Date(iso)); return p.hh + ':' + p.mm; };
/** "יום רביעי, 2.12" */
export const dayLong = (iso) => { const p = ilParts(new Date(iso)); return 'יום ' + WD[p.w] + ', ' + p.d + '.' + p.m; };
