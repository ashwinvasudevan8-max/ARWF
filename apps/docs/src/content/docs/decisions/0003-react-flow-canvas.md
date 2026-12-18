---
title: "0003 · React Flow for the canvas"
description: Start with React Flow; keep a path to a custom renderer.
---

**Status:** accepted  
**Date:** 2026-10-16

## Context

The canvas should feel like Figma or a design canvas: freeform, zoomable, with frames that group content. It must also wire node ports together.

## Decision

Use [React Flow](https://reactflow.dev) (MIT licence). Frames are built with its group/sub-flow nodes; Displays sit on the canvas as nodes.

## Alternatives considered

- **tldraw:** excellent freeform feel, but needs a paid licence for production and port-based wiring must be built.
- **LiteGraph.js / Rete.js:** node editors; LiteGraph draws on a canvas element and scales well (used by ComfyUI) but is harder to style.
- **GoJS / yFiles / JointJS+:** commercial diagram libraries, very scalable, licence costs.
- **Custom WebGL renderer (PixiJS):** Figma-level performance, months of work.

## Consequences

Good for hundreds to a few thousand nodes. If models outgrow that, replace the rendering layer (see 0002). The engine and file format stay the same.
