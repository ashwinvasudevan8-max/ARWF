/**
 * Icons used across the ARWF interface.
 *
 * Two families, matching the Figma file:
 * - Mono icons: for routine actions (search, close, add, menus…). Taken from the open-source
 *   Mono Icons set (MIT licence, © 2020 Mono Company BV, https://icons.mono.company).
 *   They are drawn in `currentColor`, so they take the colour of the text around them.
 * - Toolkit icons: ARWF's own symbols for the things you build (Element, Constant, Modifier,
 *   Function, Display, Section, Shapes). They use theme colours from styles.css, so they
 *   switch automatically with light and dark mode.
 *
 * Every icon is decorative by default (hidden from screen readers). The button or label that
 * contains it must carry the accessible name (WCAG 1.1.1).
 */
import type { CSSProperties, ReactElement } from "react";

// ---------- Mono icons (path data copied from mono-icons 1.3.1) ----------

const MONO = {
  search:
    "M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-8 6a8 8 0 1 1 14.32 4.906l5.387 5.387a1 1 0 0 1-1.414 1.414l-5.387-5.387A8 8 0 0 1 2 10z",
  close:
    "M5.293 5.293a1 1 0 0 1 1.414 0L12 10.586l5.293-5.293a1 1 0 1 1 1.414 1.414L13.414 12l5.293 5.293a1 1 0 0 1-1.414 1.414L12 13.414l-5.293 5.293a1 1 0 0 1-1.414-1.414L10.586 12 5.293 6.707a1 1 0 0 1 0-1.414z",
  "chevron-down":
    "M5.293 9.293a1 1 0 0 1 1.414 0L12 14.586l5.293-5.293a1 1 0 1 1 1.414 1.414l-6 6a1 1 0 0 1-1.414 0l-6-6a1 1 0 0 1 0-1.414z",
  "caret-down": "M17 10l-5 6-5-6h10z",
  remove: "M4 12a1 1 0 0 1 1-1h14a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1z",
  add: "M12 4a1 1 0 0 1 1 1v6h6a1 1 0 1 1 0 2h-6v6a1 1 0 1 1-2 0v-6H5a1 1 0 1 1 0-2h6V5a1 1 0 0 1 1-1z",
  check:
    "M20.664 5.253a1 1 0 0 1 .083 1.411l-10.666 12a1 1 0 0 1-1.495 0l-5.333-6a1 1 0 0 1 1.494-1.328l4.586 5.159 9.92-11.16a1 1 0 0 1 1.411-.082z",
  message:
    "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-4.586l-2.707 2.707a1 1 0 0 1-1.414 0L8.586 19H4a2 2 0 0 1-2-2V6zm18 0H4v11h5a1 1 0 0 1 .707.293L12 19.586l2.293-2.293A1 1 0 0 1 15 17h5V6zM6 9.5a1 1 0 0 1 1-1h10a1 1 0 1 1 0 2H7a1 1 0 0 1-1-1zm0 4a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H7a1 1 0 0 1-1-1z",
  link: "M8 8c-2.248 0-4 1.752-4 4s1.752 4 4 4h2a1 1 0 1 1 0 2H8c-3.352 0-6-2.648-6-6s2.648-6 6-6h2a1 1 0 1 1 0 2H8zm5-1a1 1 0 0 1 1-1h2c3.352 0 6 2.648 6 6s-2.648 6-6 6h-2a1 1 0 1 1 0-2h2c2.248 0 4-1.752 4-4s-1.752-4-4-4h-2a1 1 0 0 1-1-1zm-6 5a1 1 0 0 1 1-1h8a1 1 0 1 1 0 2H8a1 1 0 0 1-1-1z",
} as const;

export type MonoName = keyof typeof MONO;

export function MonoIcon({ name, size = 16, style }: { name: MonoName; size?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={style}>
      <path d={MONO[name]} fill="currentColor" />
    </svg>
  );
}

// ---------- Rail and library icons (Mono Icons document, book, archive; plus a sparkle) ----------
// These came from the Figma "Icons" frame, drawn in a smaller box inside the 24px grid,
// so each carries its offset.

