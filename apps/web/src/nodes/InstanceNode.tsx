/**
 * An Instance of a Function on the canvas (Figma: instance).
 *
 * Collapsed (the usual way), it is one card with a row per Element of the Function, showing
 * the values typed on this Instance. Opened with +, it is a box the size of the Function with
 * read-only copies of its insides drawn in it (App adds those copies); only the values can
 * be changed. To change the logic, edit the Function, or detach the Instance in Properties.
 */
import type { NodeProps } from "@xyflow/react";
import { type FlowNode, instanceLabel } from "../flow";
import { useModel } from "../ModelContext";
import { FramePill } from "./FramePill";
import { FunctionCard } from "./FunctionCard";

export function InstanceNode({ id, data, selected }: NodeProps<FlowNode>) {
  const { toggleCollapse, nodes } = useModel();
  const instance = data.node;
  if (instance.type !== "instance") return null;
  const name = instanceLabel({ id, data, position: { x: 0, y: 0 } } as FlowNode, new Map(nodes.map((n) => [n.id, n])));
  const copies = nodes.filter((n) => n.data.copy?.instance === id);

  if (instance.collapsed !== false) {
    return (
      <FunctionCard
        kind="Instance"
        name={name}
        members={copies}
        selected={selected}
        onToggle={() => toggleCollapse(id)}
      />
    );
  }
  return (
    <div className={`frame instance ${selected ? "selected" : ""}`}>
      <FramePill kind="instance" name={name} open onToggle={() => toggleCollapse(id)} />
    </div>
  );
}
