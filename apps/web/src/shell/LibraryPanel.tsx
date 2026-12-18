/**
 * The Library panel (icon rail → Library): packs of ready-made functions.
 *
 *   ▾ [box] Kinematics                    Starter
 *           Physics   3 functions
 *       fx  Speed                           +
 *       fx  Falling body                    +
 *   ▸ [box] Finance basics                Starter
 *
 * Press + (or drag a function onto the canvas) to add that Function to this file, as an
 * editable copy you can then place Instances of. The sidebar's search filters packs and
 * functions. "Browse more packs" (community packs) arrives with accounts.
 */
import { useState } from "react";
import { COPY } from "../copy";
import { MonoIcon, ShapeIcon, ToolkitIcon } from "../icons";
import { PACKS } from "../library/packs";
import { NEW_NODE_TYPE } from "./InsertToolbar";

interface Props {
  matches: (text: string) => boolean;
  searching: boolean;
  onAdd: (pack: string, fn: string) => void;
}

export function LibraryPanel({ matches, searching, onAdd }: Props) {
  const [open, setOpen] = useState<Set<string>>(new Set([PACKS[0]?.id ?? ""]));
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const packs = PACKS.map((pack) => ({
    pack,
    functions: pack.functions.filter((f) => matches(`${f.name} ${pack.name} ${pack.category}`)),
  })).filter(({ functions }) => functions.length > 0);

  return (
    <section className="panel-section library">
      <h2 className="section-heading">{COPY.libraryTitle}</h2>
      <div className="stack">
        {packs.length === 0 && <p className="hint-box">{COPY.noSearchResults}</p>}
        {packs.map(({ pack, functions }) => {
          // While searching, every pack with a match is open.
          const isOpen = searching || open.has(pack.id);
          return (
            <div className="pack" key={pack.id}>
              <button type="button" className="pack-header" aria-expanded={isOpen} onClick={() => toggle(pack.id)}>
                <span className={`pack-icon caret ${isOpen ? "" : "closed"}`}>
                  <MonoIcon name="caret-down" size={14} />
                </span>
                <span className="pack-icon">
                  <ShapeIcon name="archive" size={18} />
                </span>
                <span className="pack-text">
                  <span className="pack-name-row">
                    <span className="pack-name">{pack.name}</span>
                    <span className={`tag ${pack.kind === "Community" ? "computed" : "constant"}`}>{pack.kind}</span>
                  </span>
                  <span className="pack-meta">
                    <span>{pack.category}</span>
                    <span>{COPY.functionCount(pack.functions.length)}</span>
                  </span>
                </span>
              </button>
              {isOpen && (
                <ul className="pack-functions">
                  {functions.map((fn) => (
                    <li
                      key={fn.id}
                      className="pack-function"
                      draggable
                      title={COPY.dragFunction}
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          NEW_NODE_TYPE,
                          JSON.stringify({ type: "library", pack: pack.id, fn: fn.id }),
                        );
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                    >
                      <ToolkitIcon name="functions" size={16} />
                      <span className="pack-function-name">{fn.name}</span>
                      <button
                        type="button"
                        className="place-button"
                        onClick={() => onAdd(pack.id, fn.id)}
                        aria-label={`${COPY.addToFile}: ${fn.name}`}
                        title={COPY.addToFile}
                      >
                        <MonoIcon name="add" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        <p className="pack-hint">{COPY.libraryHint}</p>
        <button type="button" className="outline-button brand" disabled title={COPY.comingLater}>
          <MonoIcon name="add" size={16} />
          {COPY.browsePacks}
        </button>
      </div>
    </section>
  );
}
