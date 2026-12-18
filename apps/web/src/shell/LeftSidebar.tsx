/**
 * The left sidebar: one search field on top, then two collapsible sections.
 *
 * The icon rail chooses what is shown under the search:
 * - File: Functions (Sections you have converted to functions, f(x); drag one onto the canvas
 *   or press + to place an Instance) and Layers.
 * - Library: packs of ready-made functions (LibraryPanel.tsx).
 * - Layers: everything in the model as a tree. Sections and Functions contain their nodes.
 *
 * The search filters both sections at once. Clicking a Layers row selects that node on the
 * canvas, and selecting on the canvas highlights its row.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { COPY } from "../copy";
import { isComputed, isUnnamed, nodeName, searchText } from "../describe";
import { type FlowNode, isFunction, isSection } from "../flow";
import { MonoIcon, ToolkitIcon, type ToolkitName } from "../icons";
import type { RailPanel } from "./IconRail";
import { NEW_NODE_TYPE } from "./InsertToolbar";
import { LibraryPanel } from "./LibraryPanel";

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

interface LeftSidebarProps {
  nodes: FlowNode[];
  query: string;
  onQuery: (query: string) => void;
  /** Select a node on the canvas from its Layers row (additive = Shift/Cmd held). */
  onSelect: (id: string, additive: boolean) => void;
  /** Place an Instance of a Function. */
  onPlace: (functionId: string) => void;
  /** Which panel the icon rail has chosen. */
  panel: RailPanel;
  /** Add a library function to this file. */
  onAddFromLibrary: (pack: string, fn: string) => void;
  /** A node to highlight in Layers (clicked in the Equations view), without selecting it. */
  revealed?: { id: string };
}

export function LeftSidebar({
  nodes,
  query,
  onQuery,
  onSelect,
  onPlace,
  panel,
  onAddFromLibrary,
  revealed,
}: LeftSidebarProps) {
  const q = query.trim().toLowerCase();
  const matches = (text: string) => !q || text.toLowerCase().includes(q);
  const search = useRef<HTMLInputElement>(null);

  // Cmd+K (Ctrl+K on Windows) jumps to the search from anywhere, like Figma and Framer.
  useEffect(() => {
    const focus = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
        search.current?.select();
      }
    };
    document.addEventListener("keydown", focus);
    return () => document.removeEventListener("keydown", focus);
  }, []);

  return (
    <aside className="sidebar sidebar-left" aria-label="Functions and layers">
      <div className="sidebar-search">
        <label className="search-field">
          <MonoIcon name="search" size={16} />
          <span className="visually-hidden">Search layers and functions</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              // Keys typed here never reach the canvas (Backspace would delete a node); Escape clears.
              e.stopPropagation();
              if (e.key === "Escape") onQuery("");
            }}
            placeholder={COPY.searchPlaceholder}
            aria-keyshortcuts="Meta+K Control+K"
          />
          <span className="shortcut" aria-hidden="true">
            {IS_MAC ? "⌘K" : "Ctrl K"}
          </span>
        </label>
      </div>
      {panel === "library" ? (
        <LibraryPanel matches={matches} searching={q !== ""} onAdd={onAddFromLibrary} />
      ) : (
        <>
          <FunctionsSection nodes={nodes} matches={matches} onPlace={onPlace} />
          <div className="section-break" aria-hidden="true" />
          <LayersSection nodes={nodes} matches={matches} searching={q !== ""} onSelect={onSelect} revealed={revealed} />
        </>
      )}
    </aside>
  );
}

/** A section with a caret that collapses its content (like Framer's Pages/Layers). */
function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="panel-section">
      <h2 className="section-heading">
        <button type="button" className="collapse-button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className={`caret ${open ? "" : "closed"}`}>
            <MonoIcon name="caret-down" size={14} />
          </span>
          {title}
        </button>
      </h2>
      {open && children}
    </section>
  );
}

// ---------- Functions ----------

interface FunctionsProps {
  nodes: FlowNode[];
  matches: (t: string) => boolean;
  /** Place an Instance of a Function in the middle of the canvas. */
  onPlace: (functionId: string) => void;
}

/**
 * Functions made in this file (Sections converted to functions). Drag one onto the canvas,
 * or press its + button, to place an Instance of it.
 */
function FunctionsSection({ nodes, matches, onPlace }: FunctionsProps) {
  const functions = nodes.filter(isFunction);

  return (
    <Collapsible title="Functions">
      <div className="stack">
        {functions
          .filter((f) => matches(searchText(f)))
          .map((f) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: dragging is a shortcut; the + button places an instance by keyboard.
            <div
              className="list-box draggable"
              key={f.id}
              draggable
              title={COPY.dragFunction}
              onDragStart={(e) => {
                e.dataTransfer.setData(NEW_NODE_TYPE, JSON.stringify({ type: "instance", of: f.id }));
                e.dataTransfer.effectAllowed = "copy";
              }}
            >
              <ToolkitIcon name="functions" size={20} />
              <div className="list-box-text">
                <span className="list-box-title">{nodeName(f)}</span>
                <span className="tag-row">
                  {nodes
                    .filter((c) => c.data.node.parent === f.id && c.data.node.type === "element")
                    .map((c) => (
                      <ValueTag key={c.id} node={c} label={nodeName(c)} />
                    ))}
                </span>
              </div>
              <button
                type="button"
                className="place-button"
                onClick={() => onPlace(f.id)}
                aria-label={`${COPY.placeInstance}: ${nodeName(f)}`}
                title={COPY.placeInstance}
              >
                <MonoIcon name="add" size={16} />
              </button>
            </div>
          ))}
        <p className="hint-box">{COPY.functionsHint}</p>
      </div>
    </Collapsible>
  );
}

