import {
  copyId,
  expandInstances,
  FORMAT_VERSION,
  fromCopyId,
  type Model,
  type ModelNode,
  type PortRef,
} from "@arwf/engine";
import type { Edge, Node } from "@xyflow/react";

/**
 * The canvas works on React Flow nodes and edges; the model file is always rebuilt from
 * them with `toModel`, so it stays the single format we save.
 *
 * Sections (Figma: Section) are boxes with a fixed size. A node belongs to a Section by
 * naming it as its `parent`; dragging a node in or out of the box changes that. Moving a
 * Section moves what is inside it.
 *
 * A Section can be converted to a Function (Figma: main component). A Function can be
 * collapsed (f(x)) into one card with a row per Element inside; wires to its members are
 * then drawn to those rows.
 *
 * Instances (Figma: instances) are copies of a Function. The engine works them out by
 * copying the Function's nodes (ids "instance~node"); the canvas uses the same copies, so
 * cards, Properties and connection lists can describe an Instance's values like any node.
 * Copies are never saved: a wire you draw to a copy is stored on the Instance's port
 * "node/attribute".
 */

type Unpositioned<T> = T extends unknown ? Omit<T, "position"> : never;

/** The model node minus its position, which React Flow keeps on the canvas node. */
export type NodeData = {
  node: Unpositioned<ModelNode>;
  /** Set on the copies inside an Instance: which Instance, and what to call it. */
  copy?: { instance: string; label: string };
};
export type FlowNode = Node<NodeData, ModelNode["type"]>;

export interface ModelInfo {
  id: string;
  name: string;
  description?: string;
}

/** Handle ids carry the direction so an Attribute can have an input and an output of the same name. */
export const inHandle = (port: string) => `in:${port}`;
export const outHandle = (port: string) => `out:${port}`;
export const portOf = (handle: string | null | undefined) => (handle ?? "").replace(/^(in|out):/, "");

/**
 * A row on a collapsed Function or an Instance stands for an Attribute of an Element inside
 * it; the row's port is written `element/attribute`.
 */
export const proxyPort = (child: string, attribute: string) => `${child}/${attribute}`;
export function fromProxy(port: string): { node: string; port: string } | undefined {
  const at = port.indexOf("/");
  return at > 0 ? { node: port.slice(0, at), port: port.slice(at + 1) } : undefined;
}

export function fromModel(model: Model): { info: ModelInfo; nodes: FlowNode[]; edges: Edge[] } {
  const nodes: FlowNode[] = model.nodes.map(({ position, ...node }) => ({
    id: node.id,
    type: node.type,
    position,
    data: { node },
  }));
  return {
    info: { id: model.id, name: model.name, description: model.description },
    nodes,
    edges: linksToEdges(model),
  };
}

const linksToEdges = (model: Model): Edge[] =>
  model.links.map((link) => ({
    id: link.id,
    source: link.from.node,
    sourceHandle: outHandle(link.from.port),
    target: link.to.node,
    targetHandle: inHandle(link.to.port),
  }));

export function toModel(info: ModelInfo, nodes: FlowNode[], edges: Edge[]): Model {
  return {
    arwf: FORMAT_VERSION,
    ...info,
    nodes: nodes
      .filter((n) => !n.data.copy)
      .map((n) => ({ ...n.data.node, position: { x: n.position.x, y: n.position.y } }) as ModelNode),
    links: edges.map((e) => ({
      id: e.id,
      from: { node: e.source, port: portOf(e.sourceHandle) },
      to: { node: e.target, port: portOf(e.targetHandle) },
    })),
  };
}

// ---------- Sections and Functions ----------

export const childrenOf = (id: string, nodes: FlowNode[]) => nodes.filter((n) => n.data.node.parent === id);

export const isSection = (node: FlowNode | undefined) => node?.data.node.type === "section";

export const isFunction = (node: FlowNode | undefined) =>
  node?.data.node.type === "section" && node.data.node.function === true;

const isCollapsedFunction = (node: FlowNode | undefined) =>
  node?.data.node.type === "section" && node.data.node.function === true && node.data.node.collapsed === true;

