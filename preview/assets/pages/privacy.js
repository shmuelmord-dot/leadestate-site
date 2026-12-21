// Route "/privacy" · the privacy policy (copy/6-privacy.md). Static apart from the WhatsApp link.
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view } from './views/privacy.view.js';

// The operator's legal name and number for section 1 ("מי אנחנו").
const LEGAL = { LEGAL_NAME: 'ש.ש. שיווק ויזמות', COMPANY_NO: '558592705' };

export const island = {
  state: {},
  vals: () => ({
    wa: LE.whatsappUrl(),
    operator: LEGAL.LEGAL_NAME ? 'LeadEstate (' + LEGAL.LEGAL_NAME + (LEGAL.COMPANY_NO ? ', ח.פ. ' + LEGAL.COMPANY_NO : '') + ')' : 'LeadEstate',
  }),
  view,
};

if (typeof window !== 'undefined') {
  const root = document.getElementById('app');
  mount(root, island);
  root.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (a) LE.whatsappClick('whatsapp-privacy', 'privacy');
  });
  LE.startPage('view_privacy');
  window.__le = island;
}
