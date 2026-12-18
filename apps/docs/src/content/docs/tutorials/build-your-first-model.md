---
title: Build your first model
description: Wire a speed, time and distance model on the canvas.
---

:::note
This tutorial is a draft. The canvas can now add, connect and edit nodes; the full step-by-step guide comes at the end of Sprint 1.
:::

What you'll build: a **Trip** Element with Distance and Time, a **Divide** Modifier, a **Car** Element whose Speed is worked out, and a **Display** that shows the result.

1. Start the app with `npm run dev` and open http://localhost:5173.
2. Click **New** in the toolbar.
3. Click **Element**, rename it *Trip*, and give it two Attributes: Distance = 120 and Time = 1.5.
4. Click **Divide**. Drag from Distance's purple output to the **N** port, and from Time to the **D** port.
5. Click **Element** again, rename it *Car*, and name its Attribute *Speed*. Leave the value empty.
6. Drag from Divide's output to Speed's green input. Speed shows **= 80**.
7. Click **Display** and connect Speed to it.
8. Click **Save** to download your model as a `.arwf.json` file.