/** The collapsed Function containing this node, if any (its members are hidden behind its card). */
export function collapsedOwner(node: FlowNode, byId: Map<string, FlowNode>): FlowNode | undefined {
  const parent = node.data.node.parent ? byId.get(node.data.node.parent) : undefined;
  return isCollapsedFunction(parent) ? parent : undefined;
}

/** Hidden: inside a collapsed Function. */
export const isHidden = (node: FlowNode, byId: Map<string, FlowNode>) => collapsedOwner(node, byId) !== undefined;

/** A Section's box on the canvas. */
export function sectionBox(section: FlowNode) {
  const n = section.data.node;
  const size = n.type === "section" ? n.size : { width: 0, height: 0 };
  return {
    left: section.position.x,
    top: section.position.y,
    right: section.position.x + size.width,
    bottom: section.position.y + size.height,
  };
}

/** The Section under a point (for dragging nodes in and out). Collapsed Functions don't count. */
export function sectionAt(point: { x: number; y: number }, nodes: FlowNode[], except?: string): FlowNode | undefined {
  return nodes.find((n) => {
    if (n.id === except || !isSection(n) || isCollapsedFunction(n) || n.data.copy) return false;
    const box = sectionBox(n);
    return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
  });
}

/**
 * Wires as drawn: a wire to a node inside a collapsed Function is re-attached to that
 * Function's row for the same Attribute; wires entirely inside it are hidden.
 */
export function visibleEdges(edges: Edge[], nodes: FlowNode[]): Edge[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shown: Edge[] = [];
  for (const edge of edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) continue;
    const sourceOwner = collapsedOwner(source, byId);
    const targetOwner = collapsedOwner(target, byId);
    if (sourceOwner && sourceOwner === targetOwner) continue;

    const ends = [
      { node: source, owner: sourceOwner, handle: edge.sourceHandle, make: outHandle },
      { node: target, owner: targetOwner, handle: edge.targetHandle, make: inHandle },
    ];
    // Only Element Attributes have rows on a collapsed card.
    if (ends.some((end) => end.owner && end.node.data.node.type !== "element")) continue;

    const [from, to] = ends.map((end) =>
      end.owner
        ? { node: end.owner.id, handle: end.make(proxyPort(end.node.id, portOf(end.handle))) }
        : { node: end.node.id, handle: end.handle },
    );
    if (!from || !to) continue;
    shown.push(
      from.node === edge.source && to.node === edge.target
        ? edge
        : { ...edge, source: from.node, sourceHandle: from.handle, target: to.node, targetHandle: to.handle },
    );
  }
  return shown;
}

// ---------- Instances ----------

/** What an Instance is called: its own name, or its Function's. */
export function instanceLabel(instance: FlowNode, byId: Map<string, FlowNode>) {
  const n = instance.data.node;
  if (n.type !== "instance") return "";
  const fn = byId.get(n.of)?.data.node;
  return n.name || (fn?.type === "section" ? fn.name : "Instance");
}

/**
 * The model's nodes and wires with every Instance's copies added (from the engine's own
 * expansion). Wires to an Instance's ports are moved onto the copies, the same way the
 * engine solves them. Real nodes are unchanged, so Layers and selection still use them.
 */
export function withCopies(info: ModelInfo, nodes: FlowNode[], edges: Edge[]): { nodes: FlowNode[]; edges: Edge[] } {
  if (!nodes.some((n) => n.data.node.type === "instance")) return { nodes, edges };
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const expanded = expandInstances(toModel(info, nodes, edges)).model;
  const copies: FlowNode[] = expanded.nodes.flatMap(({ position, ...node }) => {
    const from = fromCopyId(node.id);
    const instance = from && byId.get(from.instance);
    if (!from || !instance) return [];
    return [
      {
        id: node.id,
        type: node.type,
        position,
        data: { node, copy: { instance: from.instance, label: instanceLabel(instance, byId) } },
      },
    ];
  });
  return { nodes: [...nodes, ...copies], edges: linksToEdges(expanded) };
}

/** A port on a copy, written back as the Instance's own port (how wires to Instances are saved). */
export function toRealRef(ref: PortRef): PortRef {
  const from = fromCopyId(ref.node);
  return from ? { node: from.instance, port: proxyPort(from.inner, ref.port) } : ref;
}

export { copyId, fromCopyId };
