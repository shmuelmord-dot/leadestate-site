// LeadEstate · public settings for every page.
// Everything here is visible to anyone (it ships in the page), so put only public IDs here.
// Secrets (Zapier webhook URLs, the Meta CAPI token, the GHL API token) live in the
// Apps Script project's Script Properties, never in this repo.
window.LE_CONFIG = {
  // The site's address (leadestate.co.il since 2026-12-14; DNS in Vercel, served by GitHub Pages): change it here only.
  SITE_URL: 'https://leadestate.co.il',

  // Backend: the Apps Script web app (apps-script/Code.gs) deployment URL, ending in /exec.
  // Empty = nothing is sent (pages still work, for local previews).
  API_URL: 'https://script.google.com/macros/s/AKfycbyu3_wrHP8CyJ19_By9OHBr32vomKTsbneVcdIJi0IbV1x9V-Ue75GnfQmh9TDa9MyB/exec',

  // Meta pixel (Events Manager > Data sources). Empty = pixel off.
  META_PIXEL_ID: '1658216968840159',

  // The training video (VSL) on /training.
  VIMEO_ID: '1249332799',
  VIMEO_HASH: '',

  // The explainer (9:16) on / and /info. Empty = the self-hosted file assets/video/le-explainer-720.mp4 (1:47, ends on
  // "משאירים לטוני"). vimeo.com/1251443746 is the older 1:55 cut that still ends with "לחצו למטה, להדרכה המלאה".
  EXPLAINER_VIMEO_ID: '',

  // No video on /thanks.
  THANKS_VIMEO_ID: '',

  // WhatsApp to Gil, international format without +, and the prefilled message.
  WHATSAPP_NUMBER: '972557278140',
  WHATSAPP_TEXT: 'היי גיל, אני רוצה לשמוע על LeadEstate וההשקעה עצמה בנכס דיגיטלי לעסקים ״טיפשים״ (ש-AI לא יכול להחליף). אשמח לעזרה',

  // GHL calendars (public widget IDs): Zoom intro call and the office meeting.
  GHL_CAL_ZOOM_ID: 'EhbwdK108zJf3cLG9QLD',
  GHL_CAL_OFFICE_ID: 'UCHldqdOxPThb7VaCRqJ',

  // Office address (the pass on /thanks and Waze).
  OFFICE_ADDRESS: 'התעשייה 15, רעננה',

  // Minimum free capital to sign up (₪).
  MIN_CAPITAL: 60000,
};