const SHAPES = {
  document: {
    d: "M 0 2.000000476837158 C 0 0.895431637763977 0.8954298496246338 0 2 0 L 10 0 C 10.265216827392578 0 10.519570350646973 0.10535681247711182 10.707106590270996 0.2928932309150696 L 15.707106590270996 5.292893409729004 C 15.89464282989502 5.480429649353027 16 5.73478364944458 16 6 L 16 18 C 16 19.104570388793945 15.104569435119629 20 14 20 L 2.000000476837158 20 C 0.8954315185546875 20 0 19.104570388793945 0 18 L 0 2.000000476837158 Z M 13.585786819458008 6 L 10 2.414213180541992 L 10 6 L 13.585786819458008 6 Z M 8 2 L 2 2.000000476837158 L 2 18 L 14 18 L 14 8 L 9 8 C 8.447715282440186 8 8 7.5522847175598145 8 7 L 8 2 Z M 4 11 C 4 10.447714805603027 4.4477152824401855 10 5 10 L 11 10 C 11.552285194396973 10 12 10.447714805603027 12 11 C 12 11.552285194396973 11.552285194396973 12 11 12 L 5 12 C 4.4477152824401855 12 4 11.552285194396973 4 11 Z M 4 15 C 4 14.447714805603027 4.4477152824401855 14 5 14 L 11 14 C 11.552285194396973 14 12 14.447714805603027 12 15 C 12 15.552285194396973 11.552285194396973 16 11 16 L 5 16 C 4.4477152824401855 16 4 15.552285194396973 4 15 Z",
    x: 4,
    y: 2,
  },
  book: {
    d: "M 0 2 C 0 1.6 0.2 1.3 0.5 1.1 C 1.6 0.4 3.4 0 5.5 0 C 7.3 0 8.9 0.3 10 0.9 C 11.1 0.3 12.7 0 14.5 0 C 16.6 0 18.4 0.4 19.5 1.1 C 19.8 1.3 20 1.6 20 2 L 20 15 C 20 15.4 19.8 15.7 19.5 15.9 C 19.2 16 18.8 16 18.5 15.9 C 17.6 15.4 16.2 15 14.5 15 C 12.8 15 11.4 15.4 10.5 15.9 C 10.2 16 9.8 16 9.5 15.9 C 8.6 15.4 7.2 15 5.5 15 C 3.8 15 2.4 15.4 1.5 15.9 C 1.2 16 0.8 16 0.5 15.9 C 0.2 15.7 0 15.4 0 15 Z M 9 2.6 C 8.2 2.3 7 2 5.5 2 C 4 2 2.8 2.3 2 2.6 L 2 13.5 C 2.9 13.2 4.1 13 5.5 13 C 6.9 13 8.1 13.2 9 13.5 Z M 18 2.6 C 17.2 2.3 16 2 14.5 2 C 13 2 11.8 2.3 11 2.6 L 11 13.5 C 11.9 13.2 13.1 13 14.5 13 C 15.9 13 17.1 13.2 18 13.5 Z",
    x: 2,
    y: 4,
  },
  archive: {
    d: "M 0 2 C 0 0.8954305648803711 0.8954305648803711 0 2 0 L 18 0 C 19.104568481445312 0 20 0.8954302072525024 20 2 L 20 4 C 20 4.747075319290161 19.59038734436035 5.398476600646973 18.983495712280273 5.741875648498535 C 18.994384765625 5.82637882232666 19 5.912533283233643 19 6 L 19 16 C 19 17.10456943511963 18.104568481445312 18 17 18 L 3 18 C 1.8954308032989502 18 1 17.104570388793945 1 16 L 1 6 C 1 5.912534236907959 1.005614671856165 5.826379776000977 1.0165032148361206 5.741877555847168 C 0.40961283445358276 5.398478031158447 0 4.747074127197266 0 4 L 0 2 Z M 18 4 L 18 2 L 2 2 L 2 4 L 18 4 Z M 3 6 L 3 16 L 17 16 L 17 6 L 3 6 Z M 6 9 C 6 8.447715282440186 6.4477152824401855 8 7 8 L 13 8 C 13.552285194396973 8 14 8.447715282440186 14 9 C 14 9.552285194396973 13.552285194396973 10 13 10 L 7 10 C 6.4477152824401855 10 6 9.552285194396973 6 9 Z",
    x: 2,
    y: 3,
  },
  /** The Agent sparkle (four-pointed star), like Figma's AI icon. */
  sparkle: { d: "M 10 0 L 12.2 7.8 L 20 10 L 12.2 12.2 L 10 20 L 7.8 12.2 L 0 10 L 7.8 7.8 Z", x: 2, y: 2 },
} as const;

export type ShapeName = keyof typeof SHAPES;

