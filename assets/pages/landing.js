// Route "/" · short landing page + 2-step sign-up + explainer.
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view } from './views/landing.view.js';
import { signupState, signupVals, signupDidRender, wireWhatsApp } from './signup.js';

const OPTS = { contentName: 'vsl-signup', page: 'landing' };

export const island = {
  state: signupState(),
  vals: (st, set, isl) => signupVals(st, set, OPTS, isl),
  view,
  didRender: (set, isl) => signupDidRender(isl, OPTS),
};

if (typeof window !== 'undefined') {
  const root = document.getElementById('app');
  mount(root, island);
  wireWhatsApp(root, () => 'whatsapp-low-capital', 'landing');
  LE.startPage('view_landing');
  window.__le = island; // screenshot/test hook: __le.set({...}) then __le.render()
}
