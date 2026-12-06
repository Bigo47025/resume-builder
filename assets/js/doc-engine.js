// Shared document engine for the free career toolkit (Resume Builder + Cover Letter Builder).
// One intermediate layout ("IR") is rendered two ways: to HTML for the live preview and to a
// pdfmake document definition for a real, selectable-text PDF. Both use the same numbers (in pt),
// the same fonts (bundled TTFs) and the same line heights, so the preview matches the PDF.

export const PAPER = { LETTER: { label: 'US Letter', w: 612, h: 792 }, A4: { label: 'A4', w: 595.28, h: 841.89 } };

// ratio = (ascent - descent + lineGap) / unitsPerEm, read from each font's hhea table.
export const FONTS = {
  Inter: { label: 'Inter (sans)', ratio: 1.21, word: 'Calibri' },
  Roboto: { label: 'Roboto (sans)', ratio: 1.1719, word: 'Calibri' },
  Lato: { label: 'Lato (sans)', ratio: 1.2, word: 'Calibri' },
  SourceSerif4: { label: 'Source Serif (serif)', ratio: 1.371, word: 'Georgia' },
  PTSerif: { label: 'PT Serif (serif)', ratio: 1.325, word: 'Georgia' },
};

export const TEMPLATES = {
  classic: { label: 'Classic', blurb: 'Centered name, serif type, ruled headings', font: 'SourceSerif4', accent: '#1f2937', size: 10, margin: 46, align: 'center', nameScale: 2.3, nameColor: 'ink', heading: 'rule', date: 'right', layout: 'single', sub: 'italic' },
  modern: { label: 'Modern', blurb: 'Bold accent name, clean sans headings', font: 'Inter', accent: '#2563eb', size: 10, margin: 46, align: 'left', nameScale: 2.5, nameColor: 'accent', heading: 'accent', date: 'right', layout: 'single', sub: 'accent' },
  minimal: { label: 'Minimal', blurb: 'Quiet, airy, letter-spaced headings', font: 'Lato', accent: '#0f766e', size: 10.5, margin: 54, align: 'left', nameScale: 2.2, nameColor: 'ink', heading: 'caps', date: 'right', layout: 'single', sub: 'muted' },
  twocol: { label: 'Two-column', blurb: 'Sidebar for contact, skills, languages', font: 'Roboto', accent: '#7c3aed', size: 10, margin: 40, align: 'left', nameScale: 2.3, nameColor: 'accent', heading: 'accent', date: 'right', layout: 'two', sub: 'muted', side: ['skills', 'languages', 'certifications'] },
  compact: { label: 'Compact', blurb: 'Dense one-pager, inline dates', font: 'Inter', accent: '#b91c1c', size: 9.5, margin: 36, align: 'left', nameScale: 2.0, nameColor: 'ink', heading: 'rule', date: 'inline', layout: 'single', sub: 'muted' },
};

export const ACCENTS = ['#1f2937', '#2563eb', '#0f766e', '#7c3aed', '#b91c1c', '#c2410c', '#0369a1', '#be185d'];
const INK = '#111827', MUTED = '#4b5563';
// lh = target line height as a multiple of the font size; converted per font so every font gets the same leading.
const SP = { tight: { f: 0.75, lh: 1.2, m: 0.85 }, normal: { f: 1, lh: 1.3, m: 1 }, relaxed: { f: 1.3, lh: 1.45, m: 1.12 } };

export function settingsWithDefaults(st = {}) {
  const t = TEMPLATES[st.template] ? st.template : 'classic';
  const T = TEMPLATES[t];
  return {
    template: t,
    accent: /^#[0-9a-f]{6}$/i.test(st.accent || '') ? st.accent : T.accent,
    font: FONTS[st.font] ? st.font : T.font,
    size: Math.min(13, Math.max(8, +st.size || T.size)),
    spacing: SP[st.spacing] ? st.spacing : 'normal',
    paper: PAPER[st.paper] ? st.paper : 'LETTER',
  };
}

