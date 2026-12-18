/**
 * Properties of a selected Constant: its fixed value, and everything that uses it.
 * The value is typed on the canvas card; here you can see and change where it goes.
 */
import { CONSTANT_PORT, type ConstantNode, type EvaluationResult } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { destinationsOf } from "../../describe";
import type { FlowNode } from "../../flow";
import { ToolkitIcon } from "../../icons";
import { Identity, OutputSlots, PropSection, Row, valueText } from "./parts";

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
}

export function ConstantProperties({ node, nodes, edges, result, onClose }: Props) {
  const constant = node.data.node as ConstantNode;
  const used = destinationsOf(node.id, CONSTANT_PORT, nodes, edges, result.values);

  return (
    <>
      <Identity
        eyebrow="Constant"
        icon={<ToolkitIcon name="constant" size={18} />}
        tint="var(--constant-tint)"
        title={constant.name}
        tag={<span className="tag constant">Constant</span>}
        onClose={onClose}
      />
      <PropSection title="Value">
        <Row>
          <div className="prop-box constant">
            <span className="prop-box-label">{COPY.constantValue}</span>
            <span className="prop-box-name">{valueText(constant.value, constant.unit)}</span>
          </div>
        </Row>
      </PropSection>
      <PropSection title="Used by" count={used.length}>
        <OutputSlots nodeId={node.id} port={CONSTANT_PORT} locked={false} />
      </PropSection>
    </>
  );
}
