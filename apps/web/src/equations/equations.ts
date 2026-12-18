/**
 * Turns the model into equations for the Equations view (Figma "Equations · Page view (v2,
 * text)" 50:11286 and "Flow view" 50:11348).
 *
 * The model is grouped the way it is drawn: one group per Section or Function, one per
 * Instance, and one for everything outside a Section. Each group has:
 *
 *   Given    the values you typed (Inputs) and the Constants, e.g. "Time = 2 s"
 *   Steps    one per Modifier, in the order the model works them out, e.g.
 *            "Velocity = g × Time = 9.81 m/s² × 2 s = 19.62 m/s"
 *   Checks   Modifiers whose result only feeds values you typed (such as the loop in
 *            Moving body): they check your numbers rather than work anything out
 *
 * A step is called after the Element its Modifier feeds; if it feeds none, it keeps the
 * Modifier's own name ("Multiplier 2"). Displays only show results, so they are left out.
 *
 * Nothing here changes the model; it only reads it.
 */
import { type EvaluationResult, MODIFIER_PORTS, OUTPUT_PORT } from "@arwf/engine";
import type { Edge } from "@xyflow/react";
import {
  attributeUnit,
  destinationsOf,
  KIND_SYMBOL,
  nodeName,
  sourcesInto,
  unitFor,
  type ValueKind,
} from "../describe";
import { type FlowNode, instanceLabel, portOf } from "../flow";
import { functionOf } from "../nodes/valueView";

/** A name or value in an equation, coloured by what it is. */
export interface Term {
  name: string;
  kind: ValueKind;
  value: number | undefined;
  unit: string | undefined;
  /** The node this name stands for, so clicking it can reveal it in Layers. */
  node?: string;
}

/** One "Given" line: a typed value or a Constant. */
export interface Given {
  key: string;
  /** The node and Attribute to change when the number is edited (copies: the copy's id). */
  node: string;
  attribute: string;
  name: string;
  value: number;
  unit: string | undefined;
  kind: "input" | "constant";
  /** Instances only: the Instance's name, so screen readers can tell its boxes apart. */
  group?: string;
}

/** One step: a Modifier written out as an equation. */
export interface Step {
  /** The Modifier's id. */
  id: string;
  /** What the step works out, e.g. "Velocity". */
  name: Term;
  /** The Modifier's own name, e.g. "Multiplier 1". */
  modifier: string;
  /** The inputs, each with the sign written before it (none before the first). */
  parts: { op: string | undefined; term: Term }[];
  result: Term;
  /** Why the step could not be worked out, if it couldn't. */
  error: string | undefined;
  /** Checks only: why the typed value disagrees, if it does. */
  warning: string | undefined;
  /** 1 for a step that only needs given values, 2 for one that needs a step-1 result… */
  depth: number;
}

export interface EquationGroup {
  id: string;
  title: string;
  type: "model" | "section" | "function" | "instance";
  /** Instances: the name of the Function they copy. */
  of?: string;
  givens: Given[];
  steps: Step[];
  checks: Step[];
  /** Instances: the values worked out for this copy (shown without steps until asked). */
  results: Term[];
}

/**
 * Every group of equations in the model. `nodes` and `edges` include Instance copies
 * (ModelContext gives them that way); `result` is the engine's solution.
 */
