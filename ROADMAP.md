# Roadmap

Three next improvements, highest value first. None of this is started.

## 1. Put the page-break marker where the PDF actually breaks

The “Page 2 starts here” line is a height estimate. `layoutPreview()` in `assets/js/app.js` divides the HTML preview’s height by one page of usable points and drops a `.pbreak` at each multiple. The “Fits on one page” badge is separate: `scheduleFit()` builds the real PDF and counts pages in the pdfmake footer callback.

Those two disagree when pdfmake keeps pieces together. Section headings are marked `keep: true`, which sets `headlineLevel: 1`, and `pdfDefinition()` moves a heading that would sit alone at the bottom of a page. A job header plus its first bullet is one `unbreakable` stack in `buildIR()` (`assets/js/resume-model.js`). The marker does not know about either rule, so it can sit in the middle of an entry the PDF moved onto the next page. The fill meter (“Page 1 is N% full”) uses the same HTML measurement.

**Scope.** During the fit check, record the first content node on each PDF page and place `.pbreak` from that. Leave the fill meter as an HTML estimate. Extend the long-resume check in `tests/e2e.cjs` so the text under the marker matches the first line of PDF page 2 (`pdftotext -f 2 -l 2`). Do not change templates, margins, or the one-page badge.

## 2. Undo and redo for this editing session

Bullet delete (`b-del` in `assets/js/app.js`) has no confirm. File → Start over confirms, then tells the user it cannot be undone. `save()` writes the whole resume to `localStorage` (`resume-builder:v1`) 250ms later, so a reload cannot bring the previous version back. Verb chips, reordering, and “Load the sample resume” go through the same path.

**Scope.** Keep an in-memory stack of resume snapshots, capped at 50. Push a snapshot before each structural edit, and debounce typing into one snapshot per pause. Add Undo and Redo to the File menu, plus Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Do not write the stack to `localStorage`, and do not add a server. Cover it with a small pure helper under `assets/js/` (unit-tested from `tests/helpers.test.mjs`) and one browser check: delete a bullet, undo, and confirm the text is back.

## 3. Allow a second copy of a built-in section

“Add a section” hides a built-in type once the resume already has one:

```js
Object.entries(TYPES).filter(([k]) => k === 'custom' || !data.sections.some(s => s.type === k))
```

That is `renderSections()` in `assets/js/app.js`. A second Experience (for example an “Earlier career” block) or a second Education has to be a Custom section. Custom has different fields and no “I currently work here” checkbox. Headings can already be renamed; the limit is one section per type. `normalize()` already accepts up to 30 sections and does not reject a repeated type.

**Scope.** Keep offering every type in `TYPES`, including types already on the resume. New sections still go through `newSection()`, still default the title to the type label so it can be renamed, and still stop at the existing 30-section cap. In the two-column template, a repeated type follows the same sidebar rule as the first (`TEMPLATES.twocol.side`: skills, languages, certifications). Add one browser check that two Experience sections, with different headings, both appear in the PDF text. Do not add new section types.
