---
title: "0001 · TypeScript in one repository"
description: One language and one repository for app, engine and docs.
---

**Status:** accepted  
**Date:** 2026-10-16

## Context

ARWF must run in the browser now, and later on servers, behind an API and as an MCP server. It is built by one person with AI help.

## Decision

Use TypeScript everywhere, in one repository with npm workspaces: `apps/web`, `apps/docs`, `packages/engine`.

## Alternatives considered

- **Python engine + JS front end:** strong science libraries, but two languages and a server needed from day one.
- **Separate repositories:** more overhead, harder to keep in step.
- **pnpm or Turborepo:** faster for big teams; npm ships with Node, so there's nothing extra to install. Easy to switch later.

## Consequences

The same engine code runs in the browser, on a server and in the MCP server. Heavy numerical work may later need WebAssembly or WebGPU.
