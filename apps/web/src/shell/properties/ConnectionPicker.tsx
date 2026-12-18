/**
 * The searchable list that opens under a connection box in Properties
 * (Figma: "Properties · Connection search open").
 *
 *   [ Search connections        ]
 *   ELEMENTS    Time      1.5 h   ✓     ← the current connection is ticked
 *               Distance  120 km
 *   MODIFIERS   …
 *   FUNCTIONS   Moving Body / Time output
 *   Only items that can connect to this input are shown
 *
 * Keyboard (WCAG 2.1.1, the way to connect without dragging, 2.5.1): typing filters,
 * Up/Down move, Enter chooses, Escape closes. A click outside also closes it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { COPY } from "../../copy";
import type { ConnectionOption } from "../../describe";
import { isComputed } from "../../describe";
import { MonoIcon, ToolkitIcon, type ToolkitName } from "../../icons";

interface Props {
  options: ConnectionOption[];
  /** Keys of the options already connected (ticked). */
  current: string[];
  /** The grey note at the bottom. */
  note: string;
  onPick: (option: ConnectionOption) => void;
  onClose: () => void;
}

const GROUP_ORDER = ["Elements", "Constants", "Modifiers", "Functions", "Displays"] as const;

export function ConnectionPicker({ options, current, note, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useRef(`picker-${Math.random().toString(36).slice(2, 8)}`).current;

  const q = query.trim().toLowerCase();
  // Grouped in the design's order; the flat list is what Up/Down walk through.
  const shown = useMemo(() => {
    const matching = options.filter((o) => !q || `${o.name} ${o.detail}`.toLowerCase().includes(q));
    return GROUP_ORDER.flatMap((g) => matching.filter((o) => o.group === g));
  }, [options, q]);

  // Close on a click outside the list.
  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [onClose]);

  const onKey = (e: React.KeyboardEvent) => {
    // Keys typed here must not reach the canvas (Backspace would delete a node).
    e.stopPropagation();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const option = shown[active];
      if (option) onPick(option);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="picker" ref={root}>
      <label className="search-field picker-search">
        <MonoIcon name="search" size={16} />
        <span className="visually-hidden">{COPY.searchConnections}</span>
        <input
          // biome-ignore lint/a11y/noAutofocus: the list opens because the user asked to choose; typing should search at once.
          autoFocus
          value={query}
          placeholder={COPY.searchConnections}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={shown[active] ? `${listId}-${shown[active].key}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
      </label>
      <div className="picker-list" role="listbox" id={listId} aria-label={COPY.searchConnections}>
        {shown.length === 0 && <p className="prop-muted picker-empty">{COPY.noMatches}</p>}
        {GROUP_ORDER.map((group) => {
          const items = shown.filter((o) => o.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              <p className="picker-group" aria-hidden="true">
                {group}
              </p>
              {items.map((o) => {
                const index = shown.indexOf(o);
                const ticked = current.includes(o.key);
                return (
                  <div
                    key={o.key}
                    id={`${listId}-${o.key}`}
                    role="option"
                    aria-selected={ticked}
                    aria-label={[o.name, o.detail, group].filter(Boolean).join(", ")}
                    tabIndex={-1}
                    className={`picker-item ${index === active ? "active" : ""} ${ticked ? "ticked" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onPick(o)}
                    onKeyDown={onKey}
                  >
                    <ToolkitIcon name={iconFor(o)} size={18} />
                    <span className="picker-text">
                      <span className="picker-name">{o.name}</span>
                      {o.detail && <span className="picker-detail">{o.detail}</span>}
                    </span>
                    {ticked && <MonoIcon name="check" size={16} />}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="picker-note">{note}</p>
    </div>
  );
}

function iconFor(option: ConnectionOption): ToolkitName {
  const n = option.node.data.node;
  if (option.group === "Functions") return "functions";
  if (n.type === "modifier") return n.kind;
  if (n.type === "display") return "displays";
  if (n.type === "constant") return "constant";
  return isComputed(option.node) ? "attributesComputed" : "attributes";
}
