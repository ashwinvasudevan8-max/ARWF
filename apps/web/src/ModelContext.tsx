/**
 * Shares the model's live state with every card on the canvas: the solved values,
 * the nodes and wires, and the actions cards can take (edit a node, collapse a group).
 */
import type { EvaluationResult, Issue, ModelNode, PortRef } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { createContext, useContext } from "react";
import type { FlowNode } from "./flow";

export interface ModelContextValue {
  result: EvaluationResult;
  /** Every model node and wire (not only the ones drawn), so cards can describe their connections. */
  nodes: FlowNode[];
  edges: Edge[];
  /** Replace a node's model data. */
  updateNode: (id: string, update: (node: ModelNode) => ModelNode) => void;
  /** Collapse a compound Element into its card, or expand it into separate nodes. */
  toggleCollapse: (id: string) => void;
  /**
   * Draw a wire from an output to an input. `replace` removes that wire first (choosing a
   * different connection in Properties). Inputs that take one wire drop their old one.
   * Nothing happens if either end is a locked Modifier.
   */
  addWire: (from: PortRef, to: PortRef, replace?: string) => void;
  /** Remove a wire (unlinking in Properties). Nothing happens if it touches a locked Modifier. */
  removeWire: (id: string) => void;
}

export const ModelContext = createContext<ModelContextValue | null>(null);

export function useModel() {
  const value = useContext(ModelContext);
  if (!value) throw new Error("useModel must be used inside ModelContext");
  return value;
}

/** The worked-out value and any issues for one port. */
export function usePort(node: string, port: string) {
  const { result } = useModel();
  const match = (i: Issue) => i.node === node && i.port === port;
  return {
    value: result.values[`${node}.${port}`],
    error: result.errors.find(match),
    warning: result.warnings.find(match),
  };
}

export const format = (value: number | undefined) => (value === undefined ? "—" : String(Number(value.toFixed(4))));
