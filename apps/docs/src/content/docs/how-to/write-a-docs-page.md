---
title: How to write a docs page
description: Add or edit a page on this documentation site.
---

Every page on this site is a plain text file in `apps/docs/src/content/docs/`. The folder a file sits in decides where it shows up in the sidebar.

## 1. Pick the right folder

Ask: *what does the reader want right now?*

| The reader wants to… | Folder | Example title |
|---|---|---|
| **learn**, guided step by step | `tutorials/` | "Build your first model" |
| **do** one specific task | `how-to/` | "How to import a CSV as Attributes" |
| **look up** a fact | `reference/` | "Divide Modifier" |
| **understand** why | `explanation/` | "Why Elements, Attributes and Modifiers" |
| know **why we chose** a tool or approach | `decisions/` | "0002 · React Flow for the canvas" |

If a page starts doing two of these jobs, split it into two pages and link them.

## 2. Create the file

Make a new file ending in `.md`, named with lowercase words joined by dashes, for example `how-to/import-a-csv.md`. Start it with this header (called *frontmatter*):

```md
---
title: How to import a CSV as Attributes
description: One sentence on what this page helps with.
---
```

## 3. Write in Markdown

| You type | You get |
|---|---|
| `## Heading` | A section heading |
| `**bold**` | **bold** |
| `- item` | A bullet list |
| `1. step` | A numbered list |
| `[text](/reference/glossary/)` | A link |
| Three backticks before and after | A code block |

## 4. Preview it

From the `ARWF` folder, run:

```bash
npm run docs
```

Open http://localhost:4321. The page appears in the sidebar and updates as you save.

## Writing a decision record

When a significant choice is made, copy `decisions/0000-template.md`, give it the next number and fill in the four headings. Half a page is enough. You don't edit old decisions: if one changes, write a new record that *supersedes* it.
