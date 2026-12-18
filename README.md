# ARWF

A visual simulation tool. You build models on a canvas from four kinds of building blocks:

| Block | What it is |
|---|---|
| **Element** | A thing in the model: a set of Attributes (Spinoza's *substance*). |
| **Attribute** | A property of an Element, typed in or taken from data. |
| **Modifier** | Acts on Attributes to produce new values: arithmetic, math, logic, time. |
| **Display** | Shows results: values, tables, charts, dashboards. |

## Project layout

```
apps/web        the canvas app (React + React Flow)
apps/docs       the documentation website (Starlight)
packages/engine the simulation engine: no UI, runs anywhere
examples/       example model files (.arwf.json)
```

## Everyday commands

Run these from the `ARWF` folder.

| Command | What it does |
|---|---|
| `npm install` | Download dependencies (first time, or after they change) |
| `npm run dev` | Start the app at http://localhost:5173 |
| `npm run docs` | Start the docs website at http://localhost:4321 |
| `npm run check` | Lint, type-check and test everything |
| `npm run format` | Auto-fix formatting |

## License

ARWF's code is free and open source under the [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`). You may use, change and share it. If you share a changed version, or run one as an online service, you must publish your changes under the same license. The name "ARWF" and its logo aren't covered by the license. Why this license was chosen: decision record `0010-license-agpl`.
