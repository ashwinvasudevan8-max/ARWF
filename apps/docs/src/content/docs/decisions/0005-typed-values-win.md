---
title: "0005 · Typed values win"
description: How the engine solves models that contain loops.
---

**Status:** accepted  
**Date:** 2026-10-16

## Context

The designs wire distance, time and velocity in a loop so that any one can be worked out from the other two ("reverse solving"). The first engine treated every loop as an error.

## Decision

An Attribute with a typed value uses it. An empty Attribute takes its incoming link (each Attribute has at most one; since 2026-10-18 extra links are an error rather than ignored). A loop is only an error when nothing typed breaks it. Typed values that disagree with their links produce a warning, not an error.

## Alternatives considered

- **Symbolic equation solving** (rearranging formulas automatically): more powerful, much harder, and hides the logic from the user.
- **Numerical solvers** (guess and refine): needed later for equations that can't be rearranged, but overkill now.
- **Forbid loops:** simplest, but rules out the design.

## Consequences

Users express each rearrangement explicitly as Modifiers, which keeps the logic visible. Collapsing them into an Element (f(x)) hides that repetition. When time-based simulation arrives in Phase 2, feedback loops will be handled by the Time modifier, not by this rule.
