import { expandInstances, fromCopyId } from "./instances";
import { MESSAGES } from "./messages";
import { CONSTANT_PORT, DISPLAY_PORT, MODIFIER_PORTS, OUTPUT_PORT } from "./ports";
import type { Model, ModelNode, ModifierNode, PortRef } from "./schema";

export interface Issue {
  node: string;
  port?: string;
  message: string;
}

export interface EvaluationResult {
  /** Value of every port that could be worked out, keyed by `node.port`. */
  values: Record<string, number>;
  /** Values that could not be worked out, and why. */
  errors: Issue[];
  /** Typed values that disagree with what the connected logic gives. */
  warnings: Issue[];
}

type Outcome = { ok: true; value: number } | { ok: false; issue: Issue; loop: boolean };

const key = (ref: PortRef) => `${ref.node}.${ref.port}`;

const LOOP = MESSAGES.loop();

/** Relative tolerance when comparing a typed value with a worked-out one. */
const TOLERANCE = 1e-9;

/**
 * Evaluate a model once (no time).
 *
 * The solving rule is "typed values win": an Attribute with a typed value uses it,
 * and its incoming link is only checked for agreement. An empty Attribute is worked
 * out from its incoming link. Each Attribute takes at most one link. So a loop such as
 * velocity = distance ÷ time, time = distance ÷ velocity, distance = velocity × time
 * can be solved for whichever value is left empty.
 */
