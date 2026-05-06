#!/usr/bin/env node
/**
 * generate.js
 * Converts template.md into an ATS-friendly A4 PDF.
 *
 * Usage (from this directory):
 *   node generate.js              → output/cv.pdf
 *   node generate.js my-cv.pdf   → output/my-cv.pdf
 *
 * Dependencies:
 *   npm install
 */

"use strict";

const fs = require("fs");
const path = require("path");

const DIR = __dirname;
const OUTPUT_DIR = path.join(DIR, "output");
const TEMPLATE = path.join(DIR, "template.md");

// ─── CSS ─────────────────────────────────────────────────────────────────────

const CSS = `
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

body {
  font-family: 'Arial', 'Helvetica Neue', Helvetica, sans-serif;
  font-size: 8.5pt;
  line-height: 1.25;
  color: #1a1a1a;
}

/* ══════════════════════════════════════
   HEADER  (h1 = name, h2 = role, p = contact)
   ══════════════════════════════════════ */

h1 {
  font-size: 22pt;
  font-weight: 700;
  color: #111111;
  text-align: center;
  letter-spacing: 0;
  margin-bottom: 2pt;
}

h1 + h2 {
  font-size: 15pt;
  font-weight: 400;
  font-style: italic;
  color: #444444;
  text-align: center;
  text-transform: none;
  letter-spacing: normal;
  border: none;
  padding-bottom: 0;
  margin-top: 0;
  margin-bottom: 6pt;
}

h1 + h2 + p {
  font-size: 8.5pt;
  color: #555555;
  text-align: center;
  letter-spacing: 0.01em;
  margin-bottom: 0;
}

/* ══════════════════════════════════════
   SECTION HEADERS  (h2 = all other h2s)
   ══════════════════════════════════════ */

h2 {
  font-size: 9pt;
  font-weight: 700;
  color: #111111;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 0.75pt solid #111111;
  padding-bottom: 1.5pt;
  margin-top: 7pt;
  margin-bottom: 3pt;
}

/* ══════════════════════════════════════
   HR  (hidden — h2 border used instead)
   ══════════════════════════════════════ */

hr {
  display: none;
}

/* ══════════════════════════════════════
   PARAGRAPHS
   ══════════════════════════════════════ */

p {
  font-size: 8.5pt;
  color: #1a1a1a;
  margin-bottom: 2pt;
  line-height: 1.25;
}

/* ══════════════════════════════════════
   BULLET LISTS
   ══════════════════════════════════════ */

ul {
  margin-left: 10pt;
  margin-top: 1pt;
  margin-bottom: 7pt;
  padding: 0;
}

li {
  margin-bottom: 1pt;
  color: #1a1a1a;
  font-size: 8.5pt;
  line-height: 1.25;
}

/* ══════════════════════════════════════
   BOLD & LINKS
   ══════════════════════════════════════ */

strong {
  font-weight: 700;
  color: #111111;
}

a {
  color: #1a1a1a;
  text-decoration: none;
}

em {
  font-style: italic;
  color: #444444;
}

/* ══════════════════════════════════════
   ENTRY HEADER  (company/role row + date)
   Format in markdown:
     **Company**, Role | Start – End | City, Country
   ══════════════════════════════════════ */

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 6pt;
  margin-bottom: 1pt;
}
.entry-left {
  flex: 1;
  font-size: 8.5pt;
  color: #1a1a1a;
}
.entry-date {
  font-size: 8.5pt;
  color: #1a1a1a;
  white-space: nowrap;
  flex-shrink: 0;
}

/* Keep title row + bullets on the same page */
.entry-block {
  break-inside: avoid;
  page-break-inside: avoid;
}
.entry-block + .entry-block {
  margin-top: 6pt;
}

/* Project hyperlinks — link icon, no underline */
.entry-header .entry-left a {
  color: #1a1a1a;
  text-decoration: none;
}
.entry-header .entry-left a::after {
  content: " 🔗";
  font-size: 7pt;
  text-decoration: none;
  display: inline-block;
}

/* ══════════════════════════════════════
   SKILLS GRID  — 4 columns
   Format in markdown (no blank lines between skill rows):
     **Category**
     Item A, Item B, Item C
   ══════════════════════════════════════ */

.skills-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  column-gap: 10pt;
  row-gap: 1.5pt;
  margin-top: 2pt;
}
.skill-item {
  font-size: 8.5pt;
  color: #1a1a1a;
  break-inside: avoid;
  line-height: 1.25;
}
.skill-item strong {
  display: block;
  margin-bottom: 1pt;
}

/* ══════════════════════════════════════
   LANGUAGES ROW  — up to 4 columns
   Format in markdown:
     English | German | Portuguese
   ══════════════════════════════════════ */

.lang-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  column-gap: 10pt;
  row-gap: 1.5pt;
  margin-top: 2pt;
  margin-bottom: 7pt;
}
.lang-item {
  font-size: 8.5pt;
  color: #1a1a1a;
}
.lang-item::before {
  content: "• ";
  color: #555555;
}
`;