export function ShapeIcon({ name, size = 22 }: { name: ShapeName; size?: number }) {
  const shape = SHAPES[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={shape.d} transform={`translate(${shape.x} ${shape.y})`} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

// ---------- Toolkit icons (ARWF's own, drawn on a 24px grid, 18px tall) ----------
// Colours come from CSS variables so dark mode only needs a token swap.
const ink = "var(--icon-ink)";
const paper = "var(--icon-paper)";
const SW = 1.7;

const TOOLKIT: Record<string, ReactElement> = {
  section: (
    <>
      <rect x="2.6" y="6.6" width="18.8" height="13.55" rx="3" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="1.75" y="3" width="9.5" height="4.6" rx="1.4" fill={ink} />
    </>
  ),
  shapes: (
    <>
      <path d="M7 3.85 12.2 11.6H1.8Z" fill={paper} stroke={ink} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx="16.8" cy="8.45" r="3.75" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="6.4" y="11.2" width="11.4" height="8.95" rx="2.4" fill={paper} stroke={ink} strokeWidth={SW} />
    </>
  ),
  // An Element (variable): one value inside a card, ports on both sides.
  attributes: (
    <>
      <rect x="2.6" y="3.85" width="18.8" height="16.3" rx="4" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="7" y="9" width="10" height="6" rx="2" fill="var(--icon-input)" />
      <circle cx="2.6" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
      <circle cx="21.4" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
    </>
  ),
  attributesComputed: (
    <>
      <rect x="2.6" y="3.85" width="18.8" height="16.3" rx="4" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="7" y="9" width="10" height="6" rx="2" fill="var(--icon-computed)" />
      <circle cx="2.6" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
      <circle cx="21.4" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
    </>
  ),
  // A Constant: a fixed value with an output only.
  constant: (
    <>
      <rect x="3" y="3.85" width="17.6" height="16.3" rx="4" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="6.8" y="9" width="10" height="6" rx="2" fill="var(--icon-constant)" />
      <circle cx="20.6" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
    </>
  ),
  functions: (
    <>
      <rect
        x="2"
        y="3.85"
        width="20"
        height="16.3"
        rx="4"
        fill="none"
        stroke={ink}
        strokeWidth={SW}
        strokeDasharray="2.6 2"
      />
      <text
        x="12"
        y="15.6"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill={ink}
        fontFamily="Inter, system-ui, sans-serif"
      >
        fx
      </text>
    </>
  ),
  displays: (
    <>
      <rect x="3.4" y="3.85" width="17.6" height="16.3" rx="4" fill={paper} stroke={ink} strokeWidth={SW} />
      <rect x="7.8" y="12" width="2.6" height="5.2" rx="0.8" fill="var(--computed)" />
      <rect x="11.5" y="8" width="2.6" height="9.2" rx="0.8" fill="var(--computed)" />
      <rect x="15.2" y="10.6" width="2.6" height="6.6" rx="0.8" fill="var(--icon-computed)" />
      <circle cx="3.4" cy="12" r="2.6" fill={paper} stroke={ink} strokeWidth={SW} />
    </>
  ),
};

/** The Modifier icon: a capsule with the operator inside, two inputs left, one output right. */
function modifierIcon(kind: "divide" | "multiply" | "add" | "subtract") {
  const tint = `var(--op-${kind}-tint)`;
  const color = `var(--op-${kind})`;
  const glyph = {
    divide: (
      <>
        <path d="M9.4 12h5.2" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="9.3" r="0.9" fill={color} />
        <circle cx="12" cy="14.7" r="0.9" fill={color} />
      </>
    ),
    multiply: <path d="M10.6 10.6l2.8 2.8M13.4 10.6l-2.8 2.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />,
    add: <path d="M12 9.6v4.8M9.6 12h4.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />,
    subtract: <path d="M9.6 12h4.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />,
  }[kind];
  return (
    <>
      <rect x="2.6" y="3.85" width="18.8" height="16.3" rx="8.15" fill={paper} stroke={ink} strokeWidth={SW} />
      <circle cx="12" cy="12" r="5.2" fill={tint} />
      {glyph}
      <circle cx="2.6" cy="9.2" r="2.1" fill={paper} stroke={ink} strokeWidth={SW} />
      <circle cx="2.6" cy="14.8" r="2.1" fill={paper} stroke={ink} strokeWidth={SW} />
      <circle cx="21.4" cy="12" r="2.3" fill={paper} stroke="var(--computed)" strokeWidth={SW} />
    </>
  );
}

export type ToolkitName =
  | "section"
  | "shapes"
  | "attributes"
  | "attributesComputed"
  | "constant"
  | "functions"
  | "displays"
  | "divide"
  | "multiply"
  | "add"
  | "subtract";

export function ToolkitIcon({ name, size = 24 }: { name: ToolkitName; size?: number }) {
  const body =
    name === "divide" || name === "multiply" || name === "add" || name === "subtract"
      ? modifierIcon(name)
      : TOOLKIT[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      {body}
    </svg>
  );
}

// ---------- Canvas tools (Select and Hand), drawn to match the Figma toolbar ----------

export function CursorIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 3.5v15l4-4 3 6 2.5-1-3-6H19Z" fill="currentColor" />
    </svg>
  );
}

export function HandIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M9 12V7a1 1 0 0 1 2 0v4V5a1 1 0 0 1 2 0v6V4.5a1 1 0 0 1 2 0V11V6a1 1 0 0 1 2 0v8c0 4-2 6-5 6-2.5 0-4-1.5-5-4l-1-3c-.5-1.5 1.5-2.5 2.5-1z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