export function metrics(settings) {
  const st = settingsWithDefaults(settings), T = TEMPLATES[st.template], sp = SP[st.spacing], P = PAPER[st.paper];
  const s = st.size, m = Math.round(T.margin * sp.m);
  return {
    st, T, s, P, m, W: P.w - 2 * m, lh: sp.lh / FONTS[st.font].ratio, ratio: FONTS[st.font].ratio, accent: st.accent, font: st.font,
    sectionGap: s * 1.35 * sp.f, headGap: s * 0.5 * sp.f, entryGap: s * 0.75 * sp.f, lineGap: s * 0.12 * sp.f,
    bulletW: s * 0.95, name: s * T.nameScale, head: s * 1.05,
  };
}

const r2 = n => Math.round(n * 100) / 100;
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- IR helpers ----------
export const run = (text, o = {}) => ({ text: String(text ?? ''), ...o });
export const T = (runs, o = {}) => ({ t: 'text', runs: Array.isArray(runs) ? runs : [run(runs)], ...o });
export const ROW = (left, right, o = {}) => ({ t: 'row', left, right, ...o });
export const RULE = (w, color, width, o = {}) => ({ t: 'rule', w, color, width, ...o });
export const BULLET = (runs, o = {}) => ({ t: 'bullet', runs: Array.isArray(runs) ? runs : [run(runs)], ...o });
export const STACK = (nodes, o = {}) => ({ t: 'stack', nodes, ...o });
export const COLS = (side, main, o = {}) => ({ t: 'cols', side, main, ...o });

export function sectionHeading(title, M, width, mt) {
  const st = M.T.heading, a = M.accent;
  if (st === 'rule') return STACK([T([run(title.toUpperCase(), { bold: true })], { size: M.head, color: M.T.nameColor === 'accent' ? a : INK, cs: 0.6 }), RULE(0.9, a, width, { mt: 2 })], { mt, keep: true });
  if (st === 'accent') return STACK([T([run(title.toUpperCase(), { bold: true })], { size: M.head * 0.95, color: a, cs: 0.9 }), RULE(0.6, '#d1d5db', width, { mt: 2 })], { mt, keep: true });
  return STACK([T([run(title.toUpperCase(), { bold: true })], { size: M.head * 0.88, color: a, cs: 2 })], { mt, keep: true });
}

// ---------- HTML backend ----------
function runsHTML(runs) {
  return runs.map(r => {
    let st = '';
    if (r.bold) st += 'font-weight:700;';
    if (r.italics) st += 'font-style:italic;';
    if (r.color) st += `color:${r.color};`;
    return st ? `<span style="${st}">${esc(r.text)}</span>` : esc(r.text);
  }).join('');
}
function textStyle(n, M) {
  let s = '';
  if (n.size) s += `font-size:${r2(n.size)}pt;`;
  if (n.mt) s += `margin-top:${r2(n.mt)}pt;`;
  if (n.align) s += `text-align:${n.align};`;
  if (n.color) s += `color:${n.color};`;
  if (n.cs) s += `letter-spacing:${n.cs}pt;`;
  return s;
}
export function nodeHTML(n, M) {
  switch (n.t) {
    case 'text': return `<div class="d-t" style="${textStyle(n, M)}">${runsHTML(n.runs) || '&#8203;'}</div>`;
    case 'row': {
      if (!n.right || !n.right.runs.some(r => r.text)) return nodeHTML({ ...n.left, mt: n.mt }, M);
      return `<div class="d-row" style="margin-top:${r2(n.mt || 0)}pt;column-gap:8pt"><div class="d-l" style="${textStyle({ ...n.left, mt: 0 })}">${runsHTML(n.left.runs)}</div><div class="d-r" style="${textStyle({ ...n.right, mt: 0 })}">${runsHTML(n.right.runs)}</div></div>`;
    }
    case 'rule': return `<div class="d-rule" style="margin-top:${r2(n.mt || 0)}pt;border-top:${n.w}pt solid ${n.color}"></div>`;
    case 'bullet': return `<div class="d-b" style="margin-top:${r2(n.mt || 0)}pt;padding-left:${r2(n.indent || 0)}pt"><span class="d-bm" style="width:${r2(M.bulletW)}pt;${n.markColor ? 'color:' + n.markColor : ''}">•</span><div class="d-bt">${runsHTML(n.runs)}</div></div>`;
    case 'stack': return `<div class="d-s" style="margin-top:${r2(n.mt || 0)}pt">${n.nodes.map(x => nodeHTML(x, M)).join('')}</div>`;
    case 'cols': return `<div class="d-cols" style="grid-template-columns:${r2(n.sw)}pt 1fr;column-gap:${r2(n.gap)}pt;margin-top:${r2(n.mt || 0)}pt"><div class="d-side">${n.side.map(x => nodeHTML(x, M)).join('')}</div><div class="d-main">${n.main.map(x => nodeHTML(x, M)).join('')}</div></div>`;
  }
  return '';
}

