// Resume Builder: editor UI, storage, live preview, fit check and exports.
import { TEMPLATES, FONTS, PAPER, ACCENTS, metrics, pageHTML, pdfDefinition, makePdf, pdfBlob, download, slug, esc, settingsWithDefaults } from './doc-engine.js';
import { KEY, TYPES, CONTACT_FIELDS, blankResume, newItem, newSection, normalize, buildIR, dateRange } from './resume-model.js';
import { bulletHints, summaryHints, applyVerb } from './helpers.js';
import { sampleResume } from './sample.js';
import { resumeDocx } from './docx-export.js';

const FONT_BASE = 'assets/vendor/fonts/';
const $ = s => document.querySelector(s);
const ICON = {
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  chev: '<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};

let verbs = { weak: [], groups: { Led: [], Built: [], Improved: [], Analyzed: [], Communicated: [], Delivered: [] } };
let data = load();
const open = new Set();

function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { console.warn('Could not read saved resume', e); }
  return null;
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast('Could not save in this browser'); } }, 250); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }

// ---------- path binding ----------
function getPath(path) { return path.split('.').reduce((o, k) => o?.[k], data); }
function setPath(path, val) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((o, k) => o[k], data); o[last] = val; }

// ---------- design card ----------
function renderDesign() {
  const st = data.settings;
  const thumb = k => {
    const t = TEMPLATES[k];
    if (t.layout === 'two') return `<div class="thumb two" style="--a:${t.accent}"><div><i class="n"></i><i class="s"></i><i class="h"></i><i></i><i class="t"></i></div><div><i class="h"></i><i></i><i class="s"></i><i class="t"></i><i class="h"></i><i></i><i class="s"></i></div></div>`;
    return `<div class="thumb ${t.align === 'center' ? 'center' : ''}" style="--a:${t.nameColor === 'accent' ? t.accent : '#334155'}"><i class="n"></i><i class="t" style="width:${t.align === 'center' ? 50 : 70}%"></i><i class="h" style="background:${t.accent}"></i><i></i><i class="s"></i><i class="t"></i><i class="h" style="background:${t.accent}"></i><i></i>${k === 'compact' ? '<i class="s"></i><i></i>' : ''}</div>`;
  };
  $('#designCard').innerHTML = `<section class="card" aria-labelledby="designH">
    <div class="card-h"><h2 id="designH">Design</h2></div>
    <div class="card-b">
      <div class="label" id="tplLbl">Template</div>
      <div class="tpl-grid" role="group" aria-labelledby="tplLbl" style="margin-top:6px">
        ${Object.entries(TEMPLATES).map(([k, t]) => `<button type="button" class="tpl" data-act="template" data-v="${k}" aria-pressed="${st.template === k}" title="${esc(t.blurb)}">${thumb(k)}${esc(t.label)}</button>`).join('')}
      </div>
      <div class="design-row">
        <div class="field"><span id="accLbl">Accent color</span>
          <div class="swatches" role="group" aria-labelledby="accLbl">
            ${ACCENTS.map(c => `<button type="button" class="sw" style="background:${c}" data-act="accent" data-v="${c}" aria-label="Accent ${c}" aria-pressed="${st.accent.toLowerCase() === c}"></button>`).join('')}
            <input type="color" class="sw-custom" id="accentPick" value="${st.accent}" aria-label="Custom accent color">
          </div></div>
        <label class="field"><span>Font</span><select id="fontSel">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}" ${st.font === k ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select></label>
        <div class="field"><span id="sizeLbl">Text size</span><div class="range-row"><input type="range" id="sizeRange" min="8.5" max="12" step="0.5" value="${st.size}" aria-labelledby="sizeLbl"><output id="sizeOut">${st.size} pt</output></div></div>
        <div class="field"><span id="spLbl">Spacing</span><div class="seg" role="group" aria-labelledby="spLbl">${['tight', 'normal', 'relaxed'].map(v => `<button type="button" data-act="spacing" data-v="${v}" aria-pressed="${st.spacing === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>
        <div class="field"><span id="ppLbl">Paper</span><div class="seg" role="group" aria-labelledby="ppLbl">${Object.entries(PAPER).map(([k, p]) => `<button type="button" data-act="paper" data-v="${k}" aria-pressed="${st.paper === k}">${p.label}</button>`).join('')}</div></div>
      </div>
      <p class="hint" style="margin:12px 0 0">Every template is ATS-friendly: real, selectable text in a simple reading order. Picking a template resets the font and color to its defaults; change them after.</p>
    </div></section>`;
}

function renderContact() {
  $('#contactCard').innerHTML = `<section class="card" aria-labelledby="contactH">
    <div class="card-h"><h2 id="contactH">Contact</h2></div>
    <div class="card-b grid2">${CONTACT_FIELDS.map(([k, label, ph]) => `<label class="field"><span>${label}</span><input data-bind="contact.${k}" value="${esc(data.contact[k])}" placeholder="${esc(ph)}" ${k === 'email' ? 'type="email" autocomplete="email"' : k === 'phone' ? 'type="tel" autocomplete="tel"' : k === 'name' ? 'autocomplete="name"' : ''}></label>`).join('')}</div></section>`;
}
function renderSummary() {
  $('#summaryCard').innerHTML = `<section class="card" aria-labelledby="sumH">
    <div class="card-h"><h2 id="sumH">Summary</h2><span class="spacer" style="flex:1"></span><span class="hint" id="sumCount"></span></div>
    <div class="card-b"><label class="field"><span class="sr-only">Professional summary</span><textarea data-bind="summary" rows="4" placeholder="Operations analyst with 6 years of experience…">${esc(data.summary)}</textarea></label>
    <div class="bl-hint" data-hint="summary" style="margin-top:6px"></div></div></section>`;
  updateHint('summary');
}

// ---------- sections ----------
function itemLabel(sec, it) {
  const e = { experience: [it.role, it.org], volunteer: [it.role, it.org], education: [it.degree, it.school], projects: [it.name, it.role], certifications: [it.name, it.issuer], languages: [it.name, it.level], skills: [it.name, it.value], custom: [it.title, it.subtitle] }[sec.type] || [];
  const t = e.filter(Boolean).join(' · ');
  const d = 'start' in it ? dateRange(it.start, it.end, it.current) : it.date || '';
  return { t: t || 'New entry', d };
}
function itemHTML(sec, si, it, ii) {
  const ty = TYPES[sec.type], base = `sections.${si}.items.${ii}`, isOpen = open.has(it.id);
  const lab = itemLabel(sec, it);
  const fields = ty.fields.map(([k, label, ph]) => {
    const dis = k === 'end' && it.current ? 'disabled' : '';
    const wide = (ty.pairs && k === 'value') ? ' style="grid-column:1/-1"' : '';
    return `<label class="field"${wide}><span>${label}</span><input data-bind="${base}.${k}" value="${esc(dis ? 'Present' : it[k])}" placeholder="${esc(ph)}" ${dis}></label>`;
  }).join('');
  const cur = ty.current ? `<label class="check"><input type="checkbox" data-bind-check="${base}.current" ${it.current ? 'checked' : ''}> ${sec.type === 'experience' ? 'I currently work here' : 'Ongoing'}</label>` : '';
  const bl = ty.bullets ? `<div class="bullets"><div class="label">Bullet points</div>${it.bullets.map((b, bi) => `
      <div class="bl"><textarea rows="2" data-bind="${base}.bullets.${bi}" aria-label="Bullet ${bi + 1}" placeholder="Led… / Built… / Reduced… (add a number)">${esc(b)}</textarea>
        <div class="bl-tools"><button type="button" class="icon-btn" data-act="b-up" data-p="${base}" data-i="${bi}" aria-label="Move bullet up" ${bi === 0 ? 'disabled' : ''}>${ICON.up}</button><button type="button" class="icon-btn" data-act="b-down" data-p="${base}" data-i="${bi}" aria-label="Move bullet down" ${bi === it.bullets.length - 1 ? 'disabled' : ''}>${ICON.down}</button><button type="button" class="icon-btn" data-act="b-del" data-p="${base}" data-i="${bi}" aria-label="Delete bullet">${ICON.x}</button></div>
        <div class="bl-hint" data-hint="${base}.bullets.${bi}"></div></div>`).join('')}
      <div class="add-row"><button type="button" class="btn sm" data-act="b-add" data-p="${base}">${ICON.plus}Add bullet</button></div></div>` : '';
  return `<div class="item ${isOpen ? 'open' : ''}" data-id="${it.id}">
    <div class="item-h"><button type="button" class="item-toggle" data-act="toggle" data-id="${it.id}" aria-expanded="${isOpen}">${ICON.chev}<span class="t">${esc(lab.t)}</span><span class="d">${esc(lab.d)}</span></button>
      <button type="button" class="icon-btn" data-act="i-up" data-s="${si}" data-i="${ii}" aria-label="Move entry up" ${ii === 0 ? 'disabled' : ''}>${ICON.up}</button>
      <button type="button" class="icon-btn" data-act="i-down" data-s="${si}" data-i="${ii}" aria-label="Move entry down" ${ii === sec.items.length - 1 ? 'disabled' : ''}>${ICON.down}</button>
      <button type="button" class="icon-btn" data-act="i-del" data-s="${si}" data-i="${ii}" aria-label="Delete entry">${ICON.trash}</button></div>
    <div class="item-b"><div class="grid2">${fields}</div>${cur}${bl}</div></div>`;
}
function renderSections() {
  $('#sections').innerHTML = data.sections.map((sec, si) => `
    <section class="card sec ${sec.hidden ? 'hidden-sec' : ''}" data-si="${si}" aria-label="${esc(sec.title)} section">
      <div class="card-h">
        <button type="button" class="icon-btn drag" draggable="true" data-drag="${si}" aria-label="Drag to reorder (or use the arrows)" title="Drag to reorder">${ICON.grip}</button>
        <input class="sec-title" data-bind="sections.${si}.title" value="${esc(sec.title)}" aria-label="Section heading">
        <span class="type-tag">${TYPES[sec.type].label}</span>
        <button type="button" class="icon-btn" data-act="s-up" data-s="${si}" aria-label="Move section up" ${si === 0 ? 'disabled' : ''}>${ICON.up}</button>
        <button type="button" class="icon-btn" data-act="s-down" data-s="${si}" aria-label="Move section down" ${si === data.sections.length - 1 ? 'disabled' : ''}>${ICON.down}</button>
        <button type="button" class="icon-btn" data-act="s-hide" data-s="${si}" aria-label="${sec.hidden ? 'Show' : 'Hide'} section on the resume" aria-pressed="${sec.hidden}" title="${sec.hidden ? 'Hidden from the resume' : 'Shown on the resume'}">${sec.hidden ? ICON.eyeOff : ICON.eye}</button>
        <button type="button" class="icon-btn" data-act="s-del" data-s="${si}" aria-label="Delete section">${ICON.trash}</button>
      </div>
      <div class="card-b">${sec.items.length ? sec.items.map((it, ii) => itemHTML(sec, si, it, ii)).join('') : '<p class="empty-items">No entries yet.</p>'}
        <div class="add-row"><button type="button" class="btn sm" data-act="i-add" data-s="${si}">${ICON.plus}${TYPES[sec.type].add}</button></div></div>
    </section>`).join('');
  document.querySelectorAll('[data-hint^="sections."]').forEach(el => updateHint(el.dataset.hint));
  $('#addSection').innerHTML = Object.entries(TYPES).filter(([k]) => k === 'custom' || !data.sections.some(s => s.type === k)).map(([k, t]) => `<button type="button" class="chip" data-act="s-add" data-v="${k}">+ ${t.label}</button>`).join('');
}
function renderAll() { renderDesign(); renderContact(); renderSummary(); renderSections(); renderPreview(); }

// ---------- hints ----------
function updateHint(path) {
  const el = document.querySelector(`[data-hint="${CSS.escape(path)}"]`); if (!el) return;
  const val = getPath(path) || '';
  const hints = path === 'summary' ? summaryHints(val) : bulletHints(val, verbs);
  if (path === 'summary') { const c = $('#sumCount'); if (c) c.textContent = val.trim() ? `${val.trim().length} characters` : ''; }
  el.innerHTML = hints.map(h => `<div class="h-line ${h.kind}">${esc(h.msg)}${(h.chips || []).map(v => ` <button type="button" class="chip" data-act="verb" data-p="${esc(path)}" data-v="${esc(v)}" data-w="${esc(h.replace || '')}">${esc(v)}</button>`).join('')}</div>`).join('');
}

// ---------- preview ----------
let previewT, fitT, fitSeq = 0;
function renderPreview() {
  clearTimeout(previewT);
  previewT = setTimeout(() => {
    const ir = buildIR(data, data.settings), M = ir.M;
    const page = $('#page');
    page.innerHTML = pageHTML(ir, M);
    $('#paperTxt').textContent = `${PAPER[M.st.paper].label} · ${FONTS[M.font].label.split(' (')[0]} · ${M.s} pt`;
    layoutPreview();
    scheduleFit();
  }, 60);
}
function layoutPreview() {
  const page = $('#page'), doc = page.firstElementChild; if (!doc) return;
  const M = metrics(data.settings), pxPerPt = 96 / 72;
  doc.querySelectorAll('.pbreak').forEach(n => n.remove());
  const pageHpx = M.P.h * pxPerPt, top = doc.getBoundingClientRect().top, sc = doc.getBoundingClientRect().height / doc.offsetHeight || 1;
  let bottom = 0; for (const ch of doc.children) bottom = Math.max(bottom, (ch.getBoundingClientRect().bottom - top) / sc);
  const contentPx = bottom + M.m * pxPerPt;
  // approximate page breaks (the PDF engine decides the exact spot)
  const usable = (M.P.h - 2 * M.m) * pxPerPt;
  const contentH = contentPx - 2 * M.m * pxPerPt;
  for (let k = 1; k * usable < contentH - 1 && k < 6; k++) {
    const y = M.m * pxPerPt + k * usable;
    const d = document.createElement('div'); d.className = 'pbreak'; d.style.top = y + 'px'; d.innerHTML = `<span>Page ${k + 1} ≈ starts here</span>`; d.setAttribute('aria-hidden', 'true');
    doc.appendChild(d);
  }
  const fill = Math.round(100 * Math.max(0, contentH) / usable);
  $('#fillBar').style.width = Math.min(100, fill) + '%';
  $('#fillTxt').textContent = fill <= 100 ? `Page 1 is ${fill}% full` : `${fill}% of one page`;
  $('#fillWrap').classList.toggle('over', fill > 100);
  const scroller = $('#prevScroll'), avail = Math.max(200, scroller.clientWidth - (innerWidth < 900 ? 24 : 44));
  const wpx = M.P.w * pxPerPt, scale = Math.min(1.2, avail / wpx);
  page.style.transform = `scale(${scale})`;
  const stage = $('#stage'); stage.style.width = wpx * scale + 'px'; stage.style.height = Math.max(pageHpx, contentPx) * scale + 'px';
}
function scheduleFit() {
  clearTimeout(fitT);
  fitT = setTimeout(async () => {
    if (!window.pdfMake) { scheduleFit(); return; }
    const seq = ++fitSeq;
    try {
      let pages = 0;
      const ir = buildIR(data, data.settings);
      const pdf = await makePdf(pdfDefinition(ir, ir.M, {}, n => { pages = n; }), ir.M.font, FONT_BASE);
      await new Promise(res => pdf.getBuffer(res));
      if (seq !== fitSeq) return;
      showFit(pages);
    } catch (e) { console.warn(e); $('#fit').textContent = 'Fit check unavailable'; }
  }, 450);
}
function showFit(pages) {
  const el = $('#fit');
  el.dataset.pages = pages;
  if (pages <= 1) { el.className = 'pill ok'; el.textContent = '✓ Fits on one page'; }
  else if (pages === 2) { el.className = 'pill warn'; el.textContent = '2 pages: try Compact, Tight spacing or a smaller size to fit one'; }
  else { el.className = 'pill bad'; el.textContent = `${pages} pages: trim older roles or bullets`; }
}

// ---------- exports ----------
async function exportPdf() {
  const btn = $('#pdfBtn'); btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'Building PDF…';
  try {
    if (!window.pdfMake) throw new Error('PDF engine still loading, try again in a second');
    const ir = buildIR(data, data.settings), c = data.contact;
    const pdf = await makePdf(pdfDefinition(ir, ir.M, { title: `${c.name || 'Resume'} resume`, author: c.name || '', subject: 'Resume' }), ir.M.font, FONT_BASE);
    download(await pdfBlob(pdf), `${slug(c.name || 'my')}-resume.pdf`);
    toast('PDF downloaded');
  } catch (e) { console.error(e); toast('Could not build the PDF: ' + e.message); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
async function exportDocx() {
  try { download(await resumeDocx(data), `${slug(data.contact.name || 'my')}-resume.docx`); toast('Word file downloaded'); }
  catch (e) { console.error(e); toast('Could not build the Word file: ' + e.message); }
}
function exportJson() {
  download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${slug(data.contact.name || 'my')}-resume-backup.json`);
  toast('Backup saved');
}