// ---------- Layers ----------

interface LayersProps {
  nodes: FlowNode[];
  matches: (t: string) => boolean;
  /** True while there is text in the search field. */
  searching: boolean;
  onSelect: (id: string, additive: boolean) => void;
  revealed?: { id: string };
}

/**
 * Everything in the model as a tree: Sections and Functions contain their nodes.
 * Clicking a row selects that node on the canvas (Shift or Cmd adds to the selection),
 * and rows of nodes selected on the canvas are highlighted, so both always agree.
 * The caret beside a Section opens or closes it in the tree only; the canvas is unchanged.
 */
function LayersSection({ nodes, matches, searching, onSelect, revealed }: LayersProps) {
  const [closed, setClosed] = useState<Set<string>>(new Set());

  // A node revealed from the Equations view must be visible: open every Section around it.
  useEffect(() => {
    if (!revealed) return;
    const parents = new Map(nodes.map((n) => [n.id, n.data.node.parent]));
    setClosed((current) => {
      const next = new Set(current);
      for (let p = parents.get(revealed.id); p; p = parents.get(p)) next.delete(p);
      return next.size === current.size ? current : next;
    });
  }, [revealed, nodes]);
  const toggle = (id: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // A row stays visible when it, or anything inside it, matches the search.
  const visible = (node: FlowNode): boolean =>
    matches(searchText(node)) || nodes.some((c) => c.data.node.parent === node.id && visible(c));

  const branch = (parent: string | undefined, depth: number) => (
    <ul className="layer-tree" role={depth === 0 ? undefined : "group"}>
      {nodes
        .filter((n) => n.data.node.parent === parent && visible(n))
        .map((n) => {
          const group = isSection(n);
          // While searching, groups are always open so matches inside them show.
          const open = group && (searching || !closed.has(n.id));
          return (
            <li key={n.id}>
              <LayerRow
                node={n}
                depth={depth}
                open={group ? open : undefined}
                onToggle={() => toggle(n.id)}
                onSelect={onSelect}
                revealed={n.id === revealed?.id}
              />
              {open && branch(n.id, depth + 1)}
            </li>
          );
        })}
    </ul>
  );

  // Say so plainly when the search finds nothing, rather than leaving an empty list.
  const nothing = searching && !nodes.some((n) => !n.data.node.parent && visible(n));
  return (
    <Collapsible title="Layers">
      {nothing ? <p className="hint-box">{COPY.noSearchResults}</p> : branch(undefined, 0)}
    </Collapsible>
  );
}

interface LayerRowProps {
  node: FlowNode;
  depth: number;
  /** For groups: whether the group is open in the tree. Undefined for other nodes. */
  open: boolean | undefined;
  onToggle: () => void;
  onSelect: (id: string, additive: boolean) => void;
  /** Highlighted because its name was clicked in the Equations view. */
  revealed: boolean;
}

function LayerRow({ node, depth, open, onToggle, onSelect, revealed }: LayerRowProps) {
  const group = open !== undefined;
  // In the Equations view nothing on the canvas is shown, so a revealed row looks selected.
  const selected = node.selected === true || revealed;
  const row = useRef<HTMLDivElement>(null);

  // Keep a row selected on the canvas (or revealed) visible in the (scrolling) sidebar.
  useEffect(() => {
    if (selected) row.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <div
      ref={row}
      className={`layer-row ${depth === 0 ? "top" : ""} ${selected ? "selected" : ""}`}
      style={{ paddingLeft: 6 + depth * 16 }}
    >
      {group ? (
        <button
          type="button"
          className="layer-caret"
          aria-expanded={open}
          aria-label={`${open ? "Close" : "Open"} ${nodeName(node)} in Layers`}
          onClick={onToggle}
        >
          <span className={`caret ${open ? "" : "closed"}`}>
            <MonoIcon name="caret-down" size={12} />
          </span>
        </button>
      ) : (
        <span className="layer-caret-space" aria-hidden="true" />
      )}
      <button
        type="button"
        className="layer-select"
        aria-pressed={selected}
        onClick={(e) => onSelect(node.id, e.shiftKey || e.metaKey || e.ctrlKey)}
      >
        <ToolkitIcon name={iconFor(node)} size={16} />
        <span className={`layer-name ${isUnnamed(node) ? "unnamed" : ""}`}>{nodeName(node)}</span>
        {node.data.node.type === "element" && !group && <ValueTag node={node} />}
      </button>
    </div>
  );
}

// ---------- shared helpers ----------

/** The Input / Computed tag ("sticker") used everywhere an Element's value kind is shown. */
function ValueTag({ node, label }: { node: FlowNode; label?: string }) {
  const computed = isComputed(node);
  return <span className={`tag ${computed ? "computed" : "input"}`}>{label ?? (computed ? "Computed" : "Input")}</span>;
}

function iconFor(node: FlowNode): ToolkitName {
  const n = node.data.node;
  if (n.type === "section") return n.function ? "functions" : "section";
  if (n.type === "instance") return "functions";
  if (n.type === "modifier") return n.kind;
  if (n.type === "display") return "displays";
  if (n.type === "constant") return "constant";
  return isComputed(node) ? "attributesComputed" : "attributes";
}
