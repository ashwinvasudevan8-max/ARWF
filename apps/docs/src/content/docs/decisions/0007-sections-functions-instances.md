---
title: "0007: Sections, Functions and Instances"
description: Reusable formulas work like Figma components.
---

**Status:** accepted, 2026-10-18 (Ashwin)

> **Changed by [0009](/decisions/0009-functions-are-formulas/):** a Function's numbers are now only hints, and each Instance types its own values and chooses which are Input or Computed.

## Context

Models repeat the same logic: a falling body, a moving body, interest on a loan. Until now a "group" was an Element that other nodes pointed to as their parent, and it could be folded into one card. There was no way to reuse it, and its box grew whenever something inside moved.

## Decision

Follow Figma's model, which designers already know:

| ARWF | Figma | What it is |
|---|---|---|
| Section | Section | A box drawn around nodes. Fixed size, resized by its edges; nodes join or leave by being dragged in or out. Not reusable, no f(x). |
| Function | Main component | A Section after **Convert to function**. The one definition of a formula, listed in the Functions panel, with the f(x) collapse. |
| Instance | Instance | A copy placed from the Functions panel. Keeps its own values, shares the logic; inputs and outputs wire like any node; insides are read-only. **Detach instance** makes an editable copy; **Go to function** jumps to the definition. |

The engine solves an Instance by copying the Function's nodes (ids `instance~node`) with the Instance's own values, so the solver itself is unchanged and the API, MCP server and canvas all get the same answers. The model file moves to version 0.3; 0.2 groups open as plain Sections.

## Consequences

- Changing a Function changes every Instance, as in Figma.
- Wires from outside into a Function's own Elements are not copied into Instances; an Instance is wired through its own ports.
- Sections don't nest yet, and a Function can't contain an Instance of itself (reported as an error).
