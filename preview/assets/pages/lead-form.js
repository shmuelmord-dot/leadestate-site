// The details form of the organic site: first name, last name, Israeli mobile, email, consent. Two places use it:
// "השארת פרטים" on the home page (#contact), and /apply for a visitor we don't know yet, before the booking calendar.
// Both go to the backend action "organic": a Leads row, the visitor's history, and the organic site's own Zap (GHL + ToChat).
import * as LE from '../js/le.js';

export const ERR = { First: 'צריך שם פרטי, לפחות 2 אותיות', Last: 'צריך שם משפחה, לפחות 2 אותיות', Phone: 'מספר נייד ישראלי, 10 ספרות (05X)', Email: 'כתובת אימייל לא תקינה' };
/** A name: at least 2 letters, only letters, spaces, hyphens and apostrophes / geresh. */
export const validName = (x) => (x.match(/\p{L}/gu) || []).length >= 2 && /^[\p{L}][\p{L}\s'׳"״.\-]*$/u.test(x);
/** An email with one @, a dot after it and a domain ending of 2+ letters. */
export const validEmail = (x) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(x);

/** f: {First, Last, Phone, Email} as typed. Returns {field: message} for what is wrong. */
export function validate(f) {
  const e = {};
  if (!validName(f.First)) e.First = ERR.First;
  if (!validName(f.Last)) e.Last = ERR.Last;
  if (!LE.normPhone(f.Phone)) e.Phone = ERR.Phone;
  if (!validEmail(f.Email)) e.Email = ERR.Email;
  return e;
}

/** Sends the details with the visit so far. form: 'contact' | 'apply'; extra: e.g. the 3 answers.
 *  A browser with no lead yet keeps this one, so the next pages (the calendar, /thanks, later visits) belong to it.
 *  Returns { leadId, sent: Promise<backend reply> }; when the network fails, the beacon still delivers it. */
export function sendDetails(f, form, extra) {
  const lead_id = LE.uuid();
  const eventId = LE.eventId();
  const known = LE.leadId();
  const u = LE.utm();
  const phone = LE.normPhone(f.Phone);
  const name = f.First + ' ' + f.Last;
  const page = form === 'apply' ? 'apply' : 'info';
  LE.visitStep('f', form, 'ok');
  const body = Object.assign({
    source: 'organic-site', form, lead_id, ref_lead_id: known, first_name: f.First, last_name: f.Last, name, phone, email: f.Email, consent: true,
    utm_source: u.utm_source || '', utm_medium: u.utm_medium || '', utm_campaign: u.utm_campaign || '', utm_content: u.utm_content || '', utm_term: u.utm_term || '', fbclid: u.fbclid || '',
    fbp: LE.fbp(), fbc: LE.fbc(), eventId, page: location.href, userAgent: navigator.userAgent, visit: LE.visitNow(),
  }, extra || {});
  if (!known) {
    LE.set('lead', { lead_id, name, phone, phoneRaw: f.Phone, email: f.Email, consent: true, source: 'organic-site' });
    LE.set('lid', lead_id);
  }
  LE.track('Lead', { content_name: 'organic-site' }, eventId);
  LE.ev('organic_lead', { page });
  const sent = LE.api('organic', body)
    .catch(() => { LE.beacon('organic', body); return { ok: true, beacon: true }; })
    .then((r) => {
      // a server hiccup on the way to the calendar: the visitor goes on, and the same lead is sent once more
      if (form === 'apply' && r && r.error === 'server_error') { LE.beacon('organic', body); return { ok: true, beacon: true }; }
      // refused: nothing was saved, so this browser is still unknown
      if (r && r.ok === false && r.error && !known && LE.leadId() === lead_id) { LE.set('lead', null); LE.set('lid', null); }
      return r;
    });
  return { leadId: lead_id, sent };
}
