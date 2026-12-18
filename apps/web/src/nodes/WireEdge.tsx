/**
 * A wire on the canvas: a rounded elbow (FigJam-style), coloured by what it carries
 * (Input green, Computed violet, Constant grey; see the `wire` classes in styles.css).
 *
 * With Labels switched on in the legend, the wire also shows the value it carries in a
 * small pill at its middle, e.g. "120 km".
 */
import { BaseEdge, EdgeLabelRenderer, type EdgeProps, getSmoothStepPath } from "@xyflow/react";

/** `kind` colours the label like the wire; `label` is the value text, shown when Labels is on. */
export type WireData = { label?: string; kind?: string };

export function WireEdge(props: EdgeProps) {
  const [path, labelX, labelY] = getSmoothStepPath({ ...props, borderRadius: 10 });
  const { label, kind } = (props.data as WireData | undefined) ?? {};
  return (
    <>
      <BaseEdge id={props.id} path={path} markerEnd={props.markerEnd} style={props.style} />
      {label && (
        <EdgeLabelRenderer>
          <div
            className={`wire-label ${kind ?? ""}`}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