// ---------- events ----------
function move(arr, i, d) { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }
function changed(structural) { save(); if (structural) renderSections(); renderPreview(); }

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.bind) {
    setPath(el.dataset.bind, el.value);
    if (el.dataset.bind.includes('.bullets.') || el.dataset.bind === 'summary') updateHint(el.dataset.bind);
    const item = el.closest('.item');
    if (item) { const [, si, , ii] = el.dataset.bind.split('.'); const sec = data.sections[+si]; const lab = itemLabel(sec, sec.items[+ii]); item.querySelector('.item-toggle .t').textContent = lab.t; item.querySelector('.item-toggle .d').textContent = lab.d; }
    changed(false);
  } else if (el.id === 'sizeRange') { data.settings.size = +el.value; $('#sizeOut').textContent = el.value + ' pt'; changed(false); }
  else if (el.id === 'accentPick') { data.settings.accent = el.value; document.querySelectorAll('[data-act="accent"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === el.value)); changed(false); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.bindCheck) { setPath(el.dataset.bindCheck, el.checked); changed(true); }
  else if (el.id === 'fontSel') { data.settings.font = el.value; changed(false); }
  else if (el.id === 'importFile') importJson(el);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, si = +b.dataset.s, ii = +b.dataset.i;
  const menu = $('#fileMenu'); if (menu.contains(b)) menu.open = false;
  switch (act) {
    case 'template': data.settings = settingsWithDefaults({ template: b.dataset.v, paper: data.settings.paper, spacing: data.settings.spacing }); renderDesign(); changed(false); break;
    case 'accent': data.settings.accent = b.dataset.v; renderDesign(); changed(false); break;
    case 'spacing': data.settings.spacing = b.dataset.v; renderDesign(); changed(false); break;
    case 'paper': data.settings.paper = b.dataset.v; renderDesign(); changed(false); break;
    case 'toggle': open.has(b.dataset.id) ? open.delete(b.dataset.id) : open.add(b.dataset.id); { const it = b.closest('.item'); it.classList.toggle('open'); b.setAttribute('aria-expanded', it.classList.contains('open')); } break;
    case 'i-add': { const it = newItem(data.sections[si].type); data.sections[si].items.push(it); open.add(it.id); changed(true); focusFirst(it.id); break; }
    case 'i-del': if (confirmDel('this entry', data.sections[si].items[ii])) { data.sections[si].items.splice(ii, 1); changed(true); } break;
    case 'i-up': move(data.sections[si].items, ii, -1); changed(true); break;
    case 'i-down': move(data.sections[si].items, ii, 1); changed(true); break;
    case 's-up': move(data.sections, si, -1); changed(true); break;
    case 's-down': move(data.sections, si, 1); changed(true); break;
    case 's-hide': data.sections[si].hidden = !data.sections[si].hidden; changed(true); break;
    case 's-del': if (confirm(`Delete the “${data.sections[si].title}” section?`)) { data.sections.splice(si, 1); changed(true); } break;
    case 's-add': { const s = newSection(b.dataset.v); data.sections.push(s); open.add(s.items[0].id); changed(true); document.querySelector(`.sec[data-si="${data.sections.length - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break; }
    case 'b-add': { const it = getPath(b.dataset.p); it.bullets.push(''); changed(true); const tas = document.querySelectorAll(`[data-bind^="${b.dataset.p}.bullets."]`); tas[tas.length - 1]?.focus(); break; }
    case 'b-del': getPath(b.dataset.p).bullets.splice(ii, 1); changed(true); break;
    case 'b-up': move(getPath(b.dataset.p).bullets, ii, -1); changed(true); break;
    case 'b-down': move(getPath(b.dataset.p).bullets, ii, 1); changed(true); break;
    case 'verb': { const p = b.dataset.p; setPath(p, applyVerb(getPath(p) || '', b.dataset.v, b.dataset.w || null)); const ta = document.querySelector(`[data-bind="${CSS.escape(p)}"]`); ta.value = getPath(p); updateHint(p); changed(false); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); break; }
    case 'pdf': exportPdf(); break;
    case 'docx': exportDocx(); break;
    case 'export-json': exportJson(); break;
    case 'sample': if (isEmpty() || confirm('Replace what you have with the sample resume? (Save a backup first if you want to keep it.)')) { data = sampleResume(settingsWithDefaults({ template: data.settings.template, paper: data.settings.paper })); open.clear(); save(); renderAll(); toast('Sample loaded: all names and companies are invented'); } break;
    case 'clear': if (confirm('Clear everything and start a blank resume? This cannot be undone.')) { data = blankResume(); open.clear(); save(); renderAll(); toast('Started fresh'); } break;
  }
});
function confirmDel(what, it) { const has = Object.entries(it).some(([k, v]) => k !== 'id' && (Array.isArray(v) ? v.some(x => x) : typeof v === 'string' && v)); return !has || confirm(`Delete ${what}?`); }
function focusFirst(id) { document.querySelector(`.item[data-id="${id}"] input`)?.focus(); }
function isEmpty() { return !data.contact.name && !data.summary && data.sections.every(s => s.items.every(i => !Object.entries(i).some(([k, v]) => k !== 'id' && (Array.isArray(v) ? v.some(x => x) : typeof v === 'string' && v)))); }

async function importJson(input) {
  const f = input.files[0]; input.value = ''; if (!f) return;
  try { data = normalize(JSON.parse(await f.text())); open.clear(); save(); renderAll(); toast('Backup opened'); }
  catch (e) { toast('That file is not a Resume Builder backup'); }
}

// drag to reorder sections (desktop); arrows work everywhere
let dragFrom = null;
document.addEventListener('dragstart', e => { const h = e.target.closest?.('[data-drag]'); if (!h) return; dragFrom = +h.dataset.drag; const sec = h.closest('.sec'); sec.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragFrom)); try { e.dataTransfer.setDragImage(sec, 20, 20); } catch (_) {} });
document.addEventListener('dragover', e => { if (dragFrom === null) return; const sec = e.target.closest('.sec'); if (!sec) return; e.preventDefault(); const r = sec.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; document.querySelectorAll('.sec').forEach(s => s.classList.remove('drop-before', 'drop-after')); sec.classList.add(after ? 'drop-after' : 'drop-before'); });
document.addEventListener('drop', e => {
  if (dragFrom === null) return; const sec = e.target.closest('.sec'); if (!sec) return; e.preventDefault();
  let to = +sec.dataset.si; if (sec.classList.contains('drop-after')) to++;
  const [s] = data.sections.splice(dragFrom, 1); if (to > dragFrom) to--; data.sections.splice(to, 0, s); dragFrom = null; changed(true);
});
document.addEventListener('dragend', () => { dragFrom = null; document.querySelectorAll('.sec').forEach(s => s.classList.remove('dragging', 'drop-before', 'drop-after')); });

// mobile tabs
document.querySelectorAll('.mtabs button').forEach(b => b.addEventListener('click', () => {
  const prev = b.dataset.tab === 'preview'; document.body.classList.toggle('show-preview', prev);
  document.querySelectorAll('.mtabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  if (prev) layoutPreview(); window.scrollTo(0, 0);
}));
document.addEventListener('click', e => { const m = $('#fileMenu'); if (m.open && !m.contains(e.target)) m.open = false; });
addEventListener('resize', () => layoutPreview());
document.fonts?.addEventListener?.('loadingdone', () => layoutPreview());

// ---------- start ----------
(async function start() {
  try { verbs = await (await fetch('data/action-verbs.json')).json(); } catch (e) { console.warn('verbs', e); }
  if (!data) { data = sampleResume(settingsWithDefaults({})); data._fresh = true; }
  const fresh = data._fresh; delete data._fresh;
  renderAll();
  if (fresh) toast('Showing a sample resume with invented details. Edit it or choose File → Start over.');
  // pre-load the fonts used by the preview so measurements are right
  document.fonts?.ready.then(() => layoutPreview());
})();
window.__resume = { get data() { return data; }, set data(v) { data = normalize(v); renderAll(); }, buildIR, metrics };
