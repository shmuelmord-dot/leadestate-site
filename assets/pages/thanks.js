// Route "/thanks" · the meeting pass for the booked type (thanks?type=zoom|office&start=<ISO>).
// Falls back to this browser's last booking (le_sched) when the URL has no start. The GHL widget fallback
// redirects here with ?type= only: the pass then shows without a day/time line and without add-to-calendar.
// Add to calendar: an .ics file on Apple devices (Calendar), a Google Calendar link everywhere else.
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view } from './views/apply-booking.view.js';
import { hhmm, dayLong, validIso } from './booking-time.js';

const hasDom = typeof window !== 'undefined';
// data/4-apply-booking.json office.waze
const WAZE = 'https://waze.com/ul?q=%D7%94%D7%AA%D7%A2%D7%A9%D7%99%D7%99%D7%94%2015%20%D7%A8%D7%A2%D7%A0%D7%A0%D7%94&navigate=yes';
const MEETING_MIN = { office: 90, zoom: 60 }; // matches the GHL calendars (office 90 min, Zoom 1 hr)

function readBooking() {
  if (!hasDom) return { type: 'office', start: '' };
  const qs = new URLSearchParams(location.search);
  const sched = LE.get('sched') || {};
  let type = qs.get('type');
  if (type !== 'zoom' && type !== 'office') type = sched.type === 'zoom' ? 'zoom' : 'office';
  // a "+" in an unencoded offset arrives as a space
  let start = (qs.get('start') || '').replace(/ /g, '+');
  if (!validIso(start)) start = '';
  if (!start && sched.type === type && validIso(sched.start) && new Date(sched.start).getTime() > Date.now()) start = sched.start;
  return { type, start };
}

const pad = (n) => String(n).padStart(2, '0');
function utcStamp(d) {
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
}

function content(type) {
  const office = type !== 'zoom';
  return {
    office,
    title: office ? 'פגישה במשרד · LeadEstate' : 'שיחת היכרות בזום · LeadEstate',
    location: office ? (LE.C.OFFICE_ADDRESS || 'התעשייה 15, רעננה') : 'בזום · הקישור נשלח אליך',
    details: office
      ? 'שלחנו לך אישור במייל עם המועד, ויום לפני הפגישה נשלח לך תזכורת בוואטסאפ.'
      : 'שלחנו לך אישור במייל עם המועד וקישור לזום, ויום לפני השיחה נשלח לך תזכורת בוואטסאפ.',
  };
}

function gcalUrl(type, start) {
  const c = content(type);
  const s = new Date(start);
  const e = new Date(s.getTime() + (MEETING_MIN[type] || 60) * 60000);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: c.title, dates: utcStamp(s) + '/' + utcStamp(e), location: c.location, details: c.details, ctz: 'Asia/Jerusalem' });
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

// RFC 5545: escape text, fold lines at 75 octets.
const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}
function icsFile(type, start, uid) {
  const c = content(type);
  const s = new Date(start);
  const e = new Date(s.getTime() + (MEETING_MIN[type] || 60) * 60000);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LeadEstate//Meeting//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' + (uid || utcStamp(s)) + '@leadestate',
    'DTSTAMP:' + utcStamp(new Date()),
    'DTSTART:' + utcStamp(s),
    'DTEND:' + utcStamp(e),
    'SUMMARY:' + icsText(c.title),
    'LOCATION:' + icsText(c.location),
    'DESCRIPTION:' + icsText(c.details),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}

/** Safari on iPhone / iPad / Mac opens an .ics straight in Apple Calendar. Everything else (Android, Windows,
 *  Chrome or Firefox on a Mac, the Facebook / Instagram in-app browsers) gets the Google Calendar link. */
