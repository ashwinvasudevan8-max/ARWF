/**
 * The right sidebar: Properties of whatever is selected.
 *
 * - Nothing selected: a hint, and the model's Issues so problems are always readable
 *   in text (WCAG 3.3.1).
 * - One node: the view for its type (Modifier, Element, Constant, Display, Section/Function
 *   or Instance), see properties/.
 * - Several nodes: how many, and a list of them.
 *
 * Connections are live: choose, unlink, relink and add them here (see properties/parts.tsx).
 */
import type { EvaluationResult, Issue } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import type { ReactNode } from "react";
import { COPY } from "../copy";
import { isUnnamed, nodeName } from "../describe";
import type { FlowNode } from "../flow";
import { useModel } from "../ModelContext";
import { ConstantProperties } from "./properties/ConstantProperties";
import { DisplayProperties } from "./properties/DisplayProperties";
import { ElementProperties } from "./properties/ElementProperties";
import { InstanceProperties } from "./properties/InstanceProperties";
import { ModifierProperties } from "./properties/ModifierProperties";
import { SectionProperties } from "./properties/SectionProperties";

interface Props {
  result: EvaluationResult;
  /** The model's own nodes (what can be selected). */
  realNodes: FlowNode[];
  /** Every node and wire, including Instances' copies (for describing connections). */
  nodes: FlowNode[];
  edges: Edge[];
  /** Clear the canvas selection (the × in the header). */
  onDeselect: () => void;
  onConvert: (sectionId: string) => void;
  onPlace: (functionId: string) => void;
  onGoToFunction: (instanceId: string) => void;
  onDetach: (instanceId: string) => void;
}

export function RightPanel(props: Props) {
  const { result, realNodes, nodes, edges, onDeselect } = props;
  const { updateNode } = useModel();
  const selected = realNodes.filter((n) => n.selected);
  const [only] = selected;

  let content: ReactNode;
  if (selected.length === 1 && only) {
    const view = { node: only, nodes, edges, result, onClose: onDeselect };
    const type = only.data.node.type;
    content =
      type === "modifier" ? (
        <ModifierProperties
          key={only.id}
          {...view}
          onRename={(name) => updateNode(only.id, (n) => (n.type === "modifier" ? { ...n, name } : n))}
          onLock={(locked) =>
            updateNode(only.id, (n) => (n.type === "modifier" ? { ...n, locked: locked || undefined } : n))
          }
        />
      ) : type === "element" ? (
        <ElementProperties key={only.id} {...view} />
      ) : type === "constant" ? (
        <ConstantProperties key={only.id} {...view} />
      ) : type === "section" ? (
        <SectionProperties key={only.id} {...view} onConvert={props.onConvert} onPlace={props.onPlace} />
      ) : type === "instance" ? (
        <InstanceProperties key={only.id} {...view} onGoToFunction={props.onGoToFunction} onDetach={props.onDetach} />
      ) : (
        <DisplayProperties key={only.id} {...view} />
      );
  } else if (selected.length > 1) {
    content = (
      <section className="prop-section identity">
        <p className="prop-eyebrow">Selection</p>
        <h2 className="prop-title">{COPY.severalSelected(selected.length)}</h2>
        <ul className="selection-list">
          {selected.map((n) => (
            <li key={n.id} className={isUnnamed(n) ? "unnamed" : ""}>
              {nodeName(n)}
            </li>
          ))}
        </ul>
      </section>
    );
  } else {
    content = <Overview result={result} nodes={nodes} />;
  }

  return (
    <aside className="sidebar sidebar-right" aria-label="Properties">
      <div className="properties">{content}</div>
    </aside>
  );
}

/** Nothing selected: the hint and the model's Issues. */
function Overview({ result, nodes }: { result: EvaluationResult; nodes: FlowNode[] }) {
  const issues = [
    ...result.errors.map((i) => ({ ...i, level: "error" as const })),
    ...result.warnings.map((i) => ({ ...i, level: "warning" as const })),
  ];
  const labelFor = (issue: Issue) => {
    const node = nodes.find((n) => n.id === issue.node);
    return node ? nodeName(node) : issue.node;
  };

  return (
    <>
      <section className="prop-section">
        <p className="prop-eyebrow">Properties</p>
        <p className="muted-text">{COPY.propertiesEmpty}</p>
      </section>
      <section className="prop-section">
        <h3 className="prop-section-title">
          <span>Issues</span>
          {issues.length > 0 && <span className="count-badge">{issues.length}</span>}
        </h3>
        {issues.length === 0 ? (
          <p className="muted-text">{COPY.noIssues}</p>
        ) : (
          <ul className="issue-list">
            {issues.map((issue) => (
              <li key={`${issue.level}-${issue.node}-${issue.port}-${issue.message}`} className={issue.level}>
                <span className="issue-node">{labelFor(issue)}</span>
                <span>{issue.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
