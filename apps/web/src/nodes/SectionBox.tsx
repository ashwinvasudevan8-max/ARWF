/**
 * A Section on the canvas (Figma: Section): a box with a fixed size around nodes.
 *
 * - Drag it by its name tag; what is inside moves with it. Resize it by its edges when
 *   selected; the nodes inside stay where they are.
 * - Drag a node into the box to add it, or out to remove it.
 * - A Section converted to a Function (in Properties) gets the Function name pill (FramePill),
 *   whose − button collapses it into one card (FunctionCard).
 */
import { type NodeProps, NodeResizer } from "@xyflow/react";
import { childrenOf, type FlowNode } from "../flow";
import { useModel } from "../ModelContext";
import { FramePill } from "./FramePill";
import { FunctionCard } from "./FunctionCard";

export const MIN_SECTION = { width: 200, height: 140 };

export function SectionBox({ id, data, selected }: NodeProps<FlowNode>) {
  const { toggleCollapse, nodes } = useModel();
  const section = data.node;
  if (section.type !== "section") return null;

  if (section.function && section.collapsed) {
    return (
      <FunctionCard
        kind="Function"
        name={section.name}
        members={childrenOf(id, nodes)}
        selected={selected}
        onToggle={() => toggleCollapse(id)}
      />
    );
  }

  return (
    <div className={`frame ${section.function ? "function" : ""} ${selected ? "selected" : ""}`}>
      <NodeResizer isVisible={selected} minWidth={MIN_SECTION.width} minHeight={MIN_SECTION.height} />
      {section.function ? (
        <FramePill kind="function" name={section.name} open onToggle={() => toggleCollapse(id)} />
      ) : (
        <div className="frame-pill section-handle">
          <span className="frame-label">{section.name}</span>
        </div>
      )}
    </div>
  );
}
