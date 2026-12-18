/**
 * The name pill on the top edge of a Function or an Instance, open or collapsed
 * (Ashwin's design, 2026-10-18, Figma "Instance card · variations"):
 *
 *   ┌──────┬──────────────────┬───┐
 *   │ f(x) │ Moving Body       │ + │     f(x) block, name, then + (expand) or − (collapse)
 *   └──────┴──────────────────┴───┘
 *
 * - A Function is blue with a solid f(x) block; an Instance is magenta with an outlined one.
 *   The shape differs as well as the colour (WCAG 1.4.1), and screen readers hear
 *   "Function" or "Instance" in the button's name.
 * - The colours stay the same whether it is expanded or collapsed.
 * - The f(x) block is only a mark; expanding and collapsing is the + / − button.
 * - Dragging the pill moves the frame it sits on.
 */
import { COPY } from "../copy";
import { MonoIcon } from "../icons";

interface Props {
  kind: "function" | "instance";
  name: string;
  /** True when the Function or Instance is open (the button then collapses it). */
  open: boolean;
  onToggle: () => void;
}

export function FramePill({ kind, name, open, onToggle }: Props) {
  const label = `${COPY.pillKinds[kind]} ${name}`;
  return (
    <div className={`frame-pill fn-pill ${kind} section-handle`}>
      <span className="fx-block" aria-hidden="true">
        f(x)
      </span>
      <span className="frame-label">{name}</span>
      <button
        type="button"
        className="nodrag pill-toggle"
        onClick={onToggle}
        title={open ? COPY.collapseGroup : COPY.expandGroup}
        aria-label={open ? COPY.collapseNamed(label) : COPY.expandNamed(label)}
        aria-expanded={open}
      >
        <MonoIcon name={open ? "remove" : "add"} size={14} />
      </button>
    </div>
  );
}
