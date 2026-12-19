/*
 * Dark and light. The page opens dark (or as the visitor last left it: a head script reads localStorage
 * before the first paint); the nav's sun/moon button flips html[data-theme], the browser chrome colour
 * and the button's own state, and remembers the choice. Storage may be blocked: the toggle still works
 * for the visit.
 */
const root = document.documentElement;
const meta = document.querySelector('meta[name="theme-color"]');
const btn = document.querySelector('.theme-toggle');

function apply(theme) {
  root.dataset.theme = theme;
  if (meta) meta.content = theme === 'light' ? '#f2f2ef' : '#070707';
  if (btn) {
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    btn.setAttribute('aria-label', theme === 'dark' ? 'Dark mode' : 'Light mode');
  }
}

apply(root.dataset.theme === 'light' ? 'light' : 'dark');
btn?.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  apply(next);
  try { localStorage.setItem('theme', next); } catch { /* storage blocked: this visit only */ }
});
