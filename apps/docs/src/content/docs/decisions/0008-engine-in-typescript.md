---
title: "0008 · The engine stays in TypeScript"
description: Why the solver is not written in C++ (yet), and what would make us revisit that.
---

**Status:** accepted  
**Date:** 2026-10-18

## Context

Ashwin asked whether the engine (`packages/engine`) should be written in C++ for speed. The engine checks model files, solves them ("typed values win"), expands Functions into Instances and owns every error message. It runs in the browser today, and later also in an API server and an MCP server.

## Decision

Keep the engine in TypeScript. Measure instead of guessing: a speed test (`packages/engine/test/speed.test.ts`) builds a large model and fails if solving it gets slow. The budget is **one screen refresh (16 ms)** for the size of model people actually build; the test checks a model of a few thousand nodes against a generous limit so it doesn't fail on a slow computer.

## Alternatives considered

- **C++ compiled to WebAssembly** (a format browsers run fast): adds a second language and toolchain, a slower and more fragile build, harder debugging, and the model file format would have to be kept in sync in two languages. It would not speed up the slow part of the app today, which is drawing the canvas, not the maths.
- **Rust compiled to WebAssembly:** the better choice if we ever need a compiled engine (safer than C++, better browser tooling), but the same costs apply.

## Consequences

- One language across the engine and the app; the engine shares its types and tests with everything else.
- Models today have tens of nodes and solve in well under a millisecond, so there is plenty of room.
- **Revisit when** the speed test fails, or at Phase 2 (Time simulation), when a model is solved thousands of times per run. Then, in order: speed up the TypeScript; run the engine in a background thread (a Web Worker) so the canvas never stutters; only if that is not enough, rewrite the solver's core in Rust or C++ as WebAssembly. Any new engine must pass the same tests, which describe exactly what the solver must do.
