/**
 * Words and labels the interface shows for the model, worked out from the nodes and wires.
 *
 * Used by the canvas cards and the side panels so they always describe things the same way:
 * - nodeName:        what a node is called (an unnamed Modifier shows its kind)
 * - isComputed:      whether an Element's value is Computed (left empty for the model to solve)
 * - equationFor:     a Modifier's equation in words, e.g. "Distance ÷ Time"
 * - unitFor:         the unit a Modifier's, Display's or Constant's value is shown in, e.g. "km/h"
 * - attributeUnit:   an Attribute's unit, typed or carried in through its wires
 * - wireKind:        whether a wire carries an Input, Computed or Constant value (sets its colour)
 *
 * Nothing here changes the model; it only reads it.
 */
import {
  CONSTANT_PORT,
  DISPLAY_PORT,
  MODIFIER_PORTS,
  type ModifierKind,
  OUTPUT_PORT,
  type PortRef,
} from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import { COPY } from "./copy";
import { collapsedOwner, type FlowNode, fromProxy, portOf } from "./flow";
import { divideUnits, multiplyUnits } from "./units";

export const KIND_LABEL: Record<ModifierKind, string> = {
  divide: "Divide",
  multiply: "Multiply",
  add: "Add",
  subtract: "Subtract",
};

export const KIND_SYMBOL: Record<ModifierKind, string> = { divide: "÷", multiply: "×", add: "+", subtract: "−" };

/**
 * The name shown for a node. A Modifier shows its name, or else its kind; an Instance its
 * name, or else "Instance". A copy inside an Instance is named after the Instance too, e.g.
 * "Falling body 1 Time", so lists can tell copies of the same Element apart.
 */
export function nodeName(node: FlowNode): string {
  const n = node.data.node;
  const own =
    n.type === "modifier" ? n.name || KIND_LABEL[n.kind] : n.type === "instance" ? n.name || "Instance" : n.name;
  return node.data.copy ? `${node.data.copy.label} ${own}` : own;
}

/**
 * Everything the global search looks at for a node: its name, what it is ("Element",
 * "Divide", "Constant"…) and any units, so "divide" or "km" find nodes too.
 */
export function searchText(node: FlowNode): string {
  const n = node.data.node;
  const parts = [nodeName(node), TYPE_LABEL[n.type]];
  if (n.type === "modifier") parts.push(KIND_LABEL[n.kind]);
  if (n.type === "element") parts.push(...n.attributes.flatMap((a) => [a.name, a.unit ?? ""]));
  if (n.type === "constant") parts.push(n.unit ?? "");
  if (n.type === "section" && n.function) parts.push("Function");
  return parts.join(" ");
}

/**
 * A new name: `base` plus the next free number among nodes already called "base N"
 * ("Section 1", "Falling body 2").
 */
