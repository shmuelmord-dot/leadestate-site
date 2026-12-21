// Tiny view runtime for the LeadEstate pages.
// A page (or a part of it) is an "island": a state object, a vals(state) function that turns the
// state into display values, and a view(v, h, t, a) function that returns HTML. Every setState()
// re-renders the HTML string and morphdom patches only what changed, so CSS animations on
// elements that did not change keep running, and what the visitor typed is kept.
// Pages are pre-rendered at build time (tools/build.mjs), so the first paint needs no JS.
import morphdom from '../vendor/morphdom-esm.js';

/** Text hole: escape for HTML text. null/undefined render as nothing. */
export const t = (v) => (v == null ? '' : String(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));

/** Attribute from a single value: false/null drop it, true writes it bare, anything else is quoted. */
export const a = (name, v) => (v === false || v == null ? '' : v === true ? ' ' + name : ' ' + name + '="' + String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"');

/** Carry what the motion code set on an element (data-mo* attributes, --mo* style properties) into its next render. */
function keepMotion(from, to) {
  for (let i = 0; i < from.attributes.length; i++) { const at = from.attributes[i]; if (at.name.indexOf('data-mo') === 0 && !to.hasAttribute(at.name)) to.setAttribute(at.name, at.value); }
  const st = from.style;
  for (let i = 0; i < st.length; i++) { const p = st[i]; if (p.indexOf('--mo') === 0) to.style.setProperty(p, st.getPropertyValue(p)); }
}

const TYPES = ['click', 'input', 'submit', 'pointerdown', 'pointerup', 'pointerleave', 'pointercancel', 'touchend', 'contextmenu', 'keydown'];
const NON_BUBBLING = { pointerleave: true };

/** Render once to a string (used by the build step and for the first paint). */
export function renderToString(island) {
  const h = () => '';
  return island.view(island.vals(island.state, () => {}), h, t, a);
}

/**
 * Mount an island on a root element.
 * island = { state, vals(state, set, island) -> values, view(v, h, t, a) -> html, didMount?(set, island) }
 */
export function mount(root, island) {
  let registry = {};
  let hid = 0;
  let pending = false;
  const set = (patch) => {
    const p = typeof patch === 'function' ? patch(island.state) : patch;
    island.state = Object.assign({}, island.state, p);
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; render(); });
  };
  const h = (type, fn) => {
    if (typeof fn !== 'function') return '';
    const id = 'h' + (hid++);
    registry[id] = fn;
    return ' data-on-' + type + '="' + id + '"';
  };
  function render() {
    registry = {}; hid = 0;
    const html = island.view(island.vals(island.state, set, island), h, t, a);
    const next = root.cloneNode(false);
    next.innerHTML = html;
    morphdom(root, next, {
      getNodeKey: (node) => (node.getAttribute ? (node.getAttribute('data-k') || node.id) : null),
      onBeforeElUpdated: (fromEl, toEl) => {
        if (fromEl.hasAttribute && fromEl.hasAttribute('data-keep')) return false;
        // scroll motion (assets/js/motion.js): a number that is counting is left alone until it ends, and what the
        // scroll scenes set (data-mo* attributes, --mo* properties) survives a render
        if (fromEl.hasAttribute && fromEl.hasAttribute('data-mo-busy')) { if (toEl.outerHTML !== fromEl.__moFinal) fromEl.__moSkipped = true; return false; }
        if (fromEl.hasAttribute && fromEl.hasAttribute('data-mo')) keepMotion(fromEl, toEl);
        // keep what the visitor typed in uncontrolled fields
        if ((fromEl.tagName === 'INPUT' || fromEl.tagName === 'TEXTAREA') && fromEl.type !== 'checkbox' && fromEl.type !== 'range' && !toEl.hasAttribute('value')) toEl.value = fromEl.value;
        return true;
      },
    });
    if (island.didRender) island.didRender(set, island);
  }
  TYPES.forEach((type) => {
    root.addEventListener(type, (e) => {
      const attr = 'data-on-' + type;
      const el = NON_BUBBLING[type] ? e.target : (e.target.closest ? e.target.closest('[' + attr + ']') : null);
      if (!el || !el.getAttribute || !el.getAttribute(attr) || !root.contains(el)) return;
      const fn = registry[el.getAttribute(attr)];
      if (fn) fn(e, el);
    }, true);
  });
  island.set = set;
  island.render = render;
  render();
  if (island.didMount) island.didMount(set, island);
  return island;
}
