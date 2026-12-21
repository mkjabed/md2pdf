#!/usr/bin/env node
// Usage: node md2pdf.js input.md output.pdf [--paper A4|Letter] [--theme clean|academic|gh] [--margin 20]
// Needs: npm i markdown-it markdown-it-footnote markdown-it-task-lists playwright && npx playwright install chromium
// Reuses the <style id="s"> block from index.html (keep both files in the same folder).
const fs = require('fs'), path = require('path');
const MarkdownIt = require('markdown-it'), { chromium } = require('playwright');

const o = { paper: 'A4', theme: 'clean', margin: '20' }, pos = [];
for (let i = 2; i < process.argv.length; i++) {
  const x = process.argv[i];
  x.startsWith('--') ? (o[x.slice(2)] = process.argv[++i]) : pos.push(x);
}
if (pos.length < 2) { console.error('node md2pdf.js input.md output.pdf [--paper A4] [--theme academic] [--margin 20]'); process.exit(1); }

const css = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<style id="s">([\s\S]*?)<\/style>/)[1];
const md = new MarkdownIt({ html: true, linkify: true })
  .use(require('markdown-it-footnote')).use(require('markdown-it-task-lists'));
const src = fs.readFileSync(pos[0], 'utf8').replace(/^[ \t]*<!--\s*pagebreak\s*-->[ \t]*$/gm, '\n<div class="pb"></div>\n');

const html = `<!doctype html><meta charset="utf-8"><style>${css}@page{size:${o.paper};margin:${o.margin}mm}</style>
<main><div id="pv"><article id="page" class="t-${o.theme}" style="font-size:11pt;line-height:1.5">${md.render(src)}</article></div></main>`;

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: pos[1], preferCSSPageSize: true });
  await b.close();
  console.log('Wrote', pos[1]);
})();
