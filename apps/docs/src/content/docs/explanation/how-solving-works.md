---
title: How solving works
description: Why you can fill in any two of distance, time and velocity.
---

ARWF follows one rule: **a value you type always wins; wires only fill in the empty ones.**

## An example

The Moving Body Element has Distance, Time and Velocity. Inside it, three Modifiers express the same relationship three ways:

- Velocity = Distance ÷ Time
- Time = Distance ÷ Velocity
- Distance = Velocity × Time

The wires form a loop. If every value followed its wires, the loop would go round forever. But the typed values break the loop:

| You type | Left empty | ARWF works out |
|---|---|---|
| Distance 120, Time 1.5 | Velocity | 120 ÷ 1.5 = **80** |
| Distance 120, Velocity 80 | Time | 120 ÷ 80 = **1.5** |
| Velocity 80, Time 1.5 | Distance | 80 × 1.5 = **120** |

On the canvas, a worked-out value appears in purple, for example **= 80**.

## When it can't solve

- **Too few values.** With only Distance typed, ARWF says *"Not enough values to work out Time. Enter one more value."*
- **Values that disagree.** Type all three as 120, 1.5 and 90, and ARWF keeps your 90 but warns: *"You typed 90, but the connected logic gives 80."*
- **A loop with nothing typed in it**, such as a Modifier wired back into itself, is reported as *"This value depends on itself."*

## Why this rule

It matches how people solve problems on paper: you write down what you know, and work out what you don't. It needs no special equation solver, and it works for any model built from Modifiers. See [decision 0005](/decisions/0005-typed-values-win/).
