/**
 * Properties of a selected Display (Ashwin, 2026-10-18: source and value apart).
 *
 *   Comes from   the node wired into it (click to choose another; the toggle unlinks it)
 *   Value        the number it shows, with its unit and Input/Computed/Constant tag
 *
 * Displays only read the model.
 */
import { DISPLAY_PORT, type DisplayNode, type EvaluationResult } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { sourcesInto, type ValueKind } from "../../describe";
import type { FlowNode } from "../../flow";
import { Identity, InputSlots, NodeIssues, PropSection, Row, valueText } from "./parts";

const KIND_TAG: Record<ValueKind, string> = { input: "Input", computed: "Computed", constant: "Constant" };

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
}

export function DisplayProperties({ node, nodes, edges, result, onClose }: Props) {
  const display = node.data.node as DisplayNode;
  const [source] = sourcesInto(node.id, DISPLAY_PORT, nodes, edges, result.values);
  const issues = result.errors
    .filter((i) => i.node === node.id)
    .map((i) => ({ level: "error" as const, message: i.message }));

  return (
    <>
      <Identity
        eyebrow="Display"
        icon={<span className="display-icon-glyph">=</span>}
        tint="rgba(229, 57, 53, 0.14)"
        title={display.name}
        onClose={onClose}
      />
      {/* Where the value comes from: click to choose another, or unlink it. */}
      <PropSection title="Comes from">
        <InputSlots
          nodeId={node.id}
          port={DISPLAY_PORT}
          label={COPY.displayInput}
          labelFor={(c) => c.type}
          multiple={false}
          locked={false}
          showValue={false}
        />
      </PropSection>
      {/* The value it shows, on its own. */}
      {source && (
        <PropSection title="Value">
          <Row>
            <div className={`prop-box ${source.kind}`}>
              <span className="prop-box-line">
                <span className="prop-box-name">{valueText(source.value, source.unit)}</span>
                <span className={`tag ${source.kind} on-white`}>{KIND_TAG[source.kind]}</span>
              </span>
            </div>
          </Row>
          <NodeIssues messages={issues} />
        </PropSection>
      )}
    </>
  );
}
