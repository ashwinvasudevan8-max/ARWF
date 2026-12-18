/**
 * The icon rail on the far left (Figma-style; Figma "Icon rail · design").
 *
 * It picks what the left sidebar shows:
 *   File     – this file's Functions and Layers (the default)
 *   Library  – packs of ready-made functions to add to the file
 *   Agent    – an AI helper (later: shown, but disabled with "Soon")
 *
 * The rail is a set of tabs for the sidebar (WCAG 4.1.2: each says whether it is chosen).
 */
import { COPY } from "../copy";
import { ShapeIcon, type ShapeName } from "../icons";

export type RailPanel = "file" | "library";

const ITEMS: { id: RailPanel | "agent"; label: string; icon: ShapeName }[] = [
  { id: "file", label: "File", icon: "document" },
  { id: "library", label: "Library", icon: "book" },
  { id: "agent", label: "Agent", icon: "sparkle" },
];

export function IconRail({ panel, onPanel }: { panel: RailPanel; onPanel: (panel: RailPanel) => void }) {
  return (
    <nav className="icon-rail" aria-label={COPY.railLabel}>
      <div role="tablist" aria-orientation="vertical" aria-label={COPY.railLabel} className="rail-items">
        {ITEMS.map((item) => {
          const later = item.id === "agent";
          const on = item.id === panel;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={on}
              disabled={later}
              title={later ? COPY.agentLater : item.label}
              className={`rail-item ${on ? "active" : ""}`}
              onClick={() => !later && onPanel(item.id as RailPanel)}
            >
              <span className="rail-tile">
                <ShapeIcon name={item.icon} />
              </span>
              <span className="rail-label">{item.label}</span>
              {later && <span className="rail-soon">{COPY.soon}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
