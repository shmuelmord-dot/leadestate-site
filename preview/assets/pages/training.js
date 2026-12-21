// Route "/training" · the training video (Vimeo) + sections 01–12 + the CTA to /apply.
import { mount } from '../js/island.js';
import * as LE from '../js/le.js';
import { view } from './views/training.view.js';
import { wireWhatsApp } from './signup.js';
import { sectionsState, sectionsVals, sectionsDidMount, wireApplyCta, applyHref } from './sections.js';

const OPTS = { page: 'training' };

/** The Vimeo player that replaces the poster once play is pressed. */
function vslHtml() {
  const id = LE.C.VIMEO_ID;
  if (!id) return '';
  const q = 'autoplay=1&playsinline=1&title=0&byline=0&portrait=0&dnt=1' + (LE.C.VIMEO_HASH ? '&h=' + encodeURIComponent(LE.C.VIMEO_HASH) : '');
  return '<iframe id="vsl-player" data-keep src="https://player.vimeo.com/video/' + encodeURIComponent(id) + '?' + q + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="ההדרכה המלאה" style="position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: #000000"></iframe>';
}

export const island = {
  state: Object.assign(sectionsState(), { vsl: false }),
  vals: (st, set, isl) => Object.assign(sectionsVals(st, set, isl, OPTS), {
    applyHref: applyHref(),
    vslPoster: !st.vsl,
    vslPlaying: !!st.vsl,
    vslHtml: st.vsl ? vslHtml() : '',
    playVsl: () => set({ vsl: true }),
  }),
  view,
  didMount: (set, isl) => sectionsDidMount(set, isl),
  didRender: () => {
    const f = document.getElementById('vsl-player');
    if (f && !f.__tracked) { f.__tracked = true; LE.trackVimeo(f, 'vsl'); }
  },
};

if (typeof window !== 'undefined') {
  const root = document.getElementById('app');
  mount(root, island);
  wireWhatsApp(root, () => 'whatsapp-training', 'training');
  wireApplyCta(root, 'training');
  LE.startPage('view_training');
  LE.track('ViewContent', { content_name: 'vsl' });
  LE.stage('training_viewed');
  window.__le = island; // screenshot/test hook: __le.set({...}) then __le.render()
}