export function defaultName(base: string, nodes: FlowNode[]): string {
  const pattern = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} (\\d+)$`);
  const taken = new Set(
    nodes.flatMap((n) => {
      const name = "name" in n.data.node ? n.data.node.name : undefined;
      const match = name?.match(pattern);
      return match ? [Number(match[1])] : [];
    }),
  );
  let number = 1;
  while (taken.has(number)) number += 1;
  return `${base} ${number}`;
}

/**
 * The name a new Modifier gets: its kind's word plus the next free number, like Figma's
 * "Frame 1", "Frame 2" (e.g. "Multiplier 1"). Numbers already taken by Modifiers of that
 * kind are skipped, so renaming or deleting one never causes a clash.
 */
export function defaultModifierName(kind: ModifierKind, nodes: FlowNode[]): string {
  const word = COPY.modifierNames[kind];
  const taken = new Set(
    nodes.flatMap((n) => {
      const m = n.data.node;
      const match = m.type === "modifier" && m.name?.match(new RegExp(`^${word} (\\d+)$`));
      return match ? [Number(match[1])] : [];
    }),
  );
  let number = 1;
  while (taken.has(number)) number += 1;
  return `${word} ${number}`;
}

/** True for a Modifier that has no name yet (Layers shows its kind in grey). */
export const isUnnamed = (node: FlowNode) => node.data.node.type === "modifier" && !node.data.node.name;

/**
 * An Element is Computed when its value is left empty for the engine to work out. Inside a
 * Function a hint counts as given (decision 0009).
 */
export function isComputed(node: FlowNode) {
  const n = node.data.node;
  return (
    n.type === "element" &&
    n.attributes.length > 0 &&
    n.attributes.every((a) => a.value === null && a.hint === undefined)
  );
}

/** Where a wire really starts: a row on a collapsed card stands for a child Element's Attribute. */
function sourceOf(edge: Edge) {
  const port = portOf(edge.sourceHandle);
  return fromProxy(port) ?? { node: edge.source, port };
}

/** The Attribute a wire starts from, when it starts at an Element. */
function sourceAttribute(edge: Edge, byId: Map<string, FlowNode>) {
  const { node, port } = sourceOf(edge);
  const source = byId.get(node)?.data.node;
  if (source?.type !== "element") return undefined;
  const attribute = source.attributes.find((a) => a.id === port);
  return attribute && { element: source, attribute };
}

/** A short name for what is wired in: the Element's name (or its Attribute's, when it has several). */
function wiredName(edge: Edge, byId: Map<string, FlowNode>): string {
  const found = sourceAttribute(edge, byId);
  if (found) return found.element.attributes.length === 1 ? found.element.name : found.attribute.name;
  const source = byId.get(sourceOf(edge).node);
  return source ? nodeName(source) : "?";
}

/**
 * A Modifier's equation in words, built from what is wired into it, e.g. "Distance ÷ Time".
 * An input with nothing wired in shows its port letter (N, D…) or "?" so gaps are visible.
 */
export function equationFor(id: string, kind: ModifierKind, nodes: FlowNode[], edges: Edge[]): string {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const into = (port: string) => edges.filter((e) => e.target === id && portOf(e.targetHandle) === port);
  const names = (port: string, blank: string) => {
    const wired = into(port).map((e) => wiredName(e, byId));
    return wired.length > 0 ? wired : [blank];
  };
  const symbol = ` ${KIND_SYMBOL[kind]} `;
  const ports = MODIFIER_PORTS[kind];
  if (kind === "subtract") {
    const minus = into("n").map((e) => wiredName(e, byId));
    return [names("p", "P").join(" + "), ...minus].join(symbol);
  }
  return ports.flatMap((p) => names(p.id, p.label || "?")).join(symbol);
}

/**
 * The unit of an Element's Attribute: the one typed in its UNIT box, or else the unit of
 * whatever is wired into it (Ashwin, 2026-10-18: a Computed value brings its unit along).
 * `seen` stops the search going round a loop such as Distance → Velocity → Distance.
 */
export function attributeUnit(
  nodeId: string,
  attributeId: string,
  nodes: FlowNode[],
  edges: Edge[],
  seen: Set<string> = new Set(),
): string | undefined {
  const key = `${nodeId}.${attributeId}`;
  if (seen.has(key)) return undefined;
  seen.add(key);
  const n = nodes.find((m) => m.id === nodeId)?.data.node;
  if (n?.type !== "element") return undefined;
  const typed = n.attributes.find((a) => a.id === attributeId)?.unit;
  if (typed) return typed;
  for (const wire of edges.filter((e) => e.target === nodeId && portOf(e.targetHandle) === attributeId)) {
    const unit = sourceUnit(wire, nodes, edges, seen);
    if (unit) return unit;
  }
  return undefined;
}

/** The unit carried by a wire, from whatever it starts at. */
function sourceUnit(wire: Edge, nodes: FlowNode[], edges: Edge[], seen: Set<string>): string | undefined {
  const from = sourceOf(wire);
  const n = nodes.find((m) => m.id === from.node)?.data.node;
  if (n?.type === "element") return attributeUnit(from.node, from.port, nodes, edges, seen);
  return unitFor(from.node, nodes, edges, seen);
}

/**
 * The unit to show next to a computed value:
 * - a Constant: its own unit;
 * - a Display: the unit of whatever is wired into it;
 * - a Modifier: worked out from its inputs (km ÷ h = km/h, km/h × h = km, km + km = km);
 *   if an input's unit isn't known, the unit of the Element its result feeds.
 * Inputs whose units cancel out (km ÷ km) give no unit.
 */
export function unitFor(
  id: string,
  nodes: FlowNode[],
  edges: Edge[],
  seen: Set<string> = new Set(),
): string | undefined {
  if (seen.has(id)) return undefined;
  seen.add(id);
  const node = nodes.find((n) => n.id === id)?.data.node;
  // A Constant with no unit is a plain number ("" = no unit), so km ÷ 2 stays km.
  if (node?.type === "constant") return node.unit ?? "";
  if (node?.type === "display") {
    const wire = edges.find((e) => e.target === id && portOf(e.targetHandle) === DISPLAY_PORT);
    return wire ? sourceUnit(wire, nodes, edges, seen) : undefined;
  }
  if (node?.type !== "modifier") return undefined;

  const fromInputs = combinedUnit(node.kind, id, nodes, edges, seen);
  if (fromInputs !== undefined) return fromInputs === "" ? undefined : fromInputs;

  for (const wire of edges.filter((e) => e.source === id && portOf(e.sourceHandle) === OUTPUT_PORT)) {
    const target = nodes.find((n) => n.id === wire.target)?.data.node;
    if (target?.type !== "element") continue;
    const unit = attributeUnit(wire.target, portOf(wire.targetHandle), nodes, edges, seen);
    if (unit) return unit;
  }
  return undefined;
}

/**
 * A Modifier's unit from the units of its inputs, or undefined when any input's unit is
 * unknown (or Add/Subtract inputs disagree). "" means the units cancelled out.
 */
function combinedUnit(
  kind: ModifierKind,
  id: string,
  nodes: FlowNode[],
  edges: Edge[],
  seen: Set<string>,
): string | undefined {
  const unitsInto = (port: string) =>
    edges
      .filter((e) => e.target === id && portOf(e.targetHandle) === port)
      // Each input searches on its own, so one branch's search doesn't block another's.
      .map((e) => sourceUnit(e, nodes, edges, new Set(seen)));
  // "" is a known "no unit" (a plain number); undefined means the unit isn't known.
  const known = (units: (string | undefined)[]): units is string[] =>
    units.length > 0 && units.every((u) => u !== undefined);

  if (kind === "divide") {
    // N and D take one wire each.
    const [n] = unitsInto("n");
    const [d] = unitsInto("d");
    return n !== undefined && d !== undefined ? divideUnits(n, d) : undefined;
  }
  if (kind === "multiply") {
    const all = [...unitsInto("a"), ...unitsInto("b")];
    return all.length === 2 && known(all) ? multiplyUnits(all) : undefined;
  }
  // Add and Subtract: only when every input has the same unit.
  const all = kind === "add" ? unitsInto("in") : [...unitsInto("p"), ...unitsInto("n")];
  return known(all) && all.every((u) => u === all[0]) ? all[0] : undefined;
}

/** Typed by you (green), solved by the model (violet) or a fixed Constant (grey). */
export type ValueKind = "input" | "computed" | "constant";

/** What a wire carries, which sets its colour. */
export function wireKind(edge: Edge, byId: Map<string, FlowNode>): ValueKind {
  if (byId.get(sourceOf(edge).node)?.data.node.type === "constant") return "constant";
  const found = sourceAttribute(edge, byId);
  return found && (found.attribute.value !== null || found.attribute.hint !== undefined) ? "input" : "computed";
}

/** The value a wire carries with its unit, e.g. "120 km" (for wire labels), or undefined. */
export function wireValue(
  edge: Edge,
  nodes: FlowNode[],
  edges: Edge[],
  values: Record<string, number>,
): string | undefined {
  const from = sourceOf(edge);
  const value = values[`${from.node}.${from.port}`];
  if (value === undefined) return undefined;
  const source = nodes.find((n) => n.id === from.node)?.data.node;
  const unit =
    source?.type === "element" ? attributeUnit(from.node, from.port, nodes, edges) : unitFor(from.node, nodes, edges);
  const shown = String(Number(value.toFixed(4)));
  return unit ? `${shown} ${unit}` : shown;
}

/** One end of a wire, described for the Properties panel. */
export interface Connection {
  /** The wire itself, so Properties can unlink or replace it. */
  edgeId: string;
  /** The port at the other end of the wire (a real port, never a collapsed-card row). */
  ref: PortRef;
  /** The node at the other end of the wire. */
  node: FlowNode;
  /** What to call it, e.g. "Distance" or "Average speed". */
  name: string;
  /** "Element", "Modifier" or "Display". */
  type: string;
  /** The value carried, if the model could work it out. */
  value: number | undefined;
  unit: string | undefined;
  /** Whether the value is typed (Input), solved (Computed) or fixed (Constant). Sets the box colour. */
  kind: ValueKind;
}

const TYPE_LABEL = {
  element: "Element",
  modifier: "Modifier",
  display: "Display",
  constant: "Constant",
  section: "Section",
  instance: "Instance",
} as const;

/** Everything wired into one input port of a node. */
export function sourcesInto(
  id: string,
  port: string,
  nodes: FlowNode[],
  edges: Edge[],
  values: Record<string, number>,
): Connection[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return edges
    .filter((e) => e.target === id && portOf(e.targetHandle) === port)
    .flatMap((e) => {
      const from = sourceOf(e);
      const node = byId.get(from.node);
      if (!node) return [];
      const found = sourceAttribute(e, byId);
      return [
        {
          edgeId: e.id,
          ref: from,
          node,
          name: wiredName(e, byId),
          type: TYPE_LABEL[node.data.node.type],
          value: values[`${from.node}.${from.port}`],
          unit: found ? attributeUnit(from.node, from.port, nodes, edges) : unitFor(from.node, nodes, edges),
          kind: wireKind(e, byId),
        },
      ];
    });
}

/** Everything one output port of a node is wired to. */
export function destinationsOf(
  id: string,
  port: string,
  nodes: FlowNode[],
  edges: Edge[],
  values: Record<string, number>,
): Connection[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return edges
    .filter((e) => e.source === id && portOf(e.sourceHandle) === port)
    .flatMap((e) => {
      const node = byId.get(e.target);
      if (!node) return [];
      const n = node.data.node;
      const targetPort = portOf(e.targetHandle);
      const attribute = n.type === "element" ? n.attributes.find((a) => a.id === targetPort) : undefined;
      const name =
        n.type === "element" && attribute && n.attributes.length > 1 ? `${n.name} ${attribute.name}` : nodeName(node);
      return [
        {
          edgeId: e.id,
          ref: { node: e.target, port: targetPort },
          node,
          name,
          type: TYPE_LABEL[n.type],
          value: values[`${e.target}.${n.type === "modifier" ? OUTPUT_PORT : targetPort}`],
          unit: attribute ? attributeUnit(e.target, targetPort, nodes, edges) : unitFor(e.target, nodes, edges),
          kind: attribute && attribute.value !== null ? "input" : "computed",
        },
      ];
    });
}

/** One choice in the connection search list (Figma: "Properties · Connection search open"). */
export interface ConnectionOption {
  /** Unique within the list. */
  key: string;
  group: "Elements" | "Constants" | "Modifiers" | "Functions" | "Displays";
  name: string;
  /** The grey line under the name: the value, a port name, or "Time output". */
  detail: string;
  /** The port this choice connects to (the output for a source, the input for a destination). */
  ref: PortRef;
  node: FlowNode;
}

const valueLine = (value: number | undefined, unit: string | undefined) =>
  value === undefined ? "" : unit ? `${Number(value.toFixed(4))} ${unit}` : String(Number(value.toFixed(4)));

/**
 * What can be wired into an input of `id` ("source") or what an output of `id` can be wired
 * to ("destination"). Never the node itself. Elements inside a collapsed group are listed
 * under Functions with the group's name ("Moving Body", "Time output"), because only the
 * group's card is on the canvas; when the group is expanded they are ordinary Elements.
 * Displays can only be destinations.
 */
export function connectionOptions(
  direction: "source" | "destination",
  id: string,
  nodes: FlowNode[],
  edges: Edge[],
  values: Record<string, number>,
): ConnectionOption[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const options: ConnectionOption[] = [];
  for (const node of nodes) {
    if (node.id === id) continue;
    const n = node.data.node;
    // A copy inside an Instance is listed under Functions with the Instance's name.
    if (node.data.copy) {
      if (n.type !== "element") continue;
      for (const attribute of n.attributes) {
        const label = n.attributes.length === 1 ? n.name : `${n.name} ${attribute.name}`;
        options.push({
          key: `${node.id}.${attribute.id}`,
          group: "Functions",
          name: node.data.copy.label,
          detail: `${label} ${direction === "source" ? "output" : "input"}`,
          ref: { node: node.id, port: attribute.id },
          node,
        });
      }
      continue;
    }
    if (n.type === "element") {
      const owner = collapsedOwner(node, byId);
      for (const attribute of n.attributes) {
        const label = n.attributes.length === 1 ? n.name : `${n.name} ${attribute.name}`;
        options.push({
          key: `${node.id}.${attribute.id}`,
          group: owner ? "Functions" : "Elements",
          name: owner ? nodeName(owner) : label,
          detail: owner
            ? `${label} ${direction === "source" ? "output" : "input"}`
            : valueLine(values[`${node.id}.${attribute.id}`], attributeUnit(node.id, attribute.id, nodes, edges)),
          ref: { node: node.id, port: attribute.id },
          node,
        });
      }
    } else if (n.type === "constant") {
      if (direction === "source") {
        options.push({
          key: `${node.id}.${CONSTANT_PORT}`,
          group: "Constants",
          name: n.name,
          detail: valueLine(n.value, n.unit),
          ref: { node: node.id, port: CONSTANT_PORT },
          node,
        });
      }
    } else if (n.type === "modifier") {
      if (direction === "source") {
        options.push({
          key: `${node.id}.${OUTPUT_PORT}`,
          group: "Modifiers",
          name: nodeName(node),
          detail: valueLine(values[`${node.id}.${OUTPUT_PORT}`], unitFor(node.id, nodes, edges)),
          ref: { node: node.id, port: OUTPUT_PORT },
          node,
        });
      } else {
        for (const port of MODIFIER_PORTS[n.kind]) {
          options.push({
            key: `${node.id}.${port.id}`,
            group: "Modifiers",
            name: nodeName(node),
            detail: port.name.charAt(0).toUpperCase() + port.name.slice(1),
            ref: { node: node.id, port: port.id },
            node,
          });
        }
      }
    } else if (n.type === "display" && direction === "destination") {
      options.push({
        key: `${node.id}.${DISPLAY_PORT}`,
        group: "Displays",
        name: n.name,
        detail: "Display",
        ref: { node: node.id, port: DISPLAY_PORT },
        node,
      });
    }
  }
  return options;
}
