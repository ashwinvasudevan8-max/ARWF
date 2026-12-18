---
title: "0004 · Docs with Starlight and Diátaxis"
description: How documentation is built and organised.
---

**Status:** accepted  
**Date:** 2026-10-16

## Context

ARWF needs docs for users, for community contributors and for future team members, written by someone new to documentation.

## Decision

Build the docs site with [Starlight](https://starlight.astro.build): plain Markdown files in this repository, with search built in. Organise pages with [Diátaxis](https://diataxis.fr): tutorials, how-to guides, reference and explanation. Record big choices here as decision records.

## Alternatives considered

Docusaurus (heavier), Mintlify and GitBook (hosted, paid tiers), a Notion wiki (not versioned with the code).

## Consequences

Docs change in the same commit as the code they describe. Anyone who can edit a text file can contribute.
