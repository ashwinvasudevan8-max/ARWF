---
title: "0010 · License: AGPL-3.0 for the code"
description: Why ARWF's code is licensed under the GNU Affero General Public License, version 3.
---

**Status:** accepted  
**Date:** 2026-12-17

## Context

ARWF is about to become a public repository. If public code has no license, the law treats it as "all rights reserved": people can read it but can't legally use, change or share it, so it isn't open source. ARWF's business model is **open core**, like Mattermost: a free, open-source tool, plus a paid enterprise edition for organisations (admin controls, private models, large simulations on a server). Public-interest funders also look for open-source code.

## Decision

All code in this repository (`apps/web`, `apps/docs`, `packages/engine`) is licensed under the **GNU Affero General Public License, version 3 only** (`AGPL-3.0-only`). The full text is in `LICENSE` at the top of the repository, and each `package.json` has `"license": "AGPL-3.0-only"`.

In plain terms: anyone may use, study, change and share ARWF. If they share a changed version, **or run a changed version as a website or online service**, they must make their changed source code available under the same license.

## Alternatives considered

- **MIT or Apache-2.0** (permissive licenses): fewer conditions and possibly wider adoption, but anyone could take the code into a closed, paid product that competes with the enterprise edition, without giving anything back.
- **GPL-3.0**: like AGPL, but its sharing rule doesn't cover software that's only run as an online service, which is how ARWF will mostly be used.
- **Source-available licenses** (for example BSL): limit commercial use, but they aren't open source by the usual definition, so they don't fit ARWF's aim of being an open, checkable tool.

## Consequences

- A company can't host a closed, changed copy of ARWF. The changes have to be shared.
- The paid enterprise edition needs its own commercial license, kept clearly apart from the AGPL code (Mattermost keeps it in a separate folder).
- **Contributions:** to put other people's contributions into the paid edition, ARWF needs the right to relicense them. Before accepting outside code, choose a Contributor License Agreement (CLA).
- **Still to decide:** whether the model file format gets a permissive license (MIT) so other tools can read and write ARWF files, and whether docs, teaching materials and published maps use CC BY 4.0.
- The license covers the code, not the name. "ARWF" and its logo stay with the project.
- Third-party parts keep their own licenses and notices (for example Mono Icons, MIT).
- Some organisations avoid AGPL software. Revisit this if that blocks important partners. A commercial license from the enterprise edition is the usual answer.

This record explains a product choice. It isn't legal advice: check with an open-source lawyer before launch.
