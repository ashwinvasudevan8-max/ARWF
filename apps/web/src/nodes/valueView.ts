/**
 * How one value box behaves, depending on where its Element is (decision 0009).
 *
 * - **Ordinary Element:** a typed number is an Input; an empty box is Computed and shows
 *   "= 80" when the model can work it out.
 * - **Inside a Function:** numbers are only hints. Typing stores a hint (shown in grey); a
 *   value the Function computes from its hints shows a grey "= 80" preview. Neither is ever
 *   used by an Instance.
 * - **On an Instance (a copy):** a typed number is an Input. An empty value the typed ones are
 *   enough to work out switches to Computed by itself: violet, locked, with the note "All
 *   inputs given". An empty value that can't be worked out yet is an Input still to type,
 *   with the Function's hint as placeholder. Properties can pin a value to Input or Computed.
 *
 * Nothing here changes the model; the card calls `write` with the number typed.
 */
import { type Attribute, fromCopyId, type ModelNode } from "@arwf/engine";
import { COPY } from "../copy";
import type { FlowNode } from "../flow";
import { format } from "../ModelContext";

export interface ValueView {
  kind: "input" | "computed";
  /** What the box holds (an empty string when nothing is typed). */
  text: string;
  placeholder: string;
  readOnly: boolean;
  /** Grey text: a hint or a preview inside a Function. */
  hint: boolean;
  /** A short note under the row, e.g. "All inputs given". */
  note?: string;
  /** The change to make when a number is typed (`null` when the box is emptied). */
  write: (value: number | null) => Partial<Attribute>;
}

/** The Function a node sits in directly, if any. */
export function functionOf(node: Pick<ModelNode, "parent">, byId: Map<string, FlowNode>) {
  const parent = node.parent ? byId.get(node.parent)?.data.node : undefined;
  return parent?.type === "section" && parent.function ? parent : undefined;
}

/** Whether a Function member's value counts as given: it has a hint (or an old typed value). */
export const hasHint = (a: Attribute) => a.hint !== undefined || a.value !== null;

export function valueView(
  owner: { id: string } & Pick<ModelNode, "parent">,
  attribute: Attribute,
  byId: Map<string, FlowNode>,
  solved: number | undefined,
): ValueView {
  const preview = solved !== undefined ? `= ${format(solved)}` : "";

  // On an Instance: the copy's value is what was typed on the Instance.
  const copy = fromCopyId(owner.id);
  if (copy) {
    const instance = byId.get(copy.instance)?.data.node;
    const mode = instance?.type === "instance" ? instance.modes?.[`${copy.inner}.${attribute.id}`] : undefined;
    const write = (value: number | null) => ({ value });
    if (attribute.value !== null) {
      return { kind: "input", text: String(attribute.value), placeholder: "", readOnly: false, hint: false, write };
    }
    if (mode === "computed" || (solved !== undefined && mode !== "input")) {
      return {
        kind: "computed",
        text: "",
        placeholder: preview || COPY.computedPlaceholder,
        readOnly: true,
        hint: false,
        note: solved !== undefined && mode !== "computed" ? COPY.allInputsGiven : undefined,
        write,
      };
    }
    const hint = attribute.hint !== undefined ? String(attribute.hint) : "";
    return { kind: "input", text: "", placeholder: preview || hint, readOnly: false, hint: false, write };
  }

  // Inside a Function: hints, and a grey preview worked out from them.
  if (functionOf(owner, byId)) {
    const given = attribute.hint ?? attribute.value;
    const write = (value: number | null) => ({ value: null, hint: value ?? undefined });
    if (given !== null && given !== undefined) {
      return { kind: "input", text: String(given), placeholder: "", readOnly: false, hint: true, write };
    }
    return {
      kind: "computed",
      text: "",
      placeholder: preview || COPY.computedPlaceholder,
      readOnly: false,
      hint: true,
      write,
    };
  }

  // An ordinary Element.
  const write = (value: number | null) => ({ value });
  if (attribute.value !== null) {
    return { kind: "input", text: String(attribute.value), placeholder: "", readOnly: false, hint: false, write };
  }
  return {
    kind: "computed",
    text: "",
    placeholder: preview || COPY.computedPlaceholder,
    readOnly: false,
    hint: false,
    write,
  };
}
