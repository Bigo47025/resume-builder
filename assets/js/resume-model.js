// Resume data model: section types, defaults, import validation and the layout (IR) builder.
import { TEMPLATES, metrics, run, T, ROW, BULLET, STACK, COLS, RULE, sectionHeading, settingsWithDefaults } from './doc-engine.js';

export const KEY = 'resume-builder:v1';
const MUTED = '#4b5563';

export const TYPES = {
  experience: { label: 'Experience', add: 'Add a job', fields: [['role', 'Job title', 'Operations Lead'], ['org', 'Company', 'Example Co.'], ['location', 'Location', 'City, ST'], ['start', 'Start', 'Mar 2021'], ['end', 'End', 'Present']], current: true, bullets: true },
  education: { label: 'Education', add: 'Add school', fields: [['degree', 'Degree or program', 'B.S. Business'], ['school', 'School', 'Example State University'], ['location', 'Location', 'City, ST'], ['start', 'Start', '2015'], ['end', 'End', '2019']], bullets: true },
  skills: { label: 'Skills', add: 'Add skill group', fields: [['name', 'Group', 'Tools'], ['value', 'Skills (comma separated)', 'Excel, SQL, Figma']], pairs: true },
  projects: { label: 'Projects', add: 'Add project', fields: [['name', 'Project name', 'Inventory dashboard'], ['role', 'Role or tech', 'React, SQL'], ['link', 'Link', 'example.com/project'], ['start', 'Start', '2023'], ['end', 'End', '2024']], bullets: true },
  certifications: { label: 'Certifications', add: 'Add certification', fields: [['name', 'Certification', 'Project Management Basics'], ['issuer', 'Issuer', 'Example Institute'], ['date', 'Date', '2024']] },
  volunteer: { label: 'Volunteer', add: 'Add volunteer role', fields: [['role', 'Role', 'Volunteer coordinator'], ['org', 'Organization', 'Community Food Pantry'], ['location', 'Location', 'City, ST'], ['start', 'Start', '2022'], ['end', 'End', 'Present']], current: true, bullets: true },
  languages: { label: 'Languages', add: 'Add language', fields: [['name', 'Language', 'Spanish'], ['level', 'Level', 'Conversational']], pairs: true },
  custom: { label: 'Custom section', add: 'Add entry', fields: [['title', 'Heading', 'Award or activity'], ['subtitle', 'Subheading', 'Organization'], ['location', 'Detail', 'City, ST'], ['date', 'Date', '2024']], bullets: true },
};
export const CONTACT_FIELDS = [['name', 'Full name', 'Avery Example'], ['headline', 'Headline', 'Operations Analyst'], ['email', 'Email', 'you@example.com'], ['phone', 'Phone', '(555) 010-0000'], ['location', 'Location', 'City, ST'], ['website', 'Website', 'example.com'], ['linkedin', 'LinkedIn', 'linkedin.com/in/you'], ['github', 'GitHub or portfolio', 'github.com/you']];

export const uid = () => Math.random().toString(36).slice(2, 10);
export function newItem(type) {
  const it = { id: uid() };
  for (const [k] of TYPES[type].fields) it[k] = '';
  if (TYPES[type].current) it.current = false;
  if (TYPES[type].bullets) it.bullets = [''];
  return it;
}
export function newSection(type) { return { id: uid(), type, title: TYPES[type].label, hidden: false, items: [newItem(type)] }; }
export function blankResume() {
  const contact = {}; for (const [k] of CONTACT_FIELDS) contact[k] = '';
  return { v: 1, contact, summary: '', sections: [newSection('experience'), newSection('education'), newSection('skills')], settings: settingsWithDefaults({}) };
}