function wantsIcs() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod|Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|Firefox|OPR|FBAN|FBAV|FB_IAB|Instagram|Line\//.test(ua);
}
function addToCalendar(e, st) {
  if (!wantsIcs()) return; // the link itself opens Google Calendar in a new tab
  e.preventDefault();
  const sched = LE.get('sched') || {};
  const ics = icsFile(st.type, st.start, sched.appointment_id || sched.eventId);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (ios) { location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); return; }
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'leadestate-' + st.type + '.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const island = {
  state: readBooking(),
  vals: (st) => {
    const c = content(st.type);
    const office = c.office;
    const has = validIso(st.start);
    const lid = hasDom ? LE.leadId() : '';
    return {
      picking: false,
      confirmed: true,
      passCode: office ? 'MEETING PASS' : 'ZOOM PASS',
      passKind: c.title,
      hasWhen: has,
      dayLong: has ? dayLong(st.start) : '',
      timeLabel: has ? hhmm(st.start) : '',
      passRows: office
        ? [{ l: 'איפה', v: 'התעשייה 15, רעננה' }, { l: 'משך', v: '90 דקות' }, { l: 'מה רואים', v: 'הדשבורדים האמיתיים, בלייב' }]
        : [{ l: 'איפה', v: 'בזום · הקישור נשלח אליך' }, { l: 'ואחר כך', v: 'פגישה במשרד, אם זה מתאים' }, { l: 'מה להכין', v: 'את השאלות שלך' }],
      doneTitle: office ? 'הפגישה נקבעה.' : 'השיחה נקבעה.',
      doneText: c.details,
      isOffice: office,
      btnCols: String(Math.max(1, (has ? 1 : 0) + (office ? 1 : 0))),
      beforeTitle: office ? 'לפני שאתה מגיע' : 'לפני השיחה',
      before: office
        ? [{ n: '1', t: 'תביא את השאלות שלך.', s: 'כל שאלה רלוונטית, גם הקשות.' }, { n: '2', t: 'אם יש לך שותף להחלטה,', s: 'בן או בת זוג, כדאי שיגיע איתך.' }, { n: '3', t: 'בלי החלטות באותו יום.', s: 'אחרי הפגישה מקבלים את כל התנאים בכתב.' }]
        : [{ n: '1', t: 'תכין את השאלות שלך.', s: 'כל שאלה רלוונטית, גם הקשות.' }, { n: '2', t: 'אם יש לך שותף להחלטה,', s: 'בן או בת זוג, כדאי שיצטרף לשיחה.' }, { n: '3', t: 'בלי החלטות בשיחה.', s: 'אם זה מתאים, ממשיכים לפגישה במשרד.' }],
      untilLabel: office ? 'עד הפגישה' : 'עד השיחה',
      gcalUrl: has ? gcalUrl(st.type, st.start) : '',
      addToCalendar: (e) => addToCalendar(e, st),
      waze: WAZE,
      trainingHref: 'training' + (lid ? '?lid=' + encodeURIComponent(lid) : '') + '#s09',
    };
  },
  view,
};

/** Schedule pixel, once per booking, with the event id the server used for CAPI (so Meta dedups).
 *  A booking made in the GHL widget (fallback) has no le_sched yet: it gets its own id and the booked stage here. */
function trackSchedule(st) {
  const sched = LE.get('sched');
  const same = sched && sched.type === st.type && (!st.start || !sched.start || new Date(sched.start).getTime() === new Date(st.start).getTime());
  if (same && sched.tracked) return;
  const s = same ? sched : { eventId: LE.eventId(), type: st.type, start: st.start || '', via: 'widget' };
  if (!same) LE.stage('booked', { meeting_type: st.type, meeting_start: st.start || '' });
  LE.track('Schedule', { content_name: st.type === 'office' ? 'meeting-raanana' : 'meeting-zoom' }, s.eventId);
  LE.set('sched', Object.assign({}, s, { tracked: true }));
}

if (typeof window !== 'undefined') {
  const root = document.getElementById('app');
  mount(root, island);
  LE.startPage('view_thanks');
  trackSchedule(island.state);
  window.__le = island; // screenshot/test hook: __le.set({...}) then __le.render()
}
