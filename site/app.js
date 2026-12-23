// Shows one page at a time (the name is in the address after #) and starts its simulation.
const KEY = 'swe-foundations-read';
const read = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const pages = [...document.querySelectorAll('[data-page]')];
let stop = null;

function paintRead() {
  document.querySelectorAll('[data-st]').forEach(a => a.classList.toggle('read', !!read[a.dataset.st]));
  document.querySelectorAll('[data-read]').forEach(b => { b.textContent = read[b.dataset.read] ? 'Read. Undo?' : 'Mark as read'; });
}
function show() {
  const id = location.hash.slice(1) || 'map';
  const target = document.getElementById(id);
  const page = pages.find(p => p.dataset.page === id) || target?.closest('[data-page]') || pages[0];
  const changed = page.hidden;
  if (changed || !stop) {
    stop?.(); stop = null;
    pages.forEach(p => { p.hidden = p !== page; });
    const sim = page.querySelector('.sim');
    stop = sim ? mount(sim, SIMS[sim.dataset.sim]) : () => {};
  }
  if (target && target !== page) target.scrollIntoView();
  else if (changed) scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-read]');
  if (r) { read[r.dataset.read] = !read[r.dataset.read]; try { localStorage.setItem(KEY, JSON.stringify(read)); } catch { } paintRead(); }
  const t = e.target.closest('[role=tab]');
  if (t) {
    const box = t.closest('.code'), tabs = [...box.querySelectorAll('[role=tab]')];
    tabs.forEach((b, i) => { b.setAttribute('aria-selected', b === t); box.querySelectorAll('pre')[i].hidden = b !== t; });
  }
});
addEventListener('hashchange', show);
paintRead(); show();
