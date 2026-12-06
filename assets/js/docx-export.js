// Word (.docx) export, built in the browser with the vendored docx library. Single column on purpose:
// it is the most reliable layout for applicant tracking systems and for editing in Word or Google Docs.
import { TYPES, entryOf, filled } from './resume-model.js';
import { FONTS, metrics } from './doc-engine.js';

let loading;
function loadLib() {
  if (window.docx) return Promise.resolve(window.docx);
  return loading ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'assets/vendor/docx.min.js';
    s.onload = () => res(window.docx); s.onerror = () => { loading = null; rej(new Error('Could not load the DOCX library')); };
    document.head.appendChild(s);
  });
}

export async function resumeDocx(data) {
  const D = await loadLib();
  const { Document, Packer, Paragraph, TextRun, AlignmentType, TabStopType, BorderStyle, LevelFormat } = D;
  const M = metrics(data.settings), font = FONTS[M.font].word, accent = M.accent.slice(1);
  const hp = pt => Math.round(pt * 2), tw = pt => Math.round(pt * 20);
  const right = tw(M.W);
  const c = data.contact, kids = [];
  const center = M.T.align === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT;
  kids.push(new Paragraph({ alignment: center, children: [new TextRun({ text: c.name || 'Your Name', bold: true, size: hp(M.name), color: M.T.nameColor === 'accent' ? accent : '111827' })] }));
  if (c.headline) kids.push(new Paragraph({ alignment: center, spacing: { before: 40 }, children: [new TextRun({ text: c.headline, size: hp(M.s * 1.15), color: '4B5563' })] }));
  const contacts = [c.email, c.phone, c.location, c.website, c.linkedin, c.github].filter(Boolean);
  if (contacts.length) kids.push(new Paragraph({ alignment: center, spacing: { before: 80 }, children: [new TextRun({ text: contacts.join('  |  '), size: hp(M.s * 0.95), color: '374151' })] }));
  const heading = t => new Paragraph({ spacing: { before: tw(M.sectionGap), after: tw(M.headGap * 0.6) }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 2 } },
    children: [new TextRun({ text: t.toUpperCase(), bold: true, size: hp(M.head), color: M.T.heading === 'rule' ? '111827' : accent, characterSpacing: 12 })] });
  const tabbed = (left, rightText, opts = {}) => new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: right }], spacing: { before: opts.before || 0 },
    children: [...left, ...(rightText ? [new TextRun({ text: '\t' + rightText, color: '4B5563' })] : [])] });
  if ((data.summary || '').trim()) { kids.push(heading('Summary')); kids.push(new Paragraph({ children: [new TextRun(data.summary.trim())] })); }
  for (const sec of data.sections.filter(s => !s.hidden)) {
    const entries = sec.items.map(it => entryOf(sec.type, it)).filter(filled);
    if (!entries.length) continue;
    kids.push(heading(sec.title || TYPES[sec.type].label));
    entries.forEach((e, i) => {
      if (e.label !== undefined) { kids.push(new Paragraph({ spacing: { before: i ? 40 : 0 }, children: [new TextRun({ text: e.label ? e.label + ': ' : '', bold: true }), new TextRun(e.value || '')] })); return; }
      kids.push(tabbed([new TextRun({ text: e.title || '', bold: true })], e.date, { before: i ? tw(M.entryGap) : 0 }));
      if (e.subtitle || e.location) kids.push(tabbed([new TextRun({ text: e.subtitle || '', italics: M.T.sub === 'italic' })], e.location));
      (e.bullets || []).filter(b => b && b.trim()).forEach(b => kids.push(new Paragraph({ numbering: { reference: 'dots', level: 0 }, spacing: { before: 20 }, children: [new TextRun(b.trim())] })));
    });
  }
  const size = M.st.paper === 'A4' ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 };
  const doc = new Document({
    creator: 'Free career toolkit', title: (c.name || 'Resume') + ' resume',
    styles: { default: { document: { run: { font, size: hp(M.s) }, paragraph: { spacing: { line: Math.round(240 * M.lh) } } } } },
    numbering: { config: [{ reference: 'dots', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 300, hanging: 220 } } } }] }] },
    sections: [{ properties: { page: { size, margin: { top: tw(M.m), bottom: tw(M.m), left: tw(M.m), right: tw(M.m) } } }, children: kids }],
  });
  return Packer.toBlob(doc);
}