export function pageHTML(ir, M, opts = {}) {
  const bg = ir.sideBg ? `background:linear-gradient(90deg, ${ir.sideBg} 0 ${r2(ir.sideBgW)}pt, #fff ${r2(ir.sideBgW)}pt);` : '';
  return `<div class="doc-page" style="width:${M.P.w}pt;min-height:${M.P.h}pt;padding:${M.m}pt;font-family:'${M.font}';font-size:${M.s}pt;line-height:${r2(M.ratio * M.lh * 1000) / 1000};color:${INK};${bg}">${ir.nodes.map(n => nodeHTML(n, M)).join('')}</div>`;
}

// ---------- pdfmake backend ----------
function runsPDF(runs) {
  const out = runs.filter(r => r.text !== '').map(r => {
    const o = { text: r.text };
    if (r.bold) o.bold = true; if (r.italics) o.italics = true; if (r.color) o.color = r.color; if (r.link) o.link = r.link;
    return o;
  });
  return out.length ? out : [{ text: ' ' }];
}
function textPDF(n) {
  const o = { text: runsPDF(n.runs) };
  if (n.size) o.fontSize = n.size; if (n.align) o.alignment = n.align; if (n.color) o.color = n.color; if (n.cs) o.characterSpacing = n.cs;
  o.margin = [0, n.mt || 0, 0, 0];
  return o;
}
export function nodePDF(n, M) {
  switch (n.t) {
    case 'text': return textPDF(n);
    case 'row': {
      if (!n.right || !n.right.runs.some(r => r.text)) return textPDF({ ...n.left, mt: n.mt });
      return { columns: [{ ...textPDF({ ...n.left, mt: 0 }), width: '*' }, { ...textPDF({ ...n.right, mt: 0 }), width: 'auto', alignment: 'right' }], columnGap: 8, margin: [0, n.mt || 0, 0, 0] };
    }
    case 'rule': return { canvas: [{ type: 'line', x1: 0, y1: n.w / 2, x2: n.width, y2: n.w / 2, lineWidth: n.w, lineColor: n.color }], margin: [0, n.mt || 0, 0, 0] };
    case 'bullet': return { columns: [{ text: '•', width: M.bulletW, color: n.markColor }, { text: runsPDF(n.runs), width: '*' }], columnGap: 0, margin: [n.indent || 0, n.mt || 0, 0, 0] };
    case 'stack': {
      const o = { stack: n.nodes.map(x => nodePDF(x, M)), margin: [0, n.mt || 0, 0, 0] };
      if (n.keep) o.headlineLevel = 1; if (n.unbreakable) o.unbreakable = true;
      return o;
    }
    case 'cols': return { columns: [{ width: n.sw, stack: n.side.map(x => nodePDF(x, M)) }, { width: '*', stack: n.main.map(x => nodePDF(x, M)) }], columnGap: n.gap, margin: [0, n.mt || 0, 0, 0] };
  }
  return { text: '' };
}

