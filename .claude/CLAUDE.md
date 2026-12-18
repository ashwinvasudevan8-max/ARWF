# ARWF: instructions for Claude

Read this first, every session. These rules are for anyone working on ARWF with Claude Code.

**Maintainer:** if a `private/` folder exists, also read `private/CLAUDE.local.md` and `private/memory/MEMORY.md` first. That folder is private and never part of this repository.

## Who does what

- **The product owner** decides vision, priorities, design and approvals. Explain choices in plain language, with no jargon unless it's explained.
- **Claude** writes code, tests, docs drafts and decision records. Never commit, push or publish without the product owner's OK.

## Vocabulary (use these words everywhere)

| Term | Meaning |
|---|---|
| Element | A thing in the model: a set of Attributes. A *compound* Element contains other nodes (its logic). |
| Attribute | A property of an Element, typed in or worked out. |
| Modifier | Acts on Attributes: Divide (N, D), Multiply (2 inputs), Add (many), Subtract (P, N many). |
| Display | Shows results; never changes the model. |
| Section | A box drawn around nodes to organise them (Figma: Section/Frame). Fixed size, resized by its edges; nodes join or leave by being dragged in or out. Not reusable and has no f(x) collapse. |
| Function | A Section after **Convert to function** (Figma: main component). The single definition of a formula, listed in the Functions panel, with the f(x) collapse/expand. |
| Instance | A copy of a Function placed from the Functions panel or by Duplicate (Figma: instance). Keeps its own typed values; its logic is locked and follows the Function. **Detach instance** makes it ordinary editable nodes; **Go to function** jumps to the definition. Expanded, it shows its insides read-only. |
| Input / Computed | An Attribute value is either **Input** (typed by the user, green) or **Computed** (solved by the model, violet). Say "Computed", never "worked out" (2026-10-17). |

## Design rules

- **ARWF knows nothing about meaning** (2026-10-18): the app and engine see only nodes, wires, numbers, units and the names people type. Names are labels; no rule, solver behaviour or message may depend on what a name means. Messages say what the model can or can't do ("Can't compute. No formula available."), never guess at the subject.

- **Accessibility: meet WCAG 2.2 Level A** for every screen and feature, in the designs and in code (2026-10-17). Checklist and reasoning: decision record `apps/docs/src/content/docs/decisions/0006-accessibility-wcag-a.md`. The ones that matter most for a node canvas: never use colour as the only signal (1.4.1); everything works by keyboard, including adding, connecting and deleting nodes (2.1.1); dragging is never the only way to connect (2.5.1); every control, port and icon button has an accessible name (1.1.1, 4.1.2). Level A has no contrast rule, but aim for AA contrast (4.5:1 text) anyway and flag misses.

- **Icons:** routine/system actions (search, close, chevrons, carets, add, check, comment = `message`, undo, settings…) use the **Mono Icons** set (MIT licence). ARWF node types (Element/Attributes, Constant, Modifier, Functions, Displays, Section, Shapes) use the ARWF toolkit icons. Link/unlink uses Mono `link` as a toggle outside the box: one colour for every toggle: blue = linked, grey = unlinked (not green/violet).
- **Panel spacing system:** 16px panel padding; 20px between sections; 8px from a section title to its content and between items; every box has 12px side / 10px vertical padding and an 8px radius. Boxes share one column; a 28px slot on the right holds toggles (left empty where there is none) so right edges always line up. No dividers between sections; spacing does the separating.
- **Never use " · " (or similar separators) to add detail inside one line of UI text.** Use layout: separate text elements, alignment, or a tag ("sticker") in the same style as the canvas tags (tinted fill, coloured semibold text, rounded). Example: not "Element · Computed" but the text "Element" with a "Computed" tag beside it. (2026-10-17.)

## Working rules

- Run `npm run check` (lint, type-check, tests) before every commit. CI failed once because this was skipped.
- **Code carries clear notes** (2026-10-17): every file starts with a short comment saying what it is for, and non-obvious blocks get a plain-language comment explaining what they do and why. Write for a product owner reading along, not only for developers.
- The engine (`packages/engine`) never imports UI code. Every canvas action must be a change to the model file.
- Docs follow Diátaxis in `apps/docs/src/content/docs/`; record significant choices as numbered decision records in `decisions/`.
- Verify UI changes in the browser pane (`.claude/launch.json` → `web`, `docs`) before reporting done.
- Every error/warning (E01…, W01 in `packages/engine/src/messages.ts`) and help text (H01… in `apps/web/src/copy.ts`) has an ID. Keep IDs stable and give new UI text a new ID.
- The code is licensed AGPL-3.0-only (decision record 0010). Third-party code and assets keep their own licences and notices.