export function buildEquations(
  modelName: string,
  allNodes: FlowNode[],
  edges: Edge[],
  result: EvaluationResult,
): EquationGroup[] {
  // Inside a Function the numbers are hints (decision 0009); written out, they read as the
  // Function's given values, previewing the formula the same way the canvas does.
  const original = new Map(allNodes.map((n) => [n.id, n]));
  const nodes = allNodes.map((n) => {
    const d = n.data.node;
    if (d.type !== "element" || !functionOf(d, original)) return n;
    return {
      ...n,
      data: {
        ...n.data,
        node: { ...d, attributes: d.attributes.map((a) => ({ ...a, value: a.value ?? a.hint ?? null })) },
      },
    };
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const modifiers = nodes.filter((n) => n.data.node.type === "modifier");
  // Inside an Instance's group every name is that Instance's, so drop the "Falling body 1 " prefix.
  const labels = [...new Set(nodes.flatMap((n) => (n.data.copy ? [`${n.data.copy.label} `] : [])))];
  const bare = (name: string) => {
    const prefix = labels.find((l) => name.startsWith(l));
    return prefix ? name.slice(prefix.length) : name;
  };
  const typed = (node: string, attribute: string) => {
    const n = byId.get(node)?.data.node;
    return n?.type === "element" && n.attributes.find((a) => a.id === attribute)?.value != null;
  };

  // What each Modifier's step is called, and whether it only checks typed values.
  const stepName = new Map<string, Term>();
  const isCheck = new Set<string>();
  for (const m of modifiers) {
    const out = destinationsOf(m.id, OUTPUT_PORT, nodes, edges, result.values);
    const element = out.find((d) => d.type === "Element" && !typed(d.ref.node, d.ref.port));
    // Displays only show results, so they never name a step (Ashwin, 2026-10-18).
    const checked = out.find((d) => d.type === "Element");
    const named = element ?? checked;
    if (!element && checked) isCheck.add(m.id);
    const own = nodeName(m);
    stepName.set(m.id, {
      name: bare(named ? named.name : own),
      kind: isCheck.has(m.id) ? "input" : "computed",
      value: result.values[`${m.id}.${OUTPUT_PORT}`],
      unit: unitFor(m.id, nodes, edges),
      node: named ? named.ref.node : m.id,
    });
  }

  // How many steps come before each Modifier (a step sits one after the last step it needs).
  const depths = new Map<string, number>();
  const depthOf = (id: string, stack: Set<string>): number => {
    const known = depths.get(id);
    if (known !== undefined) return known;
    if (stack.has(id)) return 0;
    stack.add(id);
    const n = byId.get(id)?.data.node;
    let depth = 0;
    if (n?.type === "modifier") {
      for (const port of MODIFIER_PORTS[n.kind]) {
        for (const source of sourcesInto(id, port.id, nodes, edges, result.values)) {
          depth = Math.max(depth, sourceDepth(source.ref.node, source.ref.port, stack));
        }
      }
      depth += 1;
    }
    stack.delete(id);
    depths.set(id, depth);
    return depth;
  };
  // A typed value or Constant is "given" (0); a Computed Element counts as the step that feeds it.
  const sourceDepth = (node: string, port: string, stack: Set<string>): number => {
    const n = byId.get(node)?.data.node;
    if (n?.type === "modifier") return depthOf(node, stack);
    if (n?.type !== "element" || typed(node, port)) return 0;
    const feeder = edges.find((e) => e.target === node && portOf(e.targetHandle) === port);
    return feeder ? depthOf(feeder.source, stack) : 0;
  };

  const issue = (list: { node: string; port?: string; message: string }[], node: string, port?: string) =>
    list.find((i) => i.node === node && (port === undefined || i.port === port))?.message;

  const stepFor = (m: FlowNode): Step => {
    const n = m.data.node;
    if (n.type !== "modifier") throw new Error("not a Modifier");
    const symbol = KIND_SYMBOL[n.kind];
    const termsInto = (port: string): Term[] =>
      sourcesInto(m.id, port, nodes, edges, result.values).map((s) => ({
        name: s.node.data.node.type === "modifier" ? (stepName.get(s.node.id)?.name ?? bare(s.name)) : bare(s.name),
        kind: s.node.data.node.type === "modifier" ? "computed" : s.kind,
        value: s.value,
        unit: s.unit,
        node: s.node.data.node.type === "modifier" ? (stepName.get(s.node.id)?.node ?? s.node.id) : s.node.id,
      }));
    const parts: Step["parts"] = [];
    const push = (terms: Term[], op: string) => {
      for (const term of terms) parts.push({ op: parts.length === 0 ? undefined : op, term });
    };
    if (n.kind === "subtract") {
      push(termsInto("p"), "+");
      push(termsInto("n"), symbol);
    } else {
      for (const port of MODIFIER_PORTS[n.kind]) push(termsInto(port.id), symbol);
    }
    const name = stepName.get(m.id) as Term;
    // A check's typed value lives on the Element it feeds; show any disagreement from there.
    const checked = isCheck.has(m.id)
      ? destinationsOf(m.id, OUTPUT_PORT, nodes, edges, result.values).find((d) => d.type === "Element")
      : undefined;
    return {
      id: m.id,
      name,
      modifier: bare(nodeName(m)),
      parts,
      result: { ...name },
      error: issue(result.errors, m.id),
      warning: checked && issue(result.warnings, checked.ref.node, checked.ref.port),
      depth: depthOf(m.id, new Set()),
    };
  };

  const givensOf = (members: FlowNode[]): Given[] =>
    members.flatMap((m): Given[] => {
      const n = m.data.node;
      if (n.type === "constant") {
        return [
          { key: m.id, node: m.id, attribute: "value", name: n.name, value: n.value, unit: n.unit, kind: "constant" },
        ];
      }
      if (n.type !== "element") return [];
      return n.attributes.flatMap((a) =>
        a.value === null
          ? []
          : [
              {
                key: `${m.id}.${a.id}`,
                node: m.id,
                attribute: a.id,
                name: n.attributes.length === 1 ? n.name : `${n.name} ${a.name}`,
                value: a.value,
                unit: attributeUnit(m.id, a.id, nodes, edges),
                kind: "input" as const,
                group: m.data.copy?.label,
              },
            ],
      );
    });

  const byDepth = (a: Step, b: Step) => a.depth - b.depth;
  const groupOf = (id: string, title: string, type: EquationGroup["type"], members: FlowNode[]): EquationGroup => {
    const all = members.filter((m) => m.data.node.type === "modifier").map(stepFor);
    return {
      id,
      title,
      type,
      givens: givensOf(members),
      steps: all.filter((s) => !isCheck.has(s.id)).sort(byDepth),
      checks: all.filter((s) => isCheck.has(s.id)).sort(byDepth),
      results:
        type === "instance"
          ? members.flatMap((m) => {
              const n = m.data.node;
              if (n.type !== "element") return [];
              return n.attributes
                .filter((a) => a.value === null)
                .map((a) => ({
                  name: n.attributes.length === 1 ? n.name : `${n.name} ${a.name}`,
                  kind: "computed" as const,
                  value: result.values[`${m.id}.${a.id}`],
                  unit: attributeUnit(m.id, a.id, nodes, edges),
                  node: m.id,
                }));
            })
          : [],
    };
  };

  const groups: EquationGroup[] = [];
  const real = nodes.filter((n) => !n.data.copy);
  for (const section of real.filter((n) => n.data.node.type === "section")) {
    const n = section.data.node;
    if (n.type !== "section") continue;
    groups.push(
      groupOf(
        section.id,
        n.name,
        n.function ? "function" : "section",
        real.filter((m) => m.data.node.parent === section.id),
      ),
    );
  }
  for (const instance of real.filter((n) => n.data.node.type === "instance")) {
    const n = instance.data.node;
    if (n.type !== "instance") continue;
    const fn = byId.get(n.of);
    const group = groupOf(
      instance.id,
      instanceLabel(instance, byId),
      "instance",
      nodes.filter((m) => m.data.node.parent === instance.id && m.data.copy),
    );
    groups.push({ ...group, of: fn ? nodeName(fn) : undefined });
  }
  // Everything outside a Section (a node whose parent is missing counts as outside too).
  const outside = real.filter((m) => {
    const parent = m.data.node.parent;
    return !parent || !byId.has(parent);
  });
  groups.push(groupOf("model", modelName, "model", outside));

  // A group with nothing to write out is left out (e.g. a Section holding only a Display: Displays aren't part of the equations).
  return groups.filter((g) => g.givens.length + g.steps.length + g.checks.length + g.results.length > 0);
}

/** The columns of the Flow view: Given, then Step 1, Step 2… (checks go in the last). */
export function stepColumns(steps: Step[]): Step[][] {
  const columns: Step[][] = [];
  for (const step of steps) {
    const at = Math.max(step.depth, 1) - 1;
    while (columns.length <= at) columns.push([]);
    columns[at]?.push(step);
  }
  return columns.filter((c) => c.length > 0);
}
