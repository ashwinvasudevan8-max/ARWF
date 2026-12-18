/**
 * A Display on the canvas (Figma: "Display · Velocity"): shows one value large, with its unit.
 * Displays only read the model; they never change it. Their single input port is on the left.
 * With nothing wired in yet it says "Connect a node first" (grey, not an error).
 */
import { DISPLAY_PORT, type DisplayNode } from "@arwf/engine";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { COPY } from "../copy";
import { unitFor } from "../describe";
import { type FlowNode, inHandle } from "../flow";
import { format, useModel, usePort } from "../ModelContext";
import { functionOf } from "./valueView";

export function DisplayCard({ id, data, selected }: NodeProps<FlowNode>) {
  const node = data.node as DisplayNode;
  const { updateNode, nodes, edges } = useModel();
  const { value, error } = usePort(node.id, DISPLAY_PORT);
  const unit = unitFor(id, nodes, edges);
  const connected = edges.some((e) => e.target === node.id);

  return (
    <div
      className={`node-card display-card ${selected ? "selected" : ""} ${functionOf(node, new Map(nodes.map((n) => [n.id, n]))) ? "preview" : ""}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        id={inHandle(DISPLAY_PORT)}
        className="port in-port"
        aria-label={`${node.name} input`}
      />
      <div className="card-head">
        <span className="display-icon" aria-hidden="true">
          =
        </span>
        <input
          className="nodrag display-name"
          aria-label="Display name"
          value={node.name}
          onChange={(e) => updateNode(node.id, (n) => ({ ...n, name: e.target.value }) as typeof n)}
        />
      </div>
      {!connected ? (
        <p className="display-empty">{COPY.connectFirst}</p>
      ) : (
        <div className="display-value" title={error?.message}>
          <span className="display-number">{error ? "—" : format(value)}</span>
          {unit && !error && <span className="display-unit">{unit}</span>}
        </div>
      )}
      {connected && error && <p className="field-message error">{error.message}</p>}
    </div>
  );
}
