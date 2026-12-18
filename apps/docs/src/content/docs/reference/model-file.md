---
title: Model file format (v0.4)
description: The structure of a .arwf.json file.
---

A model is saved as JSON. The canvas, the API and the MCP server all read and write this same format. The source of truth is `packages/engine/src/schema.ts` and `ports.ts`.

```json
{
  "arwf": "0.4",
  "id": "moving-body",
  "name": "Moving body",
  "nodes": [ … ],
  "links": [ … ]
}
```

## Nodes

Every node has an `id`, a `type` and a `position` on the canvas. Any node can also have a `parent`: the id of the Section (or Function) it sits in.

| `type` | Extra fields | Ports |
|---|---|---|
| `element` | `name`, `attributes` | one input and one output per Attribute, both using the Attribute's `id` |
| `modifier` | `kind` (see below), optional `name` (new Modifiers start as "Multiplier 1", "Divider 2"…; rename to e.g. "Average speed"), optional `locked` (wires to and from it can't change) | inputs per kind; output `result` |
| `display` | `name`, `kind`: `value` or `table` | input `value` |
| `constant` | `name`, `value` (a number), optional `unit` | output `value` only; nothing can wire into it |
| `section` | `name`, `size` (`width`, `height`), optional `function`, optional `collapsed` (Functions only) | none |
| `instance` | `of` (a Function's id), optional `name`, optional `values`, optional `modes`, optional `collapsed` | one input and one output per Element Attribute inside the Function, written `element/attribute` |

An Attribute has `id`, `name`, `value`, an optional `unit` and an optional `hint`. A `value` of `null` means *work this out from my wire*. Inside a Function, numbers are stored as `hint`s: they preview the Function while it is drawn and are never used by its Instances ([decision 0009](/decisions/0009-functions-are-formulas/)). Each Attribute takes **at most one** incoming link; more is reported as an error.

## Sections, Functions and Instances

These work like Figma's sections and components.

- A **Section** is a box with a fixed `size`. Nodes belong to it by naming it as their `parent`; on the canvas you add or remove them by dragging them in or out. Sections don't nest.
- A Section with `function: true` is a **Function**: the one definition of a reusable formula. `collapsed: true` shows it as a single card with one row per Element Attribute inside; wires to those Elements attach to the rows.
- An **Instance** (`type: "instance"`, `of: "<function id>"`) is a copy of a Function. It shares the Function's logic; `values` holds the values typed on it (its Inputs), keyed `"element.attribute"` (e.g. `{ "time.value": 3 }`). Every other value is Computed once the typed ones are enough to work it out. `modes` pins a value to `"input"` or `"computed"` (set in Properties); a value pinned to Computed that no step in the Function works out gives the error "Can't compute. No formula available." (E15). Links to an Instance use its ports `"element/attribute"`, e.g. `{ "node": "drop-3s", "port": "fall/value" }`.

To solve an Instance, the engine copies the Function's nodes with ids `"instance~node"` and solves them like any others, so results come back as e.g. `values["drop-3s~fall.value"]`.

### Upgrading from 0.3

Opening a 0.3 file turns the numbers inside each Function into hints. So results don't change, each Instance gets the Function's old numbers as its own typed values wherever it hadn't typed one.

### Upgrading from 0.2

In 0.2 a group such as *Moving Body* was an Element that other nodes named as their `parent`. Opening a 0.2 file turns each of these into a Section (not a Function) sized around what is inside it.

## Modifier ports

| `kind` | Input ports | Wires per port | Result |
|---|---|---|---|
| `divide` | `n` (numerator), `d` (denominator) | one each | n ÷ d |
| `multiply` | `a`, `b` | one each | a × b |
| `add` | `in` | many | sum of all |
| `subtract` | `p` (added), `n` (subtracted) | many each | sum of P − sum of N |

## Links

```json
{ "id": "v-n", "from": { "node": "body", "port": "distance" }, "to": { "node": "velocity-rule", "port": "n" } }
```

## Rules

- Typed values win. See [How solving works](/explanation/how-solving-works/).
- An Attribute can have several incoming links; the first one that can be worked out is used.
- The `arwf` field is the format version. Files from older versions (0.1, 0.2, 0.3) are upgraded automatically when opened.