const str = (v, max = 2000) => typeof v === 'string' ? v.slice(0, max) : (typeof v === 'number' ? String(v) : '');
// Accepts anything (an imported file, old localStorage) and returns a clean resume object.
export function normalize(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a resume file');
  const out = blankResume();
  const c = raw.contact && typeof raw.contact === 'object' ? raw.contact : {};
  for (const [k] of CONTACT_FIELDS) out.contact[k] = str(c[k], 200);
  out.summary = str(raw.summary, 3000);
  if (Array.isArray(raw.sections)) {
    out.sections = raw.sections.filter(s => s && TYPES[s.type]).slice(0, 30).map(s => ({
      id: str(s.id, 20) || uid(), type: s.type, title: str(s.title, 80) || TYPES[s.type].label, hidden: !!s.hidden,
      items: (Array.isArray(s.items) ? s.items : []).slice(0, 50).map(i => {
        const it = newItem(s.type); it.id = str(i && i.id, 20) || it.id;
        for (const [k] of TYPES[s.type].fields) it[k] = str(i && i[k], 300);
        if (TYPES[s.type].current) it.current = !!(i && i.current);
        if (TYPES[s.type].bullets) it.bullets = (Array.isArray(i && i.bullets) ? i.bullets : []).slice(0, 20).map(b => str(b, 600));
        return it;
      }),
    }));
  }
  out.settings = settingsWithDefaults(raw.settings || {});
  return out;
}

export function dateRange(a, b, current) {
  const end = current ? 'Present' : (b || '').trim(); a = (a || '').trim();
  return a && end ? `${a} – ${end}` : a || end;
}
export function entryOf(type, it) {
  switch (type) {
    case 'experience': case 'volunteer': return { title: it.role, subtitle: it.org, location: it.location, date: dateRange(it.start, it.end, it.current), bullets: it.bullets };
    case 'education': return { title: it.degree, subtitle: it.school, location: it.location, date: dateRange(it.start, it.end), bullets: it.bullets };
    case 'projects': return { title: it.name, subtitle: it.role, location: it.link, date: dateRange(it.start, it.end), bullets: it.bullets };
    case 'certifications': return { title: it.name, subtitle: it.issuer, date: it.date };
    case 'custom': return { title: it.title, subtitle: it.subtitle, location: it.location, date: it.date, bullets: it.bullets };
    case 'skills': return { label: it.name, value: it.value };
    case 'languages': return { label: it.name, value: it.level };
  }
  return {};
}
export const filled = e => Object.values(e).some(v => Array.isArray(v) ? v.some(x => x && x.trim()) : v && String(v).trim());

export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mix = c => Math.round(c * amt + 255 * (1 - amt)).toString(16).padStart(2, '0');
  return '#' + mix(r) + mix(g) + mix(b);
}

export function contactRuns(c) {
  const items = [];
  if (c.email) items.push(run(c.email, { link: 'mailto:' + c.email }));
  if (c.phone) items.push(run(c.phone, { link: 'tel:' + c.phone.replace(/[^\d+]/g, '') }));
  if (c.location) items.push(run(c.location));
  for (const k of ['website', 'linkedin', 'github']) if (c[k]) items.push(run(c[k], { link: /^https?:/i.test(c[k]) ? c[k] : 'https://' + c[k] }));
  return items;
}
export function joinRuns(items, sep) { const out = []; items.forEach((r, i) => { if (i) out.push(run(sep, { color: '#9ca3af' })); out.push(r); }); return out; }

