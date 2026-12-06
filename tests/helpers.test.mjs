// Unit tests for the writing helpers and the resume model. Run: node tests/helpers.test.mjs (Node 18+, no dependencies)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bulletHints, summaryHints, applyVerb, weakStart, suggestVerbs } from '../assets/js/helpers.js';
import { normalize, blankResume, buildIR, dateRange, TYPES } from '../assets/js/resume-model.js';
import { metrics, TEMPLATES, nodePDF, pdfDefinition } from '../assets/js/doc-engine.js';
const verbs = JSON.parse(fs.readFileSync(new URL('../data/action-verbs.json', import.meta.url)));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('weak openings are detected', () => { assert.equal(weakStart('Responsible for payroll', verbs), 'responsible for'); assert.equal(weakStart('Led payroll', verbs), null); });
t('weak bullet gets a swap tip with verb chips', () => { const h = bulletHints('Helped with onboarding new hires', verbs); assert.equal(h[0].kind, 'warn'); assert.ok(h[0].chips.length >= 3); assert.ok(h.some(x => /number/.test(x.msg))); });
t('strong bullet with a number gets no warnings', () => { const h = bulletHints('Reduced onboarding time 30% by building a checklist used by 12 managers', verbs); assert.ok(!h.some(x => x.kind === 'warn')); assert.ok(!h.some(x => /number/.test(x.msg))); });
t('long bullets are flagged', () => assert.ok(bulletHints('Led ' + 'a'.repeat(200) + ' 5', verbs).some(x => /Long bullet/.test(x.msg))));
t('applyVerb replaces the weak phrase', () => { assert.equal(applyVerb('responsible for the weekly report', 'Owned', 'responsible for'), 'Owned the weekly report'); assert.equal(applyVerb('', 'Led'), 'Led '); });
t('verb suggestions follow the bullet topic', () => assert.ok(suggestVerbs('analyzed the data', verbs).includes('Analyzed')));
t('summary hints', () => { assert.ok(summaryHints('I am a hard worker').some(x => /“I”/.test(x.msg))); assert.ok(summaryHints('x'.repeat(700)).some(x => x.kind === 'warn')); });
t('date ranges', () => { assert.equal(dateRange('Jan 2020', '', true), 'Jan 2020 – Present'); assert.equal(dateRange('2019', '2023'), '2019 – 2023'); assert.equal(dateRange('', '2023'), '2023'); });
t('normalize repairs junk and drops unknown sections', () => {
  const r = normalize({ contact: { name: 42 }, sections: [{ type: 'evil', items: [] }, { type: 'experience', items: [{ role: 'X', bullets: ['a', 7] }] }], settings: { template: 'nope', size: 99 } });
  assert.equal(r.contact.name, '42'); assert.equal(r.sections.length, 1); assert.deepEqual(r.sections[0].items[0].bullets, ['a', '7']);
  assert.equal(r.settings.template, 'classic'); assert.equal(r.settings.size, 13);
  assert.throws(() => normalize(null));
});
t('every template builds a layout and a pdfmake definition', () => {
  const d = blankResume(); d.contact.name = 'Test Person'; d.sections[0].items[0] = { ...d.sections[0].items[0], role: 'Role', org: 'Org', start: '2020', bullets: ['Led things 5x'] };
  for (const k of Object.keys(TEMPLATES)) {
    const ir = buildIR(d, { ...d.settings, template: k }); const dd = pdfDefinition(ir, ir.M);
    assert.ok(JSON.stringify(dd.content).includes('Test Person'), k); assert.ok(JSON.stringify(dd.content).includes('Led things 5x'), k);
  }
});
t('A4 and Letter page sizes', () => { assert.equal(metrics({ paper: 'A4' }).P.w, 595.28); assert.equal(metrics({ paper: 'LETTER' }).P.h, 792); });
t('all section types are defined with fields', () => { for (const [k, v] of Object.entries(TYPES)) assert.ok(v.fields.length >= 2, k); });
console.log(`\n${n} tests passed`);
