/**
 * Properties of a selected Element.
 *
 *   ELEMENT
 *   [icon] Distance            [Input] ×
 *   then, for each Attribute:
 *   Value         the value box (green Input / violet Computed) with its unit
 *   Comes from    what is wired into it (a Computed value comes from these)
 *   Used by       where the value goes
 *
 * No Figma frame exists for this view yet; it reuses the Modifier view's boxes, so
 * connections can be chosen, unlinked and added here too. Values are typed on the card.
 */
import type { ElementNode, EvaluationResult } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { attributeUnit, destinationsOf, isComputed, sourcesInto } from "../../describe";
import type { FlowNode } from "../../flow";
import { ToolkitIcon } from "../../icons";
import { functionOf } from "../../nodes/valueView";
import { Identity, InputSlots, NodeIssues, OutputSlots, PropSection, Row, valueText } from "./parts";

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
}

export function ElementProperties({ node, nodes, edges, result, onClose }: Props) {
  const element = node.data.node as ElementNode;
  const computed = isComputed(node);
  const single = element.attributes.length === 1;
  // Inside a Function the numbers are hints: they only preview the Function (decision 0009).
  const inFunction = functionOf(element, new Map(nodes.map((n) => [n.id, n]))) !== undefined;

  return (
    <>
      <Identity
        eyebrow="Element"
        icon={<ToolkitIcon name={computed ? "attributesComputed" : "attributes"} size={18} />}
        tint={computed ? "var(--computed-tint)" : "var(--input-tint)"}
        title={element.name}
        tag={<span className={`tag ${computed ? "computed" : "input"}`}>{computed ? "Computed" : "Input"}</span>}
        onClose={onClose}
      />
      {element.attributes.map((attribute) => {
        const typed = attribute.value !== null || (inFunction && attribute.hint !== undefined);
        const value = result.values[`${node.id}.${attribute.id}`];
        const issues = [
          ...result.errors
            .filter((i) => i.node === node.id && i.port === attribute.id)
            .map((i) => ({ level: "error" as const, message: i.message })),
          ...result.warnings
            .filter((i) => i.node === node.id && i.port === attribute.id)
            .map((i) => ({ level: "warning" as const, message: i.message })),
        ];
        const from = sourcesInto(node.id, attribute.id, nodes, edges, result.values);
        const to = destinationsOf(node.id, attribute.id, nodes, edges, result.values);
        return (
          <div key={attribute.id} className="prop-group">
            <PropSection title={single ? "Value" : attribute.name}>
              <Row>
                <div className={`prop-box ${typed ? "input" : "computed"}`}>
                  <span className="prop-box-line">
                    <span className="prop-box-stack">
                      <span className="prop-box-label">
                        {inFunction ? COPY.hintLabel : typed ? COPY.typedValue : COPY.computedValue}
                      </span>
                      <span className="prop-box-name">
                        {valueText(
                          value ?? attribute.value ?? attribute.hint ?? undefined,
                          attributeUnit(node.id, attribute.id, nodes, edges),
                        )}
                      </span>
                    </span>
                    <span className={`tag ${typed ? "input" : "computed"} on-white`}>
                      {typed ? "Input" : "Computed"}
                    </span>
                  </span>
                </div>
              </Row>
              <NodeIssues messages={issues} />
            </PropSection>
            <PropSection title="Comes from" count={from.length}>
              {from.length === 0 && <p className="prop-muted">{typed ? COPY.comesFromTyped : COPY.comesFromNothing}</p>}
              <InputSlots nodeId={node.id} port={attribute.id} label={attribute.name} multiple={false} locked={false} />
            </PropSection>
            <PropSection title="Used by" count={to.length}>
              <OutputSlots nodeId={node.id} port={attribute.id} locked={false} />
            </PropSection>
          </div>
        );
      })}
    </>
  );
}
