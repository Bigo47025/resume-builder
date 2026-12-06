<div align="center">

<a href="https://bigo47025.github.io/resume-builder/"><img src="docs/hero.png" alt="Resume Builder screenshot" width="100%"></a>

# Resume Builder

**Five ATS-friendly templates, a live preview and a real text PDF. No sign-up, no watermark.**

<a href="https://bigo47025.github.io/resume-builder/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<a href="https://github.com/Bigo47025/resume-builder/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Bigo47025/resume-builder/ci.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/resume-builder/)

</div>

A **100% free** resume builder that runs entirely in your browser. No sign-up, no watermark, no paywall, no ads and no tracking. Fill in your details, pick one of five ATS-friendly templates, watch the page update live, and download a clean **text PDF** (US Letter or A4) or a **Word file**.

## Features

| Area | What you get |
| --- | --- |
| **Sections** | Contact, summary, experience, education, skills, projects, certifications, volunteer, languages and any number of **custom sections**. Rename any heading, hide a section without deleting it |
| **Reorder** | Drag sections by the handle, or use the up/down arrows (keyboard and phone friendly). Move entries and bullets up and down too |
| **Writing help** | Action-verb chips that replace weak openers like “Responsible for…”, a **quantify your impact** nudge when a bullet has no number, and length warnings for bullets and the summary |
| **5 templates** | Classic, Modern, Minimal, Two-column and Compact. All use real, selectable text in a simple reading order, so applicant tracking systems can read them |
| **Design controls** | Accent color (8 presets or any color), 5 bundled fonts (Inter, Roboto, Lato, Source Serif, PT Serif), text size, tight/normal/relaxed spacing, Letter or A4 |
| **Live preview + fit check** | The preview uses the same fonts and measurements as the PDF. A badge says whether you fit on **one page**, a meter shows how full page 1 is, and a marker shows where page 2 would start |
| **PDF export** | A real text PDF built in the browser with embedded fonts, clickable email and links, and document title/author metadata. Not a screenshot |
| **Word export** | A clean single-column `.docx` you can keep editing in Word or Google Docs |
| **Your data** | Saved automatically in this browser (localStorage). Save and open **JSON backups** to move between devices |
| **Everywhere** | Phone-friendly editor with Edit / Preview tabs, keyboard accessible, every field labeled |

## Screenshots

All screenshots use the built-in sample resume. **Every name, company and contact detail in it is invented.**

<p align="center"><img src="docs/screenshots/templates.png" alt="The five templates rendered from real PDF exports: Classic, Modern, Minimal, Two-column and Compact" width="100%"></p>

| Writing help on a weak bullet | On a phone |
| :---: | :---: |
| <img src="docs/screenshots/bullet-helper.png" width="430" alt="A bullet starting with Responsible for, with verb chips and a quantify tip"> | <img src="docs/screenshots/phone.png" width="400" alt="Editor and preview tabs on a phone"> |

## How it works

