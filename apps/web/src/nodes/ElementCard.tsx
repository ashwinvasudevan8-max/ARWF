/**
 * The Element card on the canvas (Figma: "Value nodes · variations", option A, Ashwin 2026-10-18).
 *
 *     ( Distance )                    ( Input )     name tag (click to rename) and kind tag
 *   ┌───────────────────────────────────────────┐
 *   ○│ VALUE  120               │ UNIT  km     │●  value + unit; in-port white, out-port filled
 *   └───────────────────────────────────────────┘
 *
 * - The whole card is tinted: Input (typed value) green, Computed (left empty, solved by the
 *   model) violet. The kind tag says it in words too.
 * - An empty UNIT box shows, in violet, the unit carried in through the wires (e.g. "km").
 *   The tag spells this out in words too, so colour is never the only signal (WCAG 1.4.1).
 * - An Element with several Attributes gets one Value + Unit row per Attribute, labelled by name.
 * - ValueRow is also used by the Function / Instance card (FunctionCard.tsx), one row per
 *   Element inside it.
 * - Inside a Function the numbers are hints, and on an Instance values lock once they can be
 *   computed (decision 0009): see valueView.ts.
 */
import type { Attribute, ElementNode } from "@arwf/engine";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { COPY } from "../copy";
import { attributeUnit } from "../describe";
import { type FlowNode, inHandle, outHandle } from "../flow";
import { useModel, usePort } from "../ModelContext";
import { NameTag } from "./NameTag";
import { valueView } from "./valueView";

type ElementData = Omit<ElementNode, "position">;

interface RowProps {
  /** The Element that owns the Attribute (a child Element, for rows on a collapsed group). */
  owner: ElementData;
  attribute: Attribute;
  /** The port id used for this row's handles. */
  port: string;
  /** Text in the value box's corner: "VALUE", or the Attribute's name when there are several. */
  label: string;
  /** Inside an Instance: the unit can't change and the ports take no wires (the value still can). */
  locked?: boolean;
  /** False hides the ports' wiring (copies inside an opened Instance). Defaults to `!locked`. */
  connectable?: boolean;
}

/** One Value + Unit row, with an input port on the left edge and an output port on the right. */
export function ValueRow({ owner, attribute, port, label, locked = false, connectable = !locked }: RowProps) {
  const { updateNode, nodes, edges } = useModel();
  const { value, error, warning } = usePort(owner.id, attribute.id);
  // With no unit typed, the unit comes in through the wires, shown like "= 120" (Ashwin, 2026-10-18).
  const derivedUnit = attribute.unit ? undefined : attributeUnit(owner.id, attribute.id, nodes, edges);
  const view = valueView(owner, attribute, new Map(nodes.map((n) => [n.id, n])), value);
  const computed = view.kind === "computed";

  const setAttribute = (patch: Partial<Attribute>) =>
    updateNode(owner.id, (n) =>
      n.type === "element"
        ? { ...n, attributes: n.attributes.map((a) => (a.id === attribute.id ? { ...a, ...patch } : a)) }
        : n,
    );

  const problem = error ?? warning;
  const kind = view.kind;

  return (
    <>
      <div className="value-row">
        <Handle
          type="target"
          position={Position.Left}
          id={inHandle(port)}
          className="port in-port"
          isConnectable={connectable}
          aria-label={`${attribute.name} input`}
        />
        <label
          className={`field value-field ${kind} ${view.hint ? "hint" : ""} ${view.readOnly ? "locked" : ""} ${error ? "error" : warning ? "warning" : ""}`}
        >
          <span className="field-label">{label}</span>
          <input
            className="nodrag field-input"
            type="number"
            value={view.text}
            // A Computed value is shown as "= 80"; typing a number turns it into an Input.
            placeholder={view.placeholder}
            readOnly={view.readOnly}
            title={
              problem?.message ??
              (view.hint
                ? COPY.hintTooltip
                : view.readOnly
                  ? COPY.lockedTooltip
                  : computed
                    ? COPY.computedTooltip
                    : COPY.inputTooltip)
            }
            aria-label={`${attribute.name} value`}
            aria-invalid={error ? true : undefined}
            onChange={(e) => setAttribute(view.write(e.target.value === "" ? null : Number(e.target.value)))}
          />
        </label>
        <label className={`field unit-field ${derivedUnit ? "derived" : ""}`}>
          <span className="field-label">Unit</span>
          <input
            className="nodrag field-input"
            value={attribute.unit ?? ""}
            placeholder={derivedUnit}
            readOnly={locked}
            title={derivedUnit ? COPY.derivedUnitTooltip : undefined}
            aria-label={`${attribute.name} unit`}
            onChange={(e) => setAttribute({ unit: e.target.value || undefined })}
          />
        </label>
        <Handle
          type="source"
          position={Position.Right}
          id={outHandle(port)}
          className={`port out-port ${kind}`}
          isConnectable={connectable}
          aria-label={`${attribute.name} output`}
        />
      </div>
      {problem && <p className={`field-message ${error ? "error" : "warning"}`}>{problem.message}</p>}
      {!problem && view.note && <p className="field-message note">{view.note}</p>}
    </>
  );
}

export function ElementCard({ data, selected }: NodeProps<FlowNode>) {
  const { updateNode, nodes, result } = useModel();
  const element = data.node as ElementData;
  // A copy inside an opened Instance: only its values can change (they become the Instance's own).
  const locked = data.copy !== undefined;
  // A single Attribute named like its Element (e.g. "Distance") is the usual case: one VALUE row.
  const single = element.attributes.length === 1 && element.attributes[0]?.name === element.name;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const computed =
    element.attributes.length > 0 &&
    element.attributes.every(
      (a) => valueView(element, a, byId, result.values[`${element.id}.${a.id}`]).kind === "computed",
    );
  const kind = computed ? "computed" : "input";

  const rename = (name: string) =>
    updateNode(element.id, (n) =>
      n.type === "element"
        ? { ...n, name, attributes: single ? n.attributes.map((a) => ({ ...a, name })) : n.attributes }
        : n,
    );

  return (
    <div
      className={`node-card element-card value-card ${kind} ${selected ? "selected" : ""} ${locked ? "locked" : ""}`}
    >
      {/* Name on the top-left edge (like a Modifier's), kind on the top-right edge. */}
      <NameTag name={element.name} kind="Element" readOnly={locked} onRename={(name) => name && rename(name)} />
      <span className={`kind-tag ${kind}`}>{computed ? "Computed" : "Input"}</span>
      {element.attributes.map((attribute) => (
        <ValueRow
          key={attribute.id}
          owner={element}
          attribute={attribute}
          port={attribute.id}
          label={single ? "Value" : attribute.name}
          locked={locked}
        />
      ))}
    </div>
  );
}
