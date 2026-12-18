---
title: "0006 · Accessibility: WCAG 2.2 Level A"
description: The accessibility standard ARWF is designed and built to.
---

**Status:** accepted  
**Date:** 2026-10-17

## Context

ARWF is a visual, node-based tool. Canvases like this are easy to make mouse-only and colour-dependent, which shuts people out: keyboard users, screen-reader users and people with colour-vision deficiency.

## Decision

Every screen and feature meets **WCAG 2.2 Level A**, in Figma designs and in code. Level A has no colour-contrast criterion, but we also aim for AA text contrast (4.5:1) and flag misses.

## Checklist for ARWF

| Criterion | What it means here | Status |
|---|---|---|
| 1.1.1 Non-text content | Icon-only toolbar buttons and ports have accessible names | Ports and fields named in code; new icon toolbar needs labels when built |
| 1.3.1 Info and relationships | Panels use real headings; fields are tied to their labels | Partly: build with headings in the new layout |
| 1.3.3 Sensory characteristics | Instructions never rely on colour, shape or position alone | Fixed: help text no longer says "purple output / green input" |
| 1.4.1 Use of colour | Input vs Computed is never shown by colour alone | Met in design: every value also has an **Input** / **Computed** tag; errors have a message, not just red |
| 2.1.1 Keyboard | Add, select, move, connect, edit and delete nodes by keyboard | **Met for connecting (2026-10-18):** select a node from Layers, then choose, unlink, relink or add connections in Properties with the keyboard (searchable list: type, Up/Down, Enter, Escape). Moving nodes by keyboard is still to check |
| 2.1.2 No keyboard trap | Focus can always leave the canvas | Check when keyboard navigation is built |
| 2.1.4 Character key shortcuts | Single-letter shortcuts can be turned off or remapped | Applies when tool shortcuts are added |
| 2.4.1 Bypass blocks | Skip links between top bar, panels and canvas | To build |
| 2.4.2 Page titled | Title names the open model ("Moving body in ARWF") | Done |
| 2.4.3 Focus order | Top bar → Functions → Layers → canvas → Properties | To build |
| 2.5.1 Pointer gestures | No path-based gesture is required | Met: dragging a wire has a non-drag alternative (Properties connection boxes, built 2026-10-18) |
| 2.5.2 Pointer cancellation | Actions fire on release, not press | React Flow default; keep it |
| 2.5.3 Label in name | Visible labels match accessible names | Keep tooltips and labels identical |
| 3.1.1 Language of page | `lang="en"` | Done |
| 3.2.1 / 3.2.2 On focus / on input | Focus or typing never moves you elsewhere unexpectedly | Real-time edits update values in place; keep it that way |
| 3.3.1 Error identification | Errors are described in text | Done: Issues panel and inline messages |
| 3.3.2 Labels or instructions | Every field has a visible label | Done: Name, Value, Unit, N, D |
| 4.1.2 Name, role, value | Custom controls (ports, f(x), switches) expose role and state | **Gap:** ports need a role and keyboard support (Properties is the keyboard path meanwhile); the Labels switch has `role="switch"` |

## Consequences

Every feature's definition of done includes this checklist. The biggest piece of work it creates is **keyboard connection of nodes**, which also benefits power users.