// Build the shared layout for the preview and the PDF.
export function buildIR(data, settings) {
  const M = metrics(settings || data.settings), Tm = M.T, a = M.accent, s = M.s;
  const c = data.contact || {};
  const two = Tm.layout === 'two';
  const nameColor = Tm.nameColor === 'accent' ? a : '#111827';
  const subStyle = Tm.sub === 'italic' ? { italics: true } : Tm.sub === 'accent' ? { color: a, bold: true } : { color: MUTED };
  const nodes = [];
  const name = (c.name || '').trim() || 'Your Name';
  nodes.push(T([run(name, { bold: true, color: (c.name || '').trim() ? nameColor : '#9ca3af' })], { size: M.name, align: Tm.align, cs: Tm.heading === 'caps' ? 0.5 : 0 }));
  if (c.headline) nodes.push(T([run(c.headline)], { size: s * 1.15, color: two ? MUTED : (Tm.nameColor === 'accent' ? '#374151' : MUTED), align: Tm.align, mt: s * 0.2 }));
  const cr = contactRuns(c);
  if (!two && cr.length) nodes.push(T(joinRuns(cr, '  |  '), { size: s * 0.95, color: '#374151', align: Tm.align, mt: s * 0.45 }));

  const sideW = two ? Math.round(M.W * 0.31) : 0, gap = two ? 20 : 0, mainW = two ? M.W - sideW - gap : M.W;

  const entryNodes = (type, e, width, narrow, first) => {
    const out = [];
    const mt = first ? M.headGap : M.entryGap;
    if (e.label !== undefined) {
      if (narrow) {
        const stack = [];
        if (e.label) stack.push(T([run(e.label, { bold: true })]));
        if (e.value) stack.push(T([run(e.value)], { color: '#374151', mt: e.label ? M.lineGap : 0 }));
        out.push(STACK(stack, { mt: first ? M.headGap : M.entryGap * 0.8 }));
      } else {
        out.push(T([run(e.label ? e.label + ': ' : '', { bold: true }), run(e.value || '')], { mt: first ? M.headGap : M.lineGap * 2.5 }));
      }
      return out;
    }
    const head = [];
    if (narrow) {
      if (e.title) head.push(T([run(e.title, { bold: true })]));
      if (e.subtitle) head.push(T([run(e.subtitle, subStyle)], { mt: M.lineGap }));
      const meta = [e.date, e.location].filter(Boolean).join(' · ');
      if (meta) head.push(T([run(meta)], { color: MUTED, size: s * 0.92, mt: M.lineGap }));
    } else if (Tm.date === 'inline') {
      const left = [run(e.title || '', { bold: true })];
      if (e.subtitle) left.push(run((e.title ? ', ' : '') + e.subtitle, subStyle.italics ? { italics: true } : {}));
      if (e.location) left.push(run('  ·  ' + e.location, { color: MUTED }));
      head.push(ROW(T(left), T([run(e.date || '')], { color: MUTED })));
    } else {
      head.push(ROW(T([run(e.title || '', { bold: true })]), T([run(e.date || '')], { color: MUTED })));
      if (e.subtitle || e.location) head.push(ROW(T([run(e.subtitle || '', subStyle)]), T([run(e.location || '')], { color: MUTED }), { mt: M.lineGap }));
    }
    const bl = (e.bullets || []).filter(b => b && b.trim());
    const markColor = Tm.heading === 'rule' ? undefined : a;
    // keep the entry header together with its first bullet
    const firstB = bl.length ? [BULLET(bl[0].trim(), { mt: M.lineGap * 1.5, markColor })] : [];
    out.push(STACK([...head, ...firstB], { mt, unbreakable: true }));
    bl.slice(1).forEach(b => out.push(BULLET(b.trim(), { mt: M.lineGap, markColor })));
    return out;
  };

  const sectionNodes = (sec, width, narrow, isFirst) => {
    const entries = sec.items.map(it => entryOf(sec.type, it)).filter(filled);
    if (!entries.length) return [];
    const out = [sectionHeading(sec.title || TYPES[sec.type].label, M, width, isFirst ? (two ? 0 : M.sectionGap) : M.sectionGap)];
    entries.forEach((e, i) => out.push(...entryNodes(sec.type, e, width, narrow, i === 0)));
    return out;
  };

  const vis = (data.sections || []).filter(sec => !sec.hidden);
  if (!two) {
    let first = true;
    if ((data.summary || '').trim()) { nodes.push(sectionHeading('Summary', M, M.W, M.sectionGap), T(data.summary.trim(), { mt: M.headGap })); first = false; }
    for (const sec of vis) { const n = sectionNodes(sec, M.W, false, first); if (n.length) { nodes.push(...n); first = false; } }
    return { nodes, M };
  }
  // two-column
  const side = [], main = [];
  if (cr.length) {
    side.push(sectionHeading('Contact', M, sideW, 0));
    cr.forEach((r, i) => side.push(T([r], { mt: i ? M.lineGap * 2 : M.headGap, size: s * 0.95 })));
  }
  let mainFirst = true;
  if ((data.summary || '').trim()) { main.push(sectionHeading('Summary', M, mainW, 0), T(data.summary.trim(), { mt: M.headGap })); mainFirst = false; }
  for (const sec of vis) {
    const toSide = Tm.side.includes(sec.type);
    if (toSide) side.push(...sectionNodes(sec, sideW, true, side.length === 0));
    else { const n = sectionNodes(sec, mainW, false, mainFirst); if (n.length) { main.push(...n); mainFirst = false; } }
  }
  nodes.push(RULE(1.2, a, M.W, { mt: s * 0.8 }));
  nodes.push(COLS(side, main, { sw: sideW, gap, mt: M.sectionGap * 0.9 }));
  return { nodes, M };
}
