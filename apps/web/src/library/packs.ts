/**
 * The function library: packs of ready-made Functions (Figma "Library = packs").
 *
 * Each Function is written as a short recipe (inputs, constants, steps) instead of a big
 * model file. `buildFunction` turns a recipe into real nodes and wires inside a Function box
 * (a Section with `function: true`), laid out left to right like a hand-built one:
 *   inputs and constants  →  Modifiers  →  the Elements they give.
 *
 * Only the four Modifiers that exist today (÷ × + −) can be used, so the starter packs stick
 * to what they can express. Community packs arrive with accounts.
 */
import type { Link, ModelNode, ModifierKind } from "@arwf/engine";

/** A value you type (an Input Element) or a fixed one (a Constant). */
interface Value {
  name: string;
  value: number;
  unit?: string;
}

/**
 * One Modifier. `of` names what goes in (inputs, constants, Elements made by earlier steps, or
 * an earlier step's own name), in port order: Divide [N, D], Multiply [a, b], Subtract [P, N],
 * Add [any number]. `gives` makes a Computed Element of that name from the result.
 */
interface Step {
  kind: ModifierKind;
  of: string[];
  gives?: string;
  /** The Modifier's own name; defaults to "Multiplier 1", "Divider 1"… */
  name?: string;
}

export interface FunctionRecipe {
  id: string;
  name: string;
  inputs: Value[];
  constants?: Value[];
  steps: Step[];
}

export interface Pack {
  id: string;
  name: string;
  /** The subject, e.g. "Physics". */
  category: string;
  kind: "Starter" | "Community";
  functions: FunctionRecipe[];
}

export const PACKS: Pack[] = [
  {
    id: "kinematics",
    name: "Kinematics",
    category: "Physics",
    kind: "Starter",
    functions: [
      {
        id: "speed",
        name: "Speed",
        inputs: [
          { name: "Distance", value: 120, unit: "km" },
          { name: "Time", value: 1.5, unit: "h" },
        ],
        steps: [{ kind: "divide", of: ["Distance", "Time"], gives: "Speed" }],
      },
      {
        id: "falling-body",
        name: "Falling body",
        inputs: [{ name: "Time", value: 2, unit: "s" }],
        constants: [
          { name: "g", value: 9.81, unit: "m/s²" },
          { name: "Two", value: 2 },
        ],
        steps: [
          { kind: "multiply", of: ["g", "Time"], gives: "Velocity" },
          { kind: "multiply", of: ["Velocity", "Time"] },
          { kind: "divide", of: ["Multiplier 2", "Two"], gives: "Fall distance" },
        ],
      },
      {
        id: "kinetic-energy",
        name: "Kinetic energy",
        inputs: [
          { name: "Mass", value: 10, unit: "kg" },
          { name: "Velocity", value: 3, unit: "m/s" },
        ],
        constants: [{ name: "Two", value: 2 }],
        steps: [
          { kind: "multiply", of: ["Velocity", "Velocity"] },
          { kind: "multiply", of: ["Mass", "Multiplier 1"] },
          { kind: "divide", of: ["Multiplier 2", "Two"], gives: "Kinetic energy" },
        ],
      },
    ],
  },
  {
    id: "finance-basics",
    name: "Finance basics",
    category: "Economics",
    kind: "Starter",
    functions: [
      {
        id: "simple-interest",
        name: "Simple interest",
        inputs: [
          { name: "Principal", value: 1000, unit: "USD" },
          { name: "Rate", value: 0.05, unit: "1/yr" },
          { name: "Years", value: 3, unit: "yr" },
        ],
        steps: [
          { kind: "multiply", of: ["Principal", "Rate"] },
          { kind: "multiply", of: ["Multiplier 1", "Years"], gives: "Interest" },
        ],
      },
      {
        id: "profit",
        name: "Profit",
        inputs: [
          { name: "Revenue", value: 5000, unit: "USD" },
          { name: "Cost", value: 3200, unit: "USD" },
        ],
        steps: [{ kind: "subtract", of: ["Revenue", "Cost"], gives: "Profit" }],
      },
      {
        id: "unit-price",
        name: "Unit price",
        inputs: [
          { name: "Price", value: 12, unit: "USD" },
          { name: "Quantity", value: 4, unit: "item" },
        ],
        steps: [{ kind: "divide", of: ["Price", "Quantity"], gives: "Unit price" }],
      },
    ],
  },
  {
    id: "units",
    name: "Units",
    category: "Utilities",
    kind: "Starter",
    functions: [
      {
        id: "km-to-m",
        name: "Kilometres to metres",
        inputs: [{ name: "Kilometres", value: 2.5, unit: "km" }],
        constants: [{ name: "Metres per km", value: 1000, unit: "m/km" }],
        steps: [{ kind: "multiply", of: ["Kilometres", "Metres per km"], gives: "Metres" }],
      },
      {
        id: "h-to-s",
        name: "Hours to seconds",
        inputs: [{ name: "Hours", value: 2, unit: "h" }],
        constants: [{ name: "Seconds per hour", value: 3600, unit: "s/h" }],
        steps: [{ kind: "multiply", of: ["Hours", "Seconds per hour"], gives: "Seconds" }],
      },
    ],
  },
];

