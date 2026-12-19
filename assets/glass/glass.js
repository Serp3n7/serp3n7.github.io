/*
 * Liquid glass: real refraction for every [data-glass] element.
 *
 * Each element gets its own SVG filter, built from its measured size and corner radius: a displacement
 * map that is neutral grey in the middle and ramps to full red (x) and green (y) offsets over the rim,
 * so the backdrop bends at the edges like light through a thick lens, with a slight split of the red,
 * green and blue channels (chromatic aberration). The filter is applied through backdrop-filter: url().
 *
 * Only Chromium renders an SVG filter inside backdrop-filter, so the refraction runs there
 * (html.lg-refract); Safari and Firefox keep the frosted fallback from glass.css. A pointer-following
 * specular highlight runs everywhere unless the visitor asks for reduced motion.
 */
const NS = 'http://www.w3.org/2000/svg';
const root = document.documentElement;
const refract = !!navigator.userAgentData && CSS.supports('backdrop-filter', 'url(#a)')
  && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let defs;
function svgDefs() {
  if (defs) return defs;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  defs = document.createElementNS(NS, 'defs');
  svg.append(defs);
  document.body.append(svg);
  return defs;
}

// The displacement map: red ramps left to right, green top to bottom, both clipped to the rounded
// shape; a blurred neutral-grey inner shape flattens the middle so only the rim refracts.
function mapURI(w, h, r, rim) {
  const ir = Math.max(0, r - rim * 0.6);
  const svg = `<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="x" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
<linearGradient id="y" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient>
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(rim / 2.4).toFixed(1)}"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="#808080"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/>
<rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${rim}" y="${rim}" width="${Math.max(0, w - 2 * rim)}" height="${Math.max(0, h - 2 * rim)}" rx="${ir}" fill="#808080" filter="url(#b)"/>
</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

let n = 0;
function build(el) {
  const box = el.getBoundingClientRect();
  const w = Math.round(box.width), h = Math.round(box.height);
  if (!w || !h) return;
  const key = `${w}x${h}`;
  if (el._lgKey === key) return;
  el._lgKey = key;
  const cs = getComputedStyle(el);
  const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, h / 2, w / 2);
  const rim = Math.max(8, Math.min(28, Math.min(w, h) * 0.22));
  const scale = parseFloat(el.dataset.glass) || Math.min(64, Math.max(24, Math.min(w, h) * 0.45));

  const id = el._lgId || (el._lgId = `lg-${++n}`);
  let f = document.getElementById(id);
  if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; svgDefs().append(f); }
  f.setAttribute('x', '0'); f.setAttribute('y', '0');
  f.setAttribute('width', w); f.setAttribute('height', h);
  f.setAttribute('filterUnits', 'userSpaceOnUse');
  f.setAttribute('color-interpolation-filters', 'sRGB');
  const ch = (m, s, out) => `
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${out}"/>
    <feColorMatrix in="d${out}" type="matrix" values="${m}" result="${out}"/>`;
  f.innerHTML = `
    <feImage href="${mapURI(w, h, r, rim)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
    ${ch('1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', scale, 'r')}
    ${ch('0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', scale * 0.94, 'g')}
    ${ch('0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', scale * 0.88, 'b')}
    <feBlend in="r" in2="g" mode="screen" result="rg"/>
    <feBlend in="rg" in2="b" mode="screen"/>`;
  el.style.setProperty('--lg-filter', `url(#${id})`);
}

function light(el) {
  if (still) return;
  el.addEventListener('pointermove', e => {
    const b = el.getBoundingClientRect();
    el.style.setProperty('--lg-x', `${((e.clientX - b.left) / b.width) * 100}%`);
    el.style.setProperty('--lg-y', `${((e.clientY - b.top) / b.height) * 100}%`);
  }, { passive: true });
}

function init() {
  const els = [...document.querySelectorAll('[data-glass]')];
  els.forEach(light);
  if (!refract) return;
  root.classList.add('lg-refract');
  let queued = new Set(), raf = 0;
  const ro = new ResizeObserver(entries => {
    entries.forEach(e => queued.add(e.target));
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { queued.forEach(build); queued = new Set(); });
  });
  els.forEach(el => { build(el); ro.observe(el); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