- **One layout, two renderers.** The resume is turned into a small layout description (text runs, rows with right-aligned dates, rules, bullets, columns) measured in points. `doc-engine.js` renders that same description to HTML for the preview and to a [pdfmake](https://pdfmake.github.io/) document for the PDF, so spacing, fonts and line heights match.
- **Matching line heights.** Each bundled font's line-height ratio comes from its own metrics table, and spacing settings are converted per font, so the HTML preview and the PDF wrap and space lines the same way.
- **Honest fit check.** After each edit the app quietly builds the PDF in memory, in a background worker so typing never stutters on phones, and counts its pages; that is what the “Fits on one page” badge reports. Section headings are never left alone at the bottom of a page, and a job title stays with its first bullet.
- **ATS-friendly output.** Text is real text in reading order (in the two-column template the sidebar is read first, then the main column). `pdftotext` extracts every line in the automated tests.
- **Word export** uses the [docx](https://docx.js.org/) library, loaded only when you click the button.

## Privacy

- Nothing you type leaves your device: there is no server, no account, no analytics and no third-party requests (the end-to-end test fails if any request leaves the site).
- Your resume is stored in this browser's localStorage under `resume-builder:v1`. **Start over** clears it.
- The companion [Cover Letter Builder](https://bigo47025.github.io/cover-letter-builder/) on the same site can *read* your contact details from that key to save you retyping. It never writes to it.

## Tech

- JavaScript (ES modules)
- pdfmake
- docx
- localStorage
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/resume-builder.git
cd resume-builder
```

```sh
python3 -m http.server 8080   # then open http://localhost:8080
```

#### Tests

GitHub Actions runs these on every push and every pull request: `npm test`, then `npm run serve` and `npm run e2e` ([workflow](https://github.com/Bigo47025/resume-builder/actions/workflows/ci.yml)).

```sh
npm test                                   # unit tests: writing helpers, data model, every template builds a PDF definition
npm i --no-save puppeteer-core             # once, for the browser tests
node tests/e2e.cjs http://127.0.0.1:8080/  # 80 end-to-end checks in headless Chrome (needs poppler-utils)
```

The end-to-end test exports every template at both paper sizes and checks that the PDF has the right page size, fits one page (and agrees with the on-screen indicator), has **extractable text** (`pdftotext`) and **embedded fonts** (`pdffonts`). It also checks a two-page resume, the bullet helpers, drag-and-drop and arrow reordering, hide/delete/add sections, reload persistence, JSON backup/restore, bad-file handling, Word export, form labels, the phone layout, no console errors and no outside requests.

## Project structure

```text
resume-builder/
├── .github/
│   └── workflows/
│       └── ci.yml  # unit tests and headless Chrome checks
├── assets/
│   ├── css/  # styles
│   │   ├── app.css
│   │   ├── base.css
│   │   └── fonts.css
│   ├── img/  # icons and images
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon.svg
│   ├── js/  # app code
│   │   ├── app.js
│   │   ├── doc-engine.js
│   │   ├── docx-export.js
│   │   ├── helpers.js
│   │   ├── resume-model.js
│   │   └── sample.js
│   └── vendor/  (23 files)
├── data/  # data files the app reads
│   └── action-verbs.json
├── docs/
│   ├── screenshots/  # screenshots used in this README
│   │   ├── bullet-helper.png
│   │   ├── phone.png
│   │   └── templates.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   ├── e2e.cjs
│   └── helpers.test.mjs
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
├── package.json
├── README.md
└── ROADMAP.md  # the next three improvements, not started
```

## Credits and sources

### Credits

- [pdfmake](https://github.com/bpampuch/pdfmake) 0.2 (MIT) for PDF generation and [docx](https://github.com/dolanmiu/docx) 9 (MIT) for Word export, both vendored in `assets/vendor/`.
- Fonts under the SIL Open Font License 1.1, subset to Latin: [Inter](https://github.com/rsms/inter), [Roboto](https://github.com/googlefonts/roboto-classic), [Lato](https://www.latofonts.com/), [Source Serif 4](https://github.com/adobe-fonts/source-serif), [PT Serif](https://www.paratype.com/). License texts are in `assets/vendor/fonts/OFL-LICENSES.txt`.

## Part of a free career toolkit

All six run in the browser with no sign-up and cross-link in their footers:
[Resume Builder](https://bigo47025.github.io/resume-builder/) · [Cover Letter Builder](https://bigo47025.github.io/cover-letter-builder/) · [Job Application Tracker](https://bigo47025.github.io/job-application-tracker/) · [Job Finder add-on](https://bigo47025.github.io/job-finder-extension/) · [Job Post Decoder](https://bigo47025.github.io/job-post-decoder/) · [Interview Prep Cards](https://bigo47025.github.io/interview-prep-cards/)

## License

Released under the [MIT License](LICENSE).