const PORTS: Record<ModifierKind, string[]> = {
  divide: ["n", "d"],
  multiply: ["a", "b"],
  subtract: ["p", "n"],
  add: [],
};
const WORD: Record<ModifierKind, string> = {
  divide: "Divider",
  multiply: "Multiplier",
  add: "Adder",
  subtract: "Subtractor",
};

/** Card sizes and gaps for the layout (close to the real cards on the canvas). */
const ROW = 170;
const STEP_ROW = 130;
const COLUMN = 340;
const PADDING = 40;

/**
 * Real nodes and wires for a recipe, inside a new Function box whose top-left corner is at
 * `origin`. Every id starts with `prefix`, so the same Function can be added twice.
 */
export function buildFunction(
  recipe: FunctionRecipe,
  prefix: string,
  origin: { x: number; y: number },
  name = recipe.name,
): { nodes: ModelNode[]; links: Link[] } {
  const sectionId = `${prefix}-fn`;
  const nodes: ModelNode[] = [];
  const links: Link[] = [];
  /** Where each name's value comes out: an Element/Constant port or a Modifier result. */
  const outputs = new Map<string, { node: string; port: string }>();
  const at = (x: number, y: number) => ({ x: origin.x + PADDING + x, y: origin.y + PADDING + 20 + y });
  let row = 0;

  for (const input of recipe.inputs) {
    const id = `${prefix}-${nodes.length}`;
    nodes.push({
      id,
      type: "element",
      name: input.name,
      parent: sectionId,
      position: at(0, row * ROW),
      // In a Function the number is only a hint (decision 0009).
      attributes: [{ id: "value", name: input.name, value: null, hint: input.value, unit: input.unit }],
    });
    outputs.set(input.name, { node: id, port: "value" });
    row += 1;
  }
  for (const constant of recipe.constants ?? []) {
    const id = `${prefix}-${nodes.length}`;
    nodes.push({
      id,
      type: "constant",
      name: constant.name,
      value: constant.value,
      unit: constant.unit,
      parent: sectionId,
      position: at(0, row * ROW),
    });
    outputs.set(constant.name, { node: id, port: "value" });
    row += 1;
  }

  const counts: Partial<Record<ModifierKind, number>> = {};
  recipe.steps.forEach((step, i) => {
    counts[step.kind] = (counts[step.kind] ?? 0) + 1;
    const id = `${prefix}-${nodes.length}`;
    const stepName = step.name ?? `${WORD[step.kind]} ${counts[step.kind]}`;
    nodes.push({
      id,
      type: "modifier",
      kind: step.kind,
      name: stepName,
      parent: sectionId,
      position: at(COLUMN, i * STEP_ROW + 30),
    });
    step.of.forEach((source, j) => {
      const from = outputs.get(source);
      if (!from) throw new Error(`Recipe "${recipe.id}": "${source}" is used before it exists.`);
      links.push({ id: `${prefix}-l${links.length}`, from, to: { node: id, port: PORTS[step.kind][j] ?? "in" } });
    });
    outputs.set(stepName, { node: id, port: "result" });
    if (step.gives) {
      const out = `${prefix}-${nodes.length}`;
      nodes.push({
        id: out,
        type: "element",
        name: step.gives,
        parent: sectionId,
        position: at(COLUMN * 2, i * STEP_ROW),
        attributes: [{ id: "value", name: step.gives, value: null }],
      });
      links.push({
        id: `${prefix}-l${links.length}`,
        from: { node: id, port: "result" },
        to: { node: out, port: "value" },
      });
      outputs.set(step.gives, { node: out, port: "value" });
    }
  });

  const rows = Math.max(row * ROW, recipe.steps.length * STEP_ROW + 40);
  nodes.unshift({
    id: sectionId,
    type: "section",
    name,
    function: true,
    position: origin,
    size: { width: COLUMN * 2 + 236 + PADDING * 2, height: rows + PADDING * 2 + 20 },
  });
  return { nodes, links };
}