export function pdfDefinition(ir, M, info = {}, onPages) {
  return {
    pageSize: { width: M.P.w, height: M.P.h },
    pageMargins: [M.m, M.m, M.m, M.m],
    info: { creator: 'Free career toolkit', producer: 'pdfmake', ...info },
    defaultStyle: { font: M.font, fontSize: M.s, lineHeight: M.lh, color: INK },
    background: ir.sideBg ? (page, size) => ({ canvas: [{ type: 'rect', x: 0, y: 0, w: ir.sideBgW, h: size.height, color: ir.sideBg }] }) : undefined,
    footer: (cur, count) => { if (onPages) onPages(count); return null; },
    pageBreakBefore: (node, following) => node.headlineLevel === 1 && following.length === 0,
    content: ir.nodes.map(n => nodePDF(n, M)),
  };
}

// ---------- fonts ----------
const fontCache = {};
function b64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export async function loadFont(key, base) {
  if (fontCache[key]) return fontCache[key];
  fontCache[key] = (async () => {
    const vfs = {};
    await Promise.all(['Regular', 'Bold', 'Italic', 'BoldItalic'].map(async v => {
      const r = await fetch(`${base}${key}-${v}.ttf`); if (!r.ok) throw new Error('font ' + key + ' ' + r.status);
      vfs[`${key}-${v}.ttf`] = b64(await r.arrayBuffer());
    }));
    return vfs;
  })();
  try { return await fontCache[key]; } catch (e) { delete fontCache[key]; throw e; }
}
export async function makePdf(dd, fontKey, base) {
  const vfs = await loadFont(fontKey, base);
  const fonts = { [fontKey]: { normal: `${fontKey}-Regular.ttf`, bold: `${fontKey}-Bold.ttf`, italics: `${fontKey}-Italic.ttf`, bolditalics: `${fontKey}-BoldItalic.ttf` } };
  return window.pdfMake.createPdf(dd, null, fonts, vfs);
}
export function pdfBlob(pdf) { return new Promise(res => pdf.getBlob(res)); }
export function slug(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 40) || 'document'; }
export function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

// ---------- PDF engine loading and the off-thread fit check ----------
// The 1.4 MB PDF engine is only loaded on the page when a PDF is downloaded. The fit check runs it
// in a worker (fit-worker.js) so phones never freeze while typing; if workers are unavailable it
// falls back to building the PDF on the page, exactly as before.
let pdfMakeP = null;
export function ensurePdfMake(src = 'assets/vendor/pdfmake.min.js') {
  if (window.pdfMake) return Promise.resolve(window.pdfMake);
  if (!pdfMakeP) pdfMakeP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => res(window.pdfMake);
    s.onerror = () => { pdfMakeP = null; s.remove(); rej(new Error('PDF engine failed to load')); };
    document.head.appendChild(s);
  });
  return pdfMakeP;
}
let fitW, fitId = 0;
const fitWaiting = new Map();
function fitWorker() {
  if (fitW !== undefined) return fitW;
  try {
    fitW = new Worker(new URL('./fit-worker.js', import.meta.url));
    fitW.onmessage = e => {
      const w = fitWaiting.get(e.data.id); if (!w) return;
      fitWaiting.delete(e.data.id);
      if (e.data.error) w.rej(new Error(e.data.error)); else w.res(e.data.pages);
    };
    fitW.onerror = e => {
      if (e.preventDefault) e.preventDefault();
      fitW.terminate(); fitW = null;
      for (const w of fitWaiting.values()) w.rej(new Error('fit worker failed'));
      fitWaiting.clear();
    };
  } catch (e) { fitW = null; }
  return fitW;
}
export async function countPages(ir, M, base) {
  const w = fitWorker();
  if (w) {
    try {
      const dd = pdfDefinition(ir, M, {});
      delete dd.background; delete dd.footer; delete dd.pageBreakBefore; // re-added in the worker; the background does not change the page count
      return await new Promise((res, rej) => { const id = ++fitId; fitWaiting.set(id, { res, rej }); w.postMessage({ id, dd, font: M.font, base: new URL(base, location.href).href }); });
    } catch (e) { console.warn('Fit check: worker unavailable, checking on the page instead.', e.message); }
  }
  await ensurePdfMake();
  let pages = 0;
  const pdf = await makePdf(pdfDefinition(ir, M, {}, n => { pages = n; }), M.font, base);
  await new Promise(r => pdf.getBuffer(r));
  return pages;
}
