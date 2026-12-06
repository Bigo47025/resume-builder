// Fit check worker: builds the PDF off the main thread and reports how many pages it has,
// so typing and scrolling never stutter while the "fits on one page" badge updates.
/* global pdfMake */
importScripts('../vendor/pdfmake.min.js');

const fontCache = {};
function b64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function loadFont(key, base) {
  if (!fontCache[key]) {
    fontCache[key] = Promise.all(['Regular', 'Bold', 'Italic', 'BoldItalic'].map(async v => {
      const r = await fetch(`${base}${key}-${v}.ttf`); if (!r.ok) throw new Error('font ' + key + ' ' + r.status);
      return [`${key}-${v}.ttf`, b64(await r.arrayBuffer())];
    })).then(Object.fromEntries);
    fontCache[key].catch(() => { delete fontCache[key]; });
  }
  return fontCache[key];
}

self.onmessage = async e => {
  const { id, dd, font, base } = e.data;
  try {
    const vfs = await loadFont(font, base);
    let pages = 0;
    // Same callbacks as pdfDefinition() in doc-engine.js (functions cannot be posted to a worker).
    dd.footer = (cur, count) => { pages = count; return null; };
    dd.pageBreakBefore = (node, following) => node.headlineLevel === 1 && following.length === 0;
    const fonts = { [font]: { normal: `${font}-Regular.ttf`, bold: `${font}-Bold.ttf`, italics: `${font}-Italic.ttf`, bolditalics: `${font}-BoldItalic.ttf` } };
    await new Promise(res => pdfMake.createPdf(dd, null, fonts, vfs).getBuffer(res));
    self.postMessage({ id, pages });
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