export function evaluate(original: Model): EvaluationResult {
  // Instances are solved as copies of their Function's nodes (see instances.ts).
  const { model: expanded, problems } = expandInstances(original);
  const model = withHintPreview(expanded);
  const nodes = new Map<string, ModelNode>(model.nodes.map((n) => [n.id, n]));
  const incoming = new Map<string, PortRef[]>();
  for (const link of model.links) {
    const k = key(link.to);
    incoming.set(k, [...(incoming.get(k) ?? []), link.from]);
  }

  const solved = new Map<string, number>();
  // Failures caused by a loop depend on where the search started, so only the others are remembered.
  const failed = new Map<string, Outcome>();

  // Issues that only mean "a value hasn't been given yet" (see the end of this function).
  const waiting = new WeakSet<Issue>();
  const fail = (ref: PortRef, message: string, loop = false, isWaiting = false): Outcome => {
    const issue = { node: ref.node, port: ref.port, message };
    if (isWaiting) waiting.add(issue);
    return { ok: false, issue, loop };
  };

  const resolve = (ref: PortRef, stack: Set<string>): Outcome => {
    const k = key(ref);
    const value = solved.get(k);
    if (value !== undefined) return { ok: true, value };
    const known = failed.get(k);
    if (known) return known;
    if (stack.has(k)) return fail(ref, LOOP, true, true);

    stack.add(k);
    const outcome = compute(ref, stack);
    stack.delete(k);

    if (outcome.ok) solved.set(k, outcome.value);
    else if (!outcome.loop) failed.set(k, outcome);
    return outcome;
  };

  const compute = (ref: PortRef, stack: Set<string>): Outcome => {
    const node = nodes.get(ref.node);
    if (!node) return fail(ref, MESSAGES.unknownNode(ref.node));

    switch (node.type) {
      case "element": {
        const attribute = node.attributes.find((a) => a.id === ref.port);
        if (!attribute) return fail(ref, MESSAGES.unknownAttribute(node.name, ref.port));
        const sources = incoming.get(key(ref)) ?? [];
        // An Element's value takes one wire (Ashwin, 2026-10-18): several would disagree.
        if (sources.length > 1) return fail(ref, MESSAGES.attributeTooManyWires(attribute.name, sources.length));
        if (attribute.value !== null) return { ok: true, value: attribute.value };

        if (sources.length === 0) return fail(ref, MESSAGES.needsValue(attribute.name), false, true);

        let cause: Outcome | undefined;
        for (const source of sources) {
          const outcome = resolve(source, stack);
          if (outcome.ok) return outcome;
          if (!cause || (cause.ok === false && cause.loop)) cause = outcome;
        }
        if (cause && !cause.ok && !cause.loop) return cause;
        return fail(ref, MESSAGES.notEnoughValues(attribute.name), true, true);
      }
      case "modifier":
        return computeModifier(node, ref, stack);
      case "constant":
        return ref.port === CONSTANT_PORT
          ? { ok: true, value: node.value }
          : fail(ref, MESSAGES.wireFromInput(ref.port));
      case "section":
      case "instance":
        return fail(ref, MESSAGES.unknownNode(ref.node));
      case "display": {
        const sources = incoming.get(key({ node: node.id, port: DISPLAY_PORT })) ?? [];
        const [source] = sources;
        if (!source) return fail(ref, MESSAGES.displayNotConnected());
        if (sources.length > 1) return fail(ref, MESSAGES.displayTooManyWires(sources.length));
        return resolve(source, stack);
      }
    }
  };

  const computeModifier = (node: ModifierNode, ref: PortRef, stack: Set<string>): Outcome => {
    if (ref.port !== OUTPUT_PORT) return fail(ref, MESSAGES.wireFromInput(ref.port));

    const inputs: Record<string, number[]> = {};
    for (const spec of MODIFIER_PORTS[node.kind]) {
      const port = { node: node.id, port: spec.id };
      const sources = incoming.get(key(port)) ?? [];
      if (spec.required && sources.length === 0) return fail(port, MESSAGES.inputNotConnected(spec.name));
      if (!spec.multiple && sources.length > 1) {
        return fail(port, MESSAGES.inputTooManyWires(spec.name, sources.length));
      }
      const values: number[] = [];
      for (const source of sources) {
        const outcome = resolve(source, stack);
        if (!outcome.ok) return outcome;
        values.push(outcome.value);
      }
      inputs[spec.id] = values;
    }

    const sum = (values: number[] = []) => values.reduce((total, v) => total + v, 0);
    const first = (id: string) => inputs[id]?.[0] ?? Number.NaN;

    switch (node.kind) {
      case "add":
        return { ok: true, value: sum(inputs.in) };
      case "subtract":
        return { ok: true, value: sum(inputs.p) - sum(inputs.n) };
      case "multiply":
        return { ok: true, value: first("a") * first("b") };
      case "divide":
        if (first("d") === 0) return fail(ref, MESSAGES.divideByZero());
        return { ok: true, value: first("n") / first("d") };
    }
  };

  const values: Record<string, number> = {};
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const reported = new Set<string>();

  const evaluatePort = (ref: PortRef) => {
    const outcome = resolve(ref, new Set());
    if (outcome.ok) {
      values[key(ref)] = outcome.value;
      return;
    }
    const issue = outcome.issue;
    const id = `${issue.node}.${issue.port}|${issue.message}`;
    if (!reported.has(id)) {
      reported.add(id);
      errors.push(issue);
    }
  };

  for (const node of model.nodes) {
    if (node.type === "element") {
      for (const attribute of node.attributes) evaluatePort({ node: node.id, port: attribute.id });
    } else if (node.type === "modifier") {
      evaluatePort({ node: node.id, port: OUTPUT_PORT });
    } else if (node.type === "constant") {
      evaluatePort({ node: node.id, port: CONSTANT_PORT });
    } else if (node.type === "display") {
      evaluatePort({ node: node.id, port: DISPLAY_PORT });
    }
    // Sections only organise nodes; they have no value of their own.
  }
  for (const p of problems) errors.push({ node: p.node, message: p.message });

  // Inside an Instance, an empty value is an Input still to be typed, not a mistake: it
  // switches to Computed by itself once the typed values are enough (decision 0009). So
  // "a value is missing" issues on copies are left out, except for a value set to Computed
  // in Properties: if nothing drawn in the Function works it out, that is E15.
  const originals = new Map(original.nodes.map((n) => [n.id, n]));
  const kept = errors.filter((issue) => {
    const copy = fromCopyId(issue.node);
    if (!copy || !waiting.has(issue)) return true;
    const owner = originals.get(copy.instance);
    const mode = owner?.type === "instance" ? owner.modes?.[`${copy.inner}.${issue.port}`] : undefined;
    if (mode !== "computed" || nodes.get(issue.node)?.type !== "element") return false;
    if ((incoming.get(key({ node: issue.node, port: issue.port ?? "" })) ?? []).length === 0) {
      issue.message = MESSAGES.noFormula();
    }
    return true;
  });
  errors.length = 0;
  errors.push(...kept);

  // Typed values win, but say so when the connected logic disagrees.
  for (const node of model.nodes) {
    if (node.type !== "element") continue;
    for (const attribute of node.attributes) {
      if (attribute.value === null) continue;
      for (const source of incoming.get(key({ node: node.id, port: attribute.id })) ?? []) {
        const worked = values[key(source)];
        if (worked === undefined) continue;
        const scale = Math.max(1, Math.abs(worked), Math.abs(attribute.value));
        if (Math.abs(worked - attribute.value) > TOLERANCE * scale) {
          warnings.push({
            node: node.id,
            port: attribute.id,
            message: MESSAGES.typedDisagrees(attribute.value, Number(worked.toFixed(6))),
          });
        }
      }
    }
  }

  return { values, errors, warnings };
}

/**
 * A Function's numbers are hints (decision 0009). To preview the Function while it is drawn,
 * its own nodes are solved as if the hints were typed. Instances never see this: their
 * copies were made before, from the values typed on the Instance.
 */
function withHintPreview(model: Model): Model {
  const functions = new Set(model.nodes.filter((n) => n.type === "section" && n.function).map((n) => n.id));
  if (functions.size === 0) return model;
  return {
    ...model,
    nodes: model.nodes.map((n) =>
      n.type === "element" && n.parent && functions.has(n.parent)
        ? { ...n, attributes: n.attributes.map((a) => ({ ...a, value: a.value ?? a.hint ?? null })) }
        : n,
    ),
  };
}
