/**
 * Properties of a selected Modifier (Figma: "Sidebar · Right", MODIFIER).
 *
 *   MODIFIER
 *   [÷] Divide                        ×
 *   NAME  Average speed                    ← editable, same as the tag on the canvas
 *   N ÷ D                                  ← the equation in port letters
 *   Inputs        one box per wire (or "Not connected"), tinted Input/Computed;
 *                 click a box to choose its connection, the link toggle unlinks it
 *   Result        the computed value
 *   Output connected to   every place the result goes, "+ Connect output" adds one
 *   Lock connections      stops wires to and from this Modifier changing
 */
import { type EvaluationResult, MODIFIER_PORTS, type ModifierNode, OUTPUT_PORT } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { destinationsOf, KIND_LABEL, KIND_SYMBOL, unitFor } from "../../describe";
import type { FlowNode } from "../../flow";
import { Identity, InputSlots, NodeIssues, OutputSlots, PropSection, Row, valueText } from "./parts";

/** The equation in port letters, e.g. "N ÷ D" or "a × b". */
const LETTERS: Record<ModifierNode["kind"], string> = {
  divide: "N ÷ D",
  multiply: "a × b",
  add: "a + b + …",
  subtract: "P − N",
};

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
  onRename: (name: string | undefined) => void;
  /** Turn "Lock connections" on or off. */
  onLock: (locked: boolean) => void;
}

export function ModifierProperties({ node, nodes, edges, result, onClose, onRename, onLock }: Props) {
  const modifier = node.data.node as ModifierNode;
  const kind = modifier.kind;
  const locked = modifier.locked === true;
  const value = result.values[`${node.id}.${OUTPUT_PORT}`];
  const unit = unitFor(node.id, nodes, edges);
  const outputs = destinationsOf(node.id, OUTPUT_PORT, nodes, edges, result.values);
  const issues = [
    ...result.errors.filter((i) => i.node === node.id).map((i) => ({ level: "error" as const, message: i.message })),
    ...result.warnings
      .filter((i) => i.node === node.id)
      .map((i) => ({ level: "warning" as const, message: i.message })),
  ];
  // The result box is labelled with what it feeds when that's a single Element (e.g. "Velocity").
  const resultLabel = outputs.length === 1 && outputs[0]?.type === "Element" ? outputs[0].name : "Result";

  return (
    <>
      <Identity
        eyebrow="Modifier"
        icon={<span style={{ color: `var(--op-${kind})` }}>{KIND_SYMBOL[kind]}</span>}
        tint={`var(--op-${kind}-tint)`}
        title={KIND_LABEL[kind]}
        onClose={onClose}
      >
        <label className="field prop-field">
          <span className="field-label">Name</span>
          <input
            className="field-input"
            value={modifier.name ?? ""}
            placeholder={COPY.addNameOptional}
            onChange={(e) => onRename(e.target.value === "" ? undefined : e.target.value)}
          />
        </label>
        <span className="equation-chip">{LETTERS[kind]}</span>
        <NodeIssues messages={issues} />
      </Identity>

      <PropSection title="Inputs">
        {MODIFIER_PORTS[kind].map((port) => (
          <InputSlots
            key={port.id}
            nodeId={node.id}
            port={port.id}
            label={port.label ? port.name : port.name.charAt(0).toUpperCase() + port.name.slice(1)}
            multiple={port.multiple}
            locked={locked}
          />
        ))}
      </PropSection>

      <PropSection title="Result">
        <Row>
          <div className="prop-box computed">
            <span className="prop-box-line">
              <span className="prop-box-stack">
                <span className="prop-box-label">{resultLabel}</span>
                <span className="prop-box-name">{valueText(value, unit)}</span>
              </span>
              <span className="tag computed on-white">Computed</span>
            </span>
          </div>
        </Row>
      </PropSection>

      <PropSection title="Output connected to" count={outputs.length}>
        <OutputSlots nodeId={node.id} port={OUTPUT_PORT} locked={locked} />
      </PropSection>

      <section className="prop-section">
        <label className="prop-check">
          <input type="checkbox" checked={locked} onChange={(e) => onLock(e.target.checked)} />
          <span>Lock connections</span>
        </label>
        <p className="prop-hint">{COPY.lockHint}</p>
      </section>
    </>
  );
}
