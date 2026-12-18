---
title: "0009 · Functions are formulas; each Instance chooses its Inputs"
description: Values inside a Function are only hints, every Instance decides which of its values are Input and which are Computed, and ARWF never knows what the numbers mean.
---

**Status:** accepted (design; not built yet)  
**Date:** 2026-10-18

## Context

A Function is drawn once and placed many times as Instances (decision 0007). Until now the numbers typed inside a Function acted as defaults: an Instance used them unless it had an "own value". Ashwin's point: a Function is maths. Whatever numbers were typed while drawing it don't matter, and which values are given and which are worked out should be decided where the Function is used.

## Decision

1. **A Function holds only the formula.** Numbers typed in a Function are **hints**: grey placeholder text that shows what kind of value belongs there. Hints never feed an Instance's result. The Function itself shows a **grey preview** worked out from its hints, so you can check the formula while drawing it; the preview is never used anywhere else (Ashwin, 2026-10-18).
2. **Each Instance chooses, for each of its values, Input or Computed.** Input means you type it in. Computed means the model works it out. A new Instance starts the way the Function was drawn: values fed by a Modifier start as Computed, the rest as empty Inputs showing the hint. Because every value on an Instance is the Instance's own, the "Own value" tag is dropped.
3. **Only what the Function contains can be computed.** The engine solves an Instance with the steps drawn in its Function, using the existing "typed values win" rule (decision 0005). It does not rearrange formulas. A Function that draws all the relations, as Moving Body does, can compute any one value from the others. Where no drawn step works a value out, the value shows the message **"Can't compute. No formula available."**
4. **Input or Computed is set in Properties, and switches by itself.** The Instance's Properties panel has an Input / Computed switch for each value; the card itself has no switch. On top of that the choice follows what you type: as soon as the values you have typed are enough for the drawn steps to work out the rest, the remaining boxes switch to Computed by themselves. They turn violet like every other Computed value, lock so they can no longer be typed in, show the computed value, and carry the note **"All inputs given"** (wording to be confirmed in the copy review). If you clear one of your typed values so the rest can no longer be worked out, they turn back into empty Inputs. Because a box locks the moment it can be computed, every value can never end up typed at once, so there is no "too many Inputs" case. To type into a locked box, switch it to Input in Properties. Every automatic switch is one step for Undo.
5. **Name pill and colour (Ashwin's design, Figma "Instance card · variations").** A Function's pill has a solid blue f(x) block at its left end, then the name, then a + / − button to expand or collapse. The f(x) block is not a button. The colours stay the same whether the Function is expanded or collapsed.
6. **ARWF does not know what anything means.** The app and the engine see only nodes, the wires between them, numbers, units, and the names you type. "Time", "Velocity" or "Profit" are labels for people; nothing in ARWF reads them to decide what to compute, and no rule depends on them. Messages therefore never guess at meaning: they say what the model can or cannot do, and the place in the model is shown by pointing at the node.

## Alternatives considered

- **Reverse the steps automatically** (for example, turn Velocity = Distance ÷ Time round to Time = Distance ÷ Velocity when Time is set to Computed). This is possible when each step has one unknown, but it changes the engine and could surprise people with formulas they never drew. Not now; can be revisited.
- **Keep Function values as defaults** with "own values" on Instances. Rejected: it mixes a formula with one particular set of numbers.

## Consequences

- The model file changes: a Function's Attributes keep a `hint` instead of a `value`, and an Instance's `values` record every value it treats as an Input (Computed values are left out). The format version goes up, and older files are upgraded by turning a Function's values into hints.
- Instance cards and Properties get an Input / Computed switch on each row; the Functions panel and the Function's own card show hints.
- New engine message (E15): "Can't compute. No formula available."
- The "Own value" tag (H52) and the "Reset own values" menu item go; the menu item becomes "Clear values".
