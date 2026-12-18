/**
 * Properties of a selected Instance of a Function (Figma: instance).
 *
 *   INSTANCE
 *   [fx] Falling body 1                    ×
 *   NAME   Falling body 1
 *   Function     Falling body          [Go to function]
 *   Values       each value with an Input / Computed switch (decision 0009): an Input is
 *                typed here; a Computed one is worked out from the typed ones. Left alone, a
 *                value switches to Computed by itself once the typed values are enough. × clears
 *                a typed value.
 *   [Detach instance]   an editable copy that no longer follows the Function
 *
 * Its logic can't be changed here: edit the Function, or detach the Instance.
 */

import { type EvaluationResult, fromCopyId } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "../../copy";
import { attributeUnit } from "../../describe";
import { type FlowNode, instanceLabel } from "../../flow";
import { MonoIcon, ToolkitIcon } from "../../icons";
import { useModel } from "../../ModelContext";
import { valueView } from "../../nodes/valueView";
import { Switch } from "../Switch";
import { Identity, PropSection, Row, valueText } from "./parts";

interface Props {
  node: FlowNode;
  nodes: FlowNode[];
  edges: Edge[];
  result: EvaluationResult;
  onClose: () => void;
  onGoToFunction: (id: string) => void;
  onDetach: (id: string) => void;
}

export function InstanceProperties({ node, nodes, edges, result, onClose, onGoToFunction, onDetach }: Props) {
  const { updateNode } = useModel();
  const instance = node.data.node;
  if (instance.type !== "instance") return null;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const fn = byId.get(instance.of);
  const label = instanceLabel(node, byId);
  const copies = nodes.filter((n) => n.data.copy?.instance === node.id && n.data.node.type === "element");

  /** Clear a typed value and let the value switch by itself again. */
  const clear = (key: string) =>
    updateNode(node.id, (n) => {
      if (n.type !== "instance") return n;
      const { [key]: _value, ...values } = n.values ?? {};
      const { [key]: _mode, ...modes } = n.modes ?? {};
      return { ...n, values, modes };
    });
  /** Pin a value to Input (type it here) or Computed (worked out; its typed number is cleared). */
  const setMode = (key: string, mode: "input" | "computed") =>
    updateNode(node.id, (n) => {
      if (n.type !== "instance") return n;
      const { [key]: _value, ...rest } = n.values ?? {};
      return { ...n, values: mode === "computed" ? rest : n.values, modes: { ...n.modes, [key]: mode } };
    });
  /** Type a value for this Instance (an empty box clears it). */
  const type = (key: string, value: number | null) =>
    updateNode(node.id, (n) => {
      if (n.type !== "instance") return n;
      const { [key]: _value, ...rest } = n.values ?? {};
      return { ...n, values: value === null ? rest : { ...rest, [key]: value } };
    });

  return (
    <>
      <Identity
        eyebrow="Instance"
        icon={<ToolkitIcon name="functions" size={18} />}
        tint="var(--hover)"
        title={label}
        onClose={onClose}
      >
        <label className="field prop-field">
          <span className="field-label">Name</span>
          <input
            className="field-input"
            value={instance.name ?? ""}
            placeholder={fn ? (fn.data.node.type === "section" ? fn.data.node.name : "") : ""}
            onChange={(e) =>
              updateNode(node.id, (n) => (n.type === "instance" ? { ...n, name: e.target.value || undefined } : n))
            }
          />
        </label>
      </Identity>

      <PropSection title="Function">
        <Row>
          <div className="prop-box neutral">
            <span className="prop-box-line">
              <ToolkitIcon name="functions" size={18} />
              <span className="prop-box-name small">{fn?.data.node.type === "section" ? fn.data.node.name : "—"}</span>
            </span>
          </div>
        </Row>
        <button type="button" className="outline-button" onClick={() => onGoToFunction(node.id)} disabled={!fn}>
          Go to function
        </button>
      </PropSection>

      <PropSection title="Values">
        {copies.flatMap((copy) => {
          const d = copy.data.node;
          if (d.type !== "element") return [];
          const inner = fromCopyId(copy.id)?.inner ?? copy.id;
          return d.attributes.map((a) => {
            const key = `${inner}.${a.id}`;
            const name = d.attributes.length === 1 ? d.name : `${d.name} ${a.name}`;
            const value = result.values[`${copy.id}.${a.id}`];
            const view = valueView(d, a, byId, value);
            const unit = attributeUnit(copy.id, a.id, nodes, edges);
            const issue = result.errors.find((e) => e.node === copy.id && e.port === a.id);
            return (
              <Row
                key={key}
                slot={
                  a.value !== null && (
                    <button
                      type="button"
                      className="link-toggle"
                      onClick={() => clear(key)}
                      title={COPY.resetValue}
                      aria-label={`${COPY.resetValue}: ${name}`}
                    >
                      <MonoIcon name="close" size={14} />
                    </button>
                  )
                }
              >
                <div className={`prop-box instance-value ${view.kind}`}>
                  <span className="prop-box-line">
                    <span className="prop-box-label">{name}</span>
                    <Switch
                      label={COPY.valueModeLabel(name)}
                      options={[
                        { id: "input", label: "Input" },
                        { id: "computed", label: "Computed" },
                      ]}
                      value={view.kind}
                      onChange={(mode) => setMode(key, mode)}
                    />
                  </span>
                  {view.kind === "input" ? (
                    <label className="instance-value-input">
                      <input
                        className="instance-value-field"
                        type="number"
                        value={view.text}
                        placeholder={view.placeholder}
                        aria-label={`${name} value`}
                        onChange={(e) => type(key, e.target.value === "" ? null : Number(e.target.value))}
                      />
                      {unit && <span className="instance-value-unit">{unit}</span>}
                    </label>
                  ) : (
                    <span className="prop-box-name">{valueText(value, unit)}</span>
                  )}
                  {(issue || view.note) && (
                    <span className={`instance-value-note ${issue ? "error" : ""}`}>{issue?.message ?? view.note}</span>
                  )}
                </div>
              </Row>
            );
          });
        })}
      </PropSection>

      <section className="prop-section">
        <button type="button" className="outline-button" onClick={() => onDetach(node.id)}>
          Detach instance
        </button>
        <p className="prop-hint flush">{COPY.detachHint}</p>
      </section>
    </>
  );
}
