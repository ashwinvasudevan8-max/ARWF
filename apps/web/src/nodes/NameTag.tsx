/**
 * The name tag on a node's top edge: Modifiers (Figma: "Modifier names", option A), and
 * Elements and Constants (Figma: "Value nodes · variations", option A).
 *
 * - Named: a small white pill with the name. Click it (or press Enter on it) to rename.
 * - Not named: a dashed "+ Name" pill that appears when the Modifier is hovered,
 *   selected or reached by keyboard, so unnamed Modifiers stay quiet.
 * - Editing: the pill becomes a text box. Enter or clicking away saves; Escape cancels.
 *   Clearing the text removes the name, and the Modifier goes back to showing its kind.
 */
import { useEffect, useRef, useState } from "react";
import { COPY } from "../copy";

interface NameTagProps {
  name: string | undefined;
  /** The kind ("Divide"…), used to name the controls for screen readers. */
  kind: string;
  onRename: (name: string | undefined) => void;
  /** Copies inside an Instance show their name but can't be renamed. */
  readOnly?: boolean;
}

export function NameTag({ name, kind, onRename, readOnly = false }: NameTagProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  const input = useRef<HTMLInputElement>(null);

  // Put the cursor in the box, with the old name selected, as soon as editing starts.
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const start = () => {
    setDraft(name ?? "");
    setEditing(true);
  };
  const save = () => {
    const trimmed = draft.trim();
    onRename(trimmed === "" ? undefined : trimmed);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={input}
        className="nodrag name-tag editing"
        value={draft}
        aria-label={`${kind} name`}
        // The box grows with the text, like the pill it replaces.
        size={Math.max(draft.length, 6)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          // Keys typed here must not reach the canvas (Backspace would delete the Modifier).
          e.stopPropagation();
          if (e.key === "Enter") save();
          if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  if (readOnly) return <span className="name-tag">{name}</span>;

  return (
    <button
      type="button"
      className={`nodrag name-tag ${name ? "" : "empty"}`}
      onClick={start}
      title={name ? COPY.renameTooltip : undefined}
      aria-label={name ? `${kind} named ${name}. Rename` : `Name this ${kind}`}
    >
      {name ?? COPY.addName}
    </button>
  );
}