// ─── HTML builder — transforms parsed markdown into CV layout ─────────────────

function buildHtml(bodyHtml) {
  // 1. Entry header rows  →  flex row with left label + right date
  //    Matches:  <p><strong>Company</strong>, Role | Date | Location</p>
  //    Also:     <p><strong><a href="…">Project</a></strong>, Desc | Year</p>
  const processed = bodyHtml.replace(
    /<p>(<strong>(?:<a[^>]*>[^<]*<\/a>|[^<]+)<\/strong>[^|<]*)\|([^<]+)<\/p>/g,
    (_, left, right) =>
      `<div class="entry-header"><span class="entry-left">${left.trim()}</span><span class="entry-date">${right.trim()}</span></div>`
  );

  // 2. SKILLS section  →  4-column grid of .skill-item divs
  //    Lines are separated by <br> (markdown without blank lines between them)
  const withSkillsGrid = processed.replace(
    /(<h2>SKILLS<\/h2>)([\s\S]*?)(?=<h2>|$)/,
    (_, h2, content) => {
      const items = content
        .replace(/<\/?p>/g, "")
        .split(/<br\s*\/?>/)
        .map((s) => s.replace(/\n/g, "").trim())
        .filter(Boolean)
        .map((item) => `<div class="skill-item">${item}</div>`)
        .join("");
      return `${h2}<div class="skills-grid">${items}</div>`;
    }
  );

  // 3. LANGUAGES section  →  bullet grid
  //    Items separated by " | " on a single line
  const withLangRow = withSkillsGrid.replace(
    /(<h2>LANGUAGES<\/h2>)([\s\S]*?)(?=<h2>|$)/,
    (_, h2, content) => {
      const items = content
        .replace(/<\/?p>/g, "")
        .replace(/\n/g, "")
        .trim()
        .split(/\s*\|\s*/)
        .filter(Boolean)
        .map((item) => `<span class="lang-item">${item.trim()}</span>`)
        .join("");
      return `${h2}<div class="lang-row">${items}</div>`;
    }
  );

  // 4. Wrap each entry-header + optional following <ul> in .entry-block
  //    so the title row and its bullet list never split across pages
  const withBreakAvoid = withLangRow.replace(
    /(<div class="entry-header">[\s\S]*?<\/div>)(\s*<ul>[\s\S]*?<\/ul>)?/g,
    (_, header, list) =>
      `<div class="entry-block">${header}${list || ""}</div>`
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>${CSS}</style>
</head>
<body>
${withBreakAvoid}
</body>
</html>`;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  // Verify template exists
  if (!fs.existsSync(TEMPLATE)) {
    console.error("Error: template.md not found. Create it in this directory.");
    process.exit(1);
  }

  // Load deps
  let marked, puppeteer;
  try {
    ({ marked } = require("marked"));
  } catch {
    console.error('\nError: "marked" not installed — run:  npm install\n');
    process.exit(1);
  }
  try {
    puppeteer = require("puppeteer");
  } catch {
    console.error('\nError: "puppeteer" not installed — run:  npm install\n');
    process.exit(1);
  }

  // Ensure output/ directory exists
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Resolve output filename
  const outName = process.argv[2] ?? "cv.pdf";
  const outPath = path.join(OUTPUT_DIR, outName);

  // Parse markdown → HTML → PDF
  const md = fs.readFileSync(TEMPLATE, "utf8");
  const html = buildHtml(marked.parse(md, { breaks: true, gfm: true }));

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "load" });

  await page.pdf({
    path: outPath,
    format: "A4",
    margin: { top: "11mm", bottom: "11mm", left: "14mm", right: "14mm" },
    printBackground: false,
  });

  await browser.close();

  const size = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`\n✓ Generated: output/${outName}  (${size} KB)\n`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
