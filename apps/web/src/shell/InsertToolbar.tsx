/**
 * The floating toolbar at the bottom of the canvas (Figma: "Toolbar · Insert").
 *
 * Working now:
 *   Select   – click and drag nodes (the default tool).
 *   Hand     – drag to move around the canvas without touching nodes.
 *   Section  – with nodes selected, puts a Section around them; otherwise drag out a box
 *              (a click makes a default-sized one). Escape cancels.
 *   Element  – adds an Element (the "Attributes" icon).
 *   Constant – adds a Constant, a fixed value such as g = 9.81.
 *   Modifier – menu: Divide, Multiply, Add or Subtract.
 *   Display  – menu: Value (Table comes later).
 * Shown but disabled until later steps: Shapes, Comment.
 *
 * Two ways to add a node: click a tool (or a menu item) to drop it in the middle of the
 * canvas, which also works by keyboard; or drag the tool onto the canvas to place it.
 * Every button has a text name for screen readers and a tooltip (WCAG 1.1.1, 2.5.3).
 */
import type { ModifierKind } from "@arwf/engine";
import { type DragEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { COPY } from "../copy";
import { CursorIcon, HandIcon, MonoIcon, ToolkitIcon, type ToolkitName } from "../icons";

export type CanvasMode = "select" | "hand" | "section";

/** What a tool adds. Dragging a tool carries this to the canvas (see App's onDrop). */
export type NewNode =
  | { type: "element" }
  | { type: "constant" }
  | { type: "display" }
  | { type: "modifier"; kind: ModifierKind }
  /** An Instance of a Function (dragged from the Functions panel). */
  | { type: "instance"; of: string }
  /** A function from a library pack (dragged from the Library panel): added as a copy. */
  | { type: "library"; pack: string; fn: string };

/** The drag-and-drop format the canvas listens for. */
export const NEW_NODE_TYPE = "application/x-arwf-node";

interface InsertToolbarProps {
  mode: CanvasMode;
  onMode: (mode: CanvasMode) => void;
  /** Add a node in the middle of the canvas. */
  onAdd: (node: NewNode) => void;
  /** The Section tool: wrap the selection in a Section, or start drawing one. */
  onSection: () => void;
}

const LATER = COPY.comingLater;

/** Lets a tool be dragged onto the canvas. */
const dragProps = (node: NewNode) => ({
  draggable: true,
  onDragStart: (e: DragEvent) => {
    e.dataTransfer.setData(NEW_NODE_TYPE, JSON.stringify(node));
    e.dataTransfer.effectAllowed = "copy";
  },
});

export function InsertToolbar({ mode, onMode, onAdd, onSection }: InsertToolbarProps) {
  return (
    <div className="insert-toolbar" role="toolbar" aria-label="Insert">
      <Tool label="Select" active={mode === "select"} onClick={() => onMode("select")}>
        <CursorIcon />
      </Tool>
      <Tool label="Hand: move around the canvas" active={mode === "hand"} onClick={() => onMode("hand")}>
        <HandIcon />
      </Tool>
      <span className="toolbar-divider" aria-hidden="true" />
      <Tool label="Section: draw a box, or wrap the selected nodes" active={mode === "section"} onClick={onSection}>
        <ToolkitIcon name="section" />
      </Tool>
      <Tool label="Shapes" disabled hint={LATER}>
        <ToolkitIcon name="shapes" />
      </Tool>
      <Tool label="Add an Element" onClick={() => onAdd({ type: "element" })} {...dragProps({ type: "element" })}>
        <ToolkitIcon name="attributes" />
      </Tool>
      <Tool label="Add a Constant" onClick={() => onAdd({ type: "constant" })} {...dragProps({ type: "constant" })}>
        <ToolkitIcon name="constant" />
      </Tool>
      <MenuTool
        label="Add a Modifier"
        icon="divide"
        items={(["divide", "multiply", "add", "subtract"] as const).map((kind) => ({
          key: kind,
          label: kind.charAt(0).toUpperCase() + kind.slice(1),
          hint: COPY.modifierHints[kind],
          icon: kind,
          node: { type: "modifier", kind },
        }))}
        onAdd={onAdd}
      />
      <MenuTool
        label="Add a Display"
        icon="displays"
        items={[
          { key: "value", label: "Value", hint: COPY.displayHints.value, icon: "displays", node: { type: "display" } },
          { key: "table", label: "Table", hint: COPY.displayHints.table, icon: "displays", node: undefined },
        ]}
        onAdd={onAdd}
      />
      <span className="toolbar-divider" aria-hidden="true" />
      <Tool label="Comment" disabled hint={LATER}>
        <MonoIcon name="message" size={22} />
      </Tool>
    </div>
  );
}

interface ToolProps {
  label: string;
  hint?: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  draggable?: boolean;
  onDragStart?: (e: DragEvent) => void;
  children: ReactNode;
}

function Tool({ label, hint, active, disabled, onClick, draggable, onDragStart, children }: ToolProps) {
  return (
    <button
      type="button"
      className={`tool ${active ? "active" : ""}`}
      aria-label={label}
      aria-pressed={active}
      title={hint ? `${label}: ${hint}` : label}
      disabled={disabled}
      onClick={onClick}
      draggable={draggable && !disabled}
      onDragStart={onDragStart}
    >
      {children}
    </button>
  );
}

interface MenuItem {
  key: string;
  label: string;
  hint: string;
  icon: ToolkitName;
  /** Undefined = shown but not available yet. */
  node: NewNode | undefined;
}

/** A tool with a chevron that opens a menu above the toolbar. Items can be clicked or dragged. */
function MenuTool(props: { label: string; icon: ToolkitName; items: MenuItem[]; onAdd: (node: NewNode) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="tool-with-menu" ref={root}>
      <button
        type="button"
        className={`tool ${open ? "active" : ""}`}
        aria-label={props.label}
        aria-haspopup="menu"
        aria-expanded={open}
        title={props.label}
        onClick={() => setOpen((o) => !o)}
      >
        <ToolkitIcon name={props.icon} />
        <MonoIcon name="chevron-down" size={12} />
      </button>
      {open && (
        <div className="menu menu-up" role="menu" aria-label={props.label}>
          {props.items.map((item) => (
            <div key={item.key}>
              <button
                type="button"
                role="menuitem"
                className="menu-item with-icon"
                disabled={!item.node}
                title={item.node ? undefined : COPY.comingLater}
                onClick={() => {
                  if (!item.node) return;
                  props.onAdd(item.node);
                  setOpen(false);
                }}
                {...(item.node ? dragProps(item.node) : {})}
                onDragEnd={() => setOpen(false)}
              >
                <ToolkitIcon name={item.icon} size={20} />
                <span>{item.label}</span>
                <span className="menu-hint">{item.hint}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
