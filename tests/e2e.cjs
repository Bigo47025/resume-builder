// End-to-end checks in headless Chrome. Usage: node tests/e2e.cjs [baseUrl] [outDir]
// Needs puppeteer-core (npm i --no-save puppeteer-core), Chrome, and poppler-utils (pdftotext, pdfinfo, pdffonts, pdftoppm).
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const base = (process.argv[2] || 'http://127.0.0.1:8000/').replace(/\/?$/, '/');
const out = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'resume-e2e-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${c ? '' : '  ' + extra}`); };
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });

async function waitDownload(dir, ext, before) {
  for (let i = 0; i < 100; i++) {
    const f = fs.readdirSync(dir).filter(n => n.endsWith(ext) && !before.includes(n));
    if (f.length && !fs.readdirSync(dir).some(n => n.endsWith('.crdownload'))) return path.join(dir, f[0]);
    await sleep(100);
  }
  return null;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  const problems = [], foreign = [];
  const watch = p => {
    p.on('pageerror', e => problems.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    // A load cancelled by a reload or navigation (net::ERR_ABORTED, e.g. the fit worker's engine) is not an error.
    p.on('requestfailed', r => { const f = r.failure(); if (!f || f.errorText !== 'net::ERR_ABORTED') problems.push('requestfailed: ' + r.url() + (f ? ' ' + f.errorText : '')); });
    p.on('request', r => { const u = r.url(); if (!u.startsWith(base) && !/^(data|blob):/.test(u)) foreign.push(u); });
    p.on('dialog', d => d.accept());
  };
  const page = await browser.newPage(); watch(page);
  await page.setViewport({ width: 1400, height: 900 });
  const dl = path.join(out, 'downloads'); fs.rmSync(dl, { recursive: true, force: true }); fs.mkdirSync(dl, { recursive: true });
  const cdp = await page.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });

  const res = await page.goto(base, { waitUntil: 'networkidle0' });
  ok(res.status() === 200, 'page returns HTTP 200');
  await page.waitForFunction(() => document.querySelector('#fit').dataset.pages, { timeout: 15000 });
  ok(await page.$eval('#page', e => e.innerText.includes('Avery Example')), 'first visit shows the invented sample resume');
  const waitFit = async () => { await page.evaluate(() => { delete document.querySelector('#fit').dataset.pages; }); await page.waitForFunction(() => document.querySelector('#fit').dataset.pages, { timeout: 15000 }); await sleep(200); return +(await page.$eval('#fit', e => e.dataset.pages)); };

  // every template x paper: real text PDF, right page size, page count matches the fit indicator
  const tpls = ['classic', 'modern', 'minimal', 'twocol', 'compact'];
  for (const t of tpls) for (const paper of ['LETTER', 'A4']) {
    await page.evaluate((t, paper) => { document.querySelector(`[data-act=paper][data-v=${paper}]`).click(); document.querySelector(`[data-act=template][data-v=${t}]`).click(); }, t, paper);
    const fitPages = await waitFit();
    const fill = await page.$eval('#fillTxt', e => e.textContent);
    const before = fs.readdirSync(dl);
    await page.click('#pdfBtn');
    const f = await waitDownload(dl, '.pdf', before);
    ok(!!f, `${t}/${paper}: PDF downloads`);
    if (!f) continue;
    const dest = path.join(out, `resume-${t}-${paper}.pdf`); fs.renameSync(f, dest);
    const info = sh('pdfinfo', [dest]);
    const pages = +info.match(/Pages:\s+(\d+)/)[1];
    const [w, h] = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/).slice(1).map(Number);
    const want = paper === 'A4' ? [595.28, 841.89] : [612, 792];
    ok(Math.abs(w - want[0]) < 1 && Math.abs(h - want[1]) < 1, `${t}/${paper}: page size ${w}x${h}`);
    ok(pages === 1 && fitPages === 1, `${t}/${paper}: sample fits one page (PDF ${pages}, indicator ${fitPages}, preview "${fill}")`);
    const txt = sh('pdftotext', ['-layout', dest, '-']);
    const need = ['Avery Example', 'Senior Operations Analyst', 'Example Freight Co.', 'Reduced late shipments', 'Example State University', 'Spanish', 'avery@example.com'];
    const miss = need.filter(s => !txt.includes(s));
    ok(!miss.length, `${t}/${paper}: text is extractable with pdftotext`, 'missing: ' + miss.join(', '));
    const fonts = sh('pdffonts', [dest]);
    ok(/TrueType|CID/.test(fonts) && /yes\s+yes/.test(fonts), `${t}/${paper}: fonts are embedded`);
    if (paper === 'LETTER') {
      sh('pdftoppm', ['-png', '-r', '60', '-f', '1', '-l', '1', dest, path.join(out, `pdf-${t}`)]);
      const el = await page.$('#page .doc-page'); await el.screenshot({ path: path.join(out, `preview-${t}.png`) });
    }
  }

  // long content: page count from the PDF matches the indicator, preview shows a page-break marker
  await page.evaluate(() => { const d = window.__resume.data; const exp = d.sections.find(s => s.type === 'experience'); for (let i = 0; i < 4; i++) exp.items.push(JSON.parse(JSON.stringify(exp.items[0]))); window.__resume.data = d; });
  const longPages = await waitFit();
  ok(longPages >= 2, `long resume reports ${longPages} pages`);
  ok(await page.$('.pbreak') !== null, 'preview marks where page 2 starts');
  { const before = fs.readdirSync(dl); await page.click('#pdfBtn'); const f = await waitDownload(dl, '.pdf', before); const p = f && +sh('pdfinfo', [f]).match(/Pages:\s+(\d+)/)[1]; ok(p === longPages, `long PDF has ${p} pages, same as the indicator`); }
  await page.evaluate(() => document.querySelector('[data-act=sample]').click()); await waitFit();

  // editing
  await page.evaluate(() => document.querySelector('[data-act=template][data-v=classic]').click());
  const nameSel = '[data-bind="contact.name"]';
  await page.$eval(nameSel, e => { e.focus(); e.select(); }); await page.keyboard.press('Backspace'); await page.type(nameSel, 'Casey Placeholder');
  await sleep(300);
  ok(await page.$eval('#page', e => e.innerText.includes('Casey Placeholder')), 'typing a name updates the live preview');
  // bullet helper: weak phrase → verb chip replaces it
  await page.evaluate(() => { const t = [...document.querySelectorAll('.item-toggle')][0]; t.click(); });
  await page.evaluate(() => document.querySelector('[data-act=b-add]').click());
  const bsel = await page.evaluate(() => { const tas = [...document.querySelector('.item').querySelectorAll('textarea[data-bind*=".bullets."]')]; return tas[tas.length - 1].dataset.bind; });
  await page.type(`[data-bind="${bsel}"]`, 'responsible for the weekly report');
  await sleep(200);
  const hint = await page.$eval(`[data-hint="${bsel}"]`, e => e.innerText);
  ok(/strong verb/i.test(hint) && /add a number/i.test(hint), 'weak bullet gets a verb tip and a quantify tip');
  await page.evaluate(b => document.querySelector(`[data-hint="${b}"] [data-act=verb]`).click(), bsel);
  const newB = await page.$eval(`[data-bind="${bsel}"]`, e => e.value);
  ok(/^[A-Z][a-z]+ the weekly report$/.test(newB), `verb chip rewrites the bullet ("${newB}")`);
  await page.evaluate(b => { const ta = document.querySelector(`[data-bind="${b}"]`); ta.value = 'x'.repeat(200); ta.dispatchEvent(new Event('input', { bubbles: true })); }, bsel);
  ok(/long bullet/i.test(await page.$eval(`[data-hint="${bsel}"]`, e => e.innerText)), 'long bullet warning shows');

  // reorder sections with arrows and with drag and drop
  const order = () => page.evaluate(() => window.__resume.data.sections.map(s => s.type).join(','));
  const o1 = await order();
  await page.evaluate(() => document.querySelector('.sec[data-si="1"] [data-act=s-up]').click());
  const o2 = await order();
  ok(o2.split(',')[0] === o1.split(',')[1], 'move-up arrow reorders sections');
  await sleep(200);
  const headings = await page.$$eval('#page .d-s .d-t', els => els.map(e => e.innerText));
  ok(headings.indexOf('EDUCATION') < headings.indexOf('EXPERIENCE'), 'preview follows the new order');
  await page.evaluate(() => {
    const dt = new DataTransfer(), src = document.querySelector('.sec[data-si="0"] [data-drag]'), dst = document.querySelector('.sec[data-si="2"]');
    const r = dst.getBoundingClientRect();
    src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    dst.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: r.bottom - 2 }));
    dst.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: r.bottom - 2 }));
    src.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
  });
  const o3 = await order();
  ok(o3.split(',')[2] === o2.split(',')[0], `drag and drop moves a section (${o3})`);

  // add / hide / delete sections
  await page.evaluate(() => document.querySelector('[data-act=s-add][data-v=volunteer]').click());
  ok((await order()).endsWith('volunteer'), 'add a Volunteer section');
  await page.evaluate(() => document.querySelector('[data-act=s-add][data-v=custom]').click());
  await page.type('.sec:last-of-type [data-bind$=".title"]:not(.sec-title)', 'Speaker, Example Meetup');
  await sleep(250);
  ok(await page.$eval('#page', e => e.innerText.includes('Speaker, Example Meetup')), 'custom section entry shows in the preview');
  await page.evaluate(() => document.querySelector('.sec:last-of-type [data-act=s-hide]').click()); await sleep(250);
  ok(!(await page.$eval('#page', e => e.innerText.includes('Speaker, Example Meetup'))), 'hidden section leaves the preview');
  await page.evaluate(() => document.querySelector('.sec:last-of-type [data-act=s-del]').click());
  ok(!(await order()).includes('custom'), 'delete a section');

  // persistence
  await sleep(500); await page.reload({ waitUntil: 'networkidle0' });
  { const v = await page.$eval(nameSel, e => e.value); ok(v === 'Casey Placeholder', 'edits survive a reload (localStorage)', v); }

  // JSON backup round trip
  { const before = fs.readdirSync(dl); await page.evaluate(() => document.querySelector('[data-act=export-json]').click()); const f = await waitDownload(dl, '.json', before);
    const j = f && JSON.parse(fs.readFileSync(f, 'utf8')); ok(j && j.contact.name === 'Casey Placeholder', 'JSON backup downloads');
    await page.evaluate(() => document.querySelector('[data-act=clear]').click()); await sleep(300);
    ok(await page.$eval(nameSel, e => e.value) === '', 'start over clears everything');
    const input = await page.$('#importFile'); await input.uploadFile(f); await sleep(600);
    ok(await page.$eval(nameSel, e => e.value) === 'Casey Placeholder', 'JSON backup restores'); }
  { fs.writeFileSync(path.join(out, 'bad.json'), '{"nope":'); const input = await page.$('#importFile'); await input.uploadFile(path.join(out, 'bad.json')); await sleep(400);
    ok(await page.$eval(nameSel, e => e.value) === 'Casey Placeholder' && /not a Resume Builder backup/.test(await page.$eval('#toast', e => e.textContent)), 'a broken file is rejected without losing data'); }

  // DOCX
  { const before = fs.readdirSync(dl); await page.evaluate(() => document.querySelector('.actions > [data-act=docx]').click()); const f = await waitDownload(dl, '.docx', before);
    ok(!!f, 'Word file downloads');
    if (f) { const xml = sh('unzip', ['-p', f, 'word/document.xml']); ok(xml.includes('Casey Placeholder') && xml.includes('Example Freight Co.'), 'Word file contains the resume text'); fs.copyFileSync(f, path.join(out, 'resume.docx')); } }

  // accessibility basics: every input has a label
  const unlabeled = await page.evaluate(() => [...document.querySelectorAll('input:not([type=file]),select,textarea')].filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.outerHTML.slice(0, 80)));
  ok(!unlabeled.length, 'every form control has a label', unlabeled.join(' | '));

  // phone
  const ph = await browser.newPage(); watch(ph);
  await ph.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ph.goto(base, { waitUntil: 'networkidle0' }); await sleep(800);
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: no sideways scrolling (editor)');
  ok(await ph.$eval('.mtabs', e => getComputedStyle(e).display !== 'none'), 'phone: Edit / Preview tabs show');
  await ph.type(nameSel, ' Jr.'); await sleep(200);
  await ph.tap('.mtabs [data-tab=preview]'); await sleep(600);
  ok(await ph.$eval('.pane.prev', e => getComputedStyle(e).display !== 'none') && await ph.$eval('#page', e => e.innerText.includes('Jr.')), 'phone: preview tab shows the edited resume');
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: no sideways scrolling (preview)');
  await ph.screenshot({ path: path.join(out, 'phone-preview.png') });
  await ph.tap('.mtabs [data-tab=edit]'); await sleep(300); await ph.screenshot({ path: path.join(out, 'phone-edit.png') });

  ok(!problems.length, 'no console errors', problems.join(' | '));
  ok(!foreign.length, 'no requests leave the site', foreign.slice(0, 5).join(' | '));
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed. Artifacts in ${out}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
