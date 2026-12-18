/**
 * A Modifier on the canvas (Figma component "Modifier", option B: tinted operator).
 *
 *   N ●╭──────────────────────────────╮
 *      │ (÷)  80 km/h                 │●   result + unit (read-only, violet = Computed)
 *   D ●│      Distance ÷ Time         │    the equation, built from what is wired in
 *      ╰──────────────────────────────╯
 *
 * The disc and input ports take the colour of the kind (Divide blue, Multiply teal,
 * Add green, Subtract orange). The kind is also named for screen readers and in the
 * tooltip, so colour is never the only signal.
 *
 * A name the user types sits in a tag on the top edge (see NameTag.tsx).
 *
 * With "Lock connections" on (Properties), its ports accept no new wires.
 *
 * States: nothing wired in yet → "Connect a node first" (grey, a normal starting point);
 * an input missing or ÷ 0 → "Not computed" in red, with the reason underneath.
 */
import { MODIFIER_PORTS, type ModifierNode, OUTPUT_PORT } from "@arwf/engine";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { COPY } from "../copy";
import { equationFor, KIND_LABEL, KIND_SYMBOL, unitFor } from "../describe";
import { type FlowNode, inHandle, outHandle } from "../flow";
import { format, useModel, usePort } from "../ModelContext";
import { NameTag } from "./NameTag";
import { functionOf } from "./valueView";

/** Spread the input ports evenly down the left edge. */
const portTop = (index: number, count: number) => `${((index + 1) * 100) / (count + 1)}%`;

export function ModifierShape({ id, data, selected }: NodeProps<FlowNode>) {
  const node = data.node as ModifierNode;
  const { nodes, edges, result, updateNode } = useModel();
  const { value } = usePort(node.id, OUTPUT_PORT);
  // A missing input is reported on that input port, so look at every port of this Modifier.
  const error = result.errors.find((i) => i.node === node.id);
  const connected = edges.some((e) => e.target === node.id);
  const ports = MODIFIER_PORTS[node.kind];
  const label = KIND_LABEL[node.kind];
  const equation = equationFor(id, node.kind, nodes, edges);
  const unit = unitFor(id, nodes, edges);
  // Inside a Function the result is only a preview worked out from hints: shown grey (decision 0009).
  const preview = functionOf(node, new Map(nodes.map((n) => [n.id, n]))) !== undefined;

  return (
    <div
      className={`modifier-capsule op-${node.kind} ${selected ? "selected" : ""} ${error ? "has-error" : ""} ${preview ? "preview" : ""}`}
      title={
        !connected ? `${label}: ${COPY.connectFirst}` : error ? `${label}: ${error.message}` : `${label}: ${equation}`
      }
    >
      <NameTag
        name={node.name}
        kind={label}
        onRename={(name) => updateNode(node.id, (n) => (n.type === "modifier" ? { ...n, name } : n))}
      />
      {ports.map((port, i) => (
        <Handle
          key={port.id}
          type="target"
          position={Position.Left}
          id={inHandle(port.id)}
          className={`port op-port ${port.label ? "labelled" : ""}`}
          isConnectable={!node.locked}
          style={{ top: portTop(i, ports.length) }}
          title={port.multiple ? `${port.name} (takes many wires)` : port.name}
          aria-label={`${label} ${port.name}`}
        >
          {port.label}
        </Handle>
      ))}
      <span className="op-disc" aria-hidden="true">
        {KIND_SYMBOL[node.kind]}
      </span>
      <span className="visually-hidden">{label}</span>
      <div className="op-text">
        <div className="op-result">
          {!connected ? (
            <span className="op-empty">{COPY.connectFirst}</span>
          ) : error ? (
            <span className="op-missing">{COPY.notComputed}</span>
          ) : (
            <>
              <span className="op-value">{format(value)}</span>
              {unit && <span className="op-unit">{unit}</span>}
            </>
          )}
        </div>
        {connected && <div className="op-equation">{error ? error.message : equation}</div>}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        id={outHandle(OUTPUT_PORT)}
        className="port out-port computed"
        isConnectable={!node.locked}
        aria-label={`${label} output`}
      />
    </div>
  );
}
