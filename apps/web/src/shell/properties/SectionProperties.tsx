/**
 * Properties of a selected Section or Function (Figma: "Properties · Section selected").
 *
 *   SECTION / FUNCTION
 *   [icon] Moving Body                    ×
 *   NAME   Moving Body
 *   Contents     what is inside, Elements with their Input/Computed tags
 *   Section:  [Convert to function]  turns it into a reusable Function
 *   Function: N instances, [+ Place an instance]
 */

import type { EvaluationResult } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { isComputed, nodeName } from "../../describe";
import { childrenOf, type FlowNode } from "../../flow";
import { MonoIcon, ToolkitIcon } from "../../icons";
import { useModel } from "../../ModelContext";
import { Identity, PropSection } from "./parts";

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
  onConvert: (id: string) => void;
  onPlace: (functionId: string) => void;
}

export function SectionProperties({ node, nodes, onClose, onConvert, onPlace }: Props) {
  const { updateNode } = useModel();
  const section = node.data.node;
  if (section.type !== "section") return null;
  const isFunction = section.function === true;
  const members = childrenOf(node.id, nodes);
  const instances = nodes.filter((n) => n.data.node.type === "instance" && n.data.node.of === node.id && !n.data.copy);

  return (
    <>
      <Identity
        eyebrow={isFunction ? "Function" : "Section"}
        icon={<ToolkitIcon name={isFunction ? "functions" : "section"} size={18} />}
        tint="var(--hover)"
        title={section.name}
        onClose={onClose}
      >
        <label className="field prop-field">
          <span className="field-label">Name</span>
          <input
            className="field-input"
            value={section.name}
            onChange={(e) => updateNode(node.id, (n) => (n.type === "section" ? { ...n, name: e.target.value } : n))}
          />
        </label>
      </Identity>

      <PropSection title="Contents" count={members.length}>
        {members.length === 0 ? (
          <p className="prop-muted">{COPY.sectionEmpty}</p>
        ) : (
          <ul className="contents-list">
            {members.map((m) => {
              const d = m.data.node;
              return (
                <li key={m.id}>
                  <span>{nodeName(m)}</span>
                  {d.type === "element" && (
                    <span className={`tag ${isComputed(m) ? "computed" : "input"}`}>
                      {isComputed(m) ? "Computed" : "Input"}
                    </span>
                  )}
                  {d.type === "constant" && <span className="tag constant">Constant</span>}
                </li>
              );
            })}
          </ul>
        )}
      </PropSection>

      {isFunction ? (
        <PropSection title="Instances" count={instances.length}>
          <p className="prop-muted">{COPY.instanceCount(instances.length)}</p>
          <button type="button" className="outline-button brand" onClick={() => onPlace(node.id)}>
            <MonoIcon name="add" size={16} />
            {COPY.placeInstance}
          </button>
        </PropSection>
      ) : (
        <section className="prop-section">
          <button type="button" className="primary-button wide" onClick={() => onConvert(node.id)}>
            Convert to function
          </button>
          <p className="prop-hint flush">{COPY.convertHint}</p>
        </section>
      )}
    </>
  );
}
