---
title: "0002 · Engine separate from the UI"
description: The simulation engine never depends on the canvas.
---

**Status:** accepted  
**Date:** 2026-10-16

## Context

ARWF should eventually run models from an API, an MCP server, the command line and a server queue, not only from the canvas.

## Decision

`packages/engine` contains the model file format and the evaluator, with no UI code. The canvas only *draws* a model file and sends edits to it.

## Alternatives considered

Keeping logic inside canvas components is faster to start but locks the logic into the browser UI.

## Consequences

Every UI action must be expressible as a change to the model file. That's the same list of commands an AI agent will use over MCP. The canvas library can be swapped without touching saved models.
