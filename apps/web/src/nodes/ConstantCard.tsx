/**
 * A Constant on the canvas: a fixed value such as g = 9.81 m/s².
 *
 *     ( g )                         ( Constant )   name tag (click to rename) and kind tag
 *   ┃┌──────────────────────────────────────────┐
 *   ┃│ VALUE  9.81              │ UNIT  m/s²    │●  output only: nothing can wire into it
 *   ┃└──────────────────────────────────────────┘
 *
 * Grey with a bar on its left edge (Figma "Value nodes · variations", option A), so it reads
 * apart from Input (green) and Computed (violet) values; the tag says "Constant" in words
 * too (WCAG 1.4.1).
 */
import { CONSTANT_PORT, type ConstantNode } from "@arwf/engine";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { type FlowNode, outHandle } from "../flow";
import { useModel } from "../ModelContext";
import { NameTag } from "./NameTag";

export function ConstantCard({ data, selected }: NodeProps<FlowNode>) {
  const { updateNode } = useModel();
  const constant = data.node as ConstantNode;
  const set = (patch: Partial<ConstantNode>) =>
    updateNode(constant.id, (n) => (n.type === "constant" ? { ...n, ...patch } : n));

  return (
    <div className={`node-card element-card value-card constant ${selected ? "selected" : ""}`}>
      {/* Only Constants keep a bar on the left edge (Ashwin, 2026-10-18). */}
      <span className="accent" aria-hidden="true" />
      <NameTag name={constant.name} kind="Constant" onRename={(name) => name && set({ name })} />
      <span className="kind-tag constant">Constant</span>
      <div className="value-row">
        <label className="field value-field constant">
          <span className="field-label">Value</span>
          <input
            className="nodrag field-input"
            type="number"
            value={Number.isNaN(constant.value) ? "" : constant.value}
            aria-label={`${constant.name} value`}
            // A Constant always has a number; an emptied box counts as 0 until you type one.
            onChange={(e) => set({ value: e.target.value === "" ? 0 : Number(e.target.value) })}
          />
        </label>
        <label className="field unit-field">
          <span className="field-label">Unit</span>
          <input
            className="nodrag field-input"
            value={constant.unit ?? ""}
            aria-label={`${constant.name} unit`}
            onChange={(e) => set({ unit: e.target.value || undefined })}
          />
        </label>
        <Handle
          type="source"
          position={Position.Right}
          id={outHandle(CONSTANT_PORT)}
          className="port out-port constant"
          aria-label={`${constant.name} output`}
        />
      </div>
    </div>
  );
}
