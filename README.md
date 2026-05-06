# ATS CV Generator

Generates an ATS-friendly A4 PDF from a single Markdown file using Puppeteer (headless Chrome).

No UI — edit in VS Code, generate from the terminal.

---

## Installation

```bash
npm install
```

Requires Node.js 18+.

---

## Usage

### 1. Edit your CV

Open **`template.md`** and replace the placeholder content with your own.

### 2. Generate the PDF

```bash
node generate.js
```

Output: `output/cv.pdf`

To generate with a custom filename:

```bash
node generate.js senior-backend.pdf
# → output/senior-backend.pdf
```

---

## Markdown format

### Header (first 3 lines)

```md
# Full Name

## Job Title

email | phone | linkedin | github | City, Country
```

### Experience / Education / Projects entries

One line per entry — `**Company**, Role | Date Range | Location`:

```md
**Acme Corp**, Senior Engineer | 01/2023 – Present | Berlin, Germany
- Bullet point one
- Bullet point two

**University of X**, B.Sc. Computer Science | 2016 – 2020 | Munich, Germany
```

### Skills

Bold category title on its own line, content on the next line. **No blank lines** between items:

```md
## SKILLS

**Languages & Frameworks**
TypeScript, JavaScript, Python
**Frontend**
React, Next.js, Tailwind CSS
**Backend**
Node.js, FastAPI, PostgreSQL
```

### Languages

All on one line, separated by ` | `:

```md
## LANGUAGES

English | German | Portuguese
```

### Projects with links

```md
**[Project Name](https://project-url.com)**, Short description | 2024
```

---

## Output

PDFs are saved to `output/` which is gitignored. Commit only `template.md`.
