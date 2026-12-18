import { describe, expect, it } from "vitest";
import movingBody from "../../../examples/moving-body.arwf.json";
import speedExample from "../../../examples/speed-time-distance.arwf.json";
import { type ElementNode, evaluate, expandInstances, MESSAGES, type Model, parseModel } from "../src";

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const speed = (): Model => parseModel(copy(speedExample));
const body = (): Model => parseModel(copy(movingBody));

function element(m: Model, id: string): ElementNode {
  const node = m.nodes.find((n) => n.id === id);
  if (node?.type !== "element") throw new Error(`expected element "${id}"`);
  return node;
}

function setValue(m: Model, nodeId: string, attributeId: string, value: number | null) {
  for (const a of element(m, nodeId).attributes) if (a.id === attributeId) a.value = value;
}

/** A model with one Element of three attributes feeding a single modifier into a result attribute. */
function oneModifier(kind: "add" | "subtract", ports: string[]): Model {
  return parseModel({
    arwf: "0.2",
    id: "m",
    name: "m",
    nodes: [
      {
        id: "x",
        type: "element",
        name: "X",
        position: { x: 0, y: 0 },
        attributes: [
          { id: "a", name: "A", value: 10 },
          { id: "b", name: "B", value: 4 },
          { id: "c", name: "C", value: 1 },
          { id: "out", name: "Out", value: null },
        ],
      },
      { id: "op", type: "modifier", kind, position: { x: 0, y: 0 } },
    ],
    links: [
      ...["a", "b", "c"].map((attr, i) => ({
        id: `in-${attr}`,
        from: { node: "x", port: attr },
        to: { node: "op", port: ports[i] ?? "" },
      })),
      { id: "out", from: { node: "op", port: "result" }, to: { node: "x", port: "out" } },
    ],
  });
}

describe("parseModel", () => {
  it("accepts both examples", () => {
    expect(speed().name).toBe("Speed, time and distance");
    expect(body().name).toBe("Moving body");
  });

  it("rejects a file with an unknown modifier", () => {
    const bad = {
      ...copy(speedExample),
      nodes: speedExample.nodes.map((n) => (n.id === "divide" ? { ...n, kind: "teleport" } : n)),
    };
    expect(() => parseModel(bad)).toThrow();
  });

  it("upgrades a version 0.1 file", () => {
    const old = {
      ...copy(speedExample),
      arwf: "0.1",
      links: speedExample.links.map((l) =>
        l.to.node === "divide" ? { ...l, to: { node: "divide", port: l.to.port === "n" ? "a" : "b" } } : l,
      ),
    };
    const upgraded = parseModel(old);
    expect(upgraded.arwf).toBe("0.4");
    expect(evaluate(upgraded).values["car.speed"]).toBe(80);
  });
});

describe("modifiers", () => {
  it("divides N by D", () => {
    const { values, errors } = evaluate(speed());
    expect(errors).toEqual([]);
    expect(values["car.speed"]).toBe(80);
    expect(values["speed-readout.value"]).toBe(80);
  });

  it("adds any number of inputs", () => {
    expect(evaluate(oneModifier("add", ["in", "in", "in"])).values["x.out"]).toBe(15);
  });

  it("subtracts every N input from the sum of the P inputs", () => {
    expect(evaluate(oneModifier("subtract", ["p", "n", "n"])).values["x.out"]).toBe(5);
  });

  it("reports division by zero", () => {
    const m = speed();
    setValue(m, "trip", "time", 0);
    expect(evaluate(m).errors).toContainEqual(
      expect.objectContaining({ node: "divide", message: "Cannot divide by zero." }),
    );
  });

  it("reports a missing input by its name", () => {
    const m = speed();
    m.links = m.links.filter((l) => l.id !== "l2");
    expect(evaluate(m).errors).toContainEqual(
      expect.objectContaining({ node: "divide", port: "d", message: "Connect a node to D (denominator) first." }),
    );
  });

  it("reports two wires into a single-wire port", () => {
    const m = speed();
    m.links.push({ id: "extra", from: { node: "trip", port: "time" }, to: { node: "divide", port: "n" } });
    expect(evaluate(m).errors).toContainEqual(expect.objectContaining({ node: "divide", port: "n" }));
  });
});

describe("typed values win", () => {
  it("works out velocity from distance and time", () => {
    const { values, errors, warnings } = evaluate(body());
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(values["velocity.value"]).toBe(80);
    expect(values["velocity-readout.value"]).toBe(80);
  });

  it("works out time from distance and velocity", () => {
    const m = body();
    setValue(m, "time", "value", null);
    setValue(m, "velocity", "value", 80);
    const { values, errors } = evaluate(m);
    expect(errors).toEqual([]);
    expect(values["time.value"]).toBe(1.5);
  });

  it("works out distance from velocity and time", () => {
    const m = body();
    setValue(m, "distance", "value", null);
    setValue(m, "velocity", "value", 80);
    const { values, errors } = evaluate(m);
    expect(errors).toEqual([]);
    expect(values["distance.value"]).toBe(120);
  });

  it("asks for one more value when only one is typed", () => {
    const m = body();
    setValue(m, "time", "value", null);
    const { errors } = evaluate(m);
    expect(errors).toContainEqual(
      expect.objectContaining({
        node: "time",
        port: "value",
        message: expect.stringContaining("Enter one more value"),
      }),
    );
    expect(errors.some((e) => e.message.includes("depends on itself"))).toBe(false);
  });

  it("warns when typed values disagree with the logic", () => {
    const m = body();
    setValue(m, "velocity", "value", 90);
    const { values, warnings } = evaluate(m);
    expect(values["velocity.value"]).toBe(90);
    expect(warnings).toContainEqual(
      expect.objectContaining({ node: "velocity", port: "value", message: expect.stringContaining("gives 80") }),
    );
  });

  it("reports a loop of modifiers with no attribute to break it", () => {
    const m = oneModifier("add", ["in", "in", "in"]);
    m.links.push({ id: "self", from: { node: "op", port: "result" }, to: { node: "op", port: "in" } });
    expect(evaluate(m).errors.some((e) => e.message.includes("depends on itself"))).toBe(true);
  });
});

describe("constants", () => {
  /** weight = mass × g, with g as a Constant. */
  const weight = (): Model =>
    parseModel({
      arwf: "0.2",
      id: "w",
      name: "Weight",
      nodes: [
        {
          id: "mass",
          type: "element",
          name: "Mass",
          position: { x: 0, y: 0 },
          attributes: [{ id: "value", name: "Mass", value: 10, unit: "kg" }],
        },
        { id: "g", type: "constant", name: "g", value: 9.81, unit: "m/s²", position: { x: 0, y: 0 } },
        { id: "times", type: "modifier", kind: "multiply", position: { x: 0, y: 0 } },
        {
          id: "weight",
          type: "element",
          name: "Weight",
          position: { x: 0, y: 0 },
          attributes: [{ id: "value", name: "Weight", value: null, unit: "N" }],
        },
      ],
      links: [
        { id: "l1", from: { node: "mass", port: "value" }, to: { node: "times", port: "a" } },
        { id: "l2", from: { node: "g", port: "value" }, to: { node: "times", port: "b" } },
        { id: "l3", from: { node: "times", port: "result" }, to: { node: "weight", port: "value" } },
      ],
    });

  it("feeds its fixed value into the logic", () => {
    const { values, errors } = evaluate(weight());
    expect(errors).toEqual([]);
    expect(values["g.value"]).toBe(9.81);
    expect(values["weight.value"]).toBeCloseTo(98.1);
  });

  it("is saved and read back as part of the model file", () => {
    const m = weight();
    expect(parseModel(copy(m)).nodes.find((n) => n.id === "g")).toMatchObject({ type: "constant", value: 9.81 });
  });
});

describe("element inputs", () => {
  it("reports more than one wire into an Element's value", () => {
    const m = body();
    m.links.push({ id: "extra", from: { node: "time-rule", port: "result" }, to: { node: "velocity", port: "value" } });
    expect(evaluate(m).errors).toContainEqual(
      expect.objectContaining({ node: "velocity", port: "value", message: expect.stringContaining("takes one wire") }),
    );
  });
});

describe("version 0.2 groups", () => {
  it("become a Section sized around what is inside", () => {
    const old = {
      arwf: "0.2",
      id: "g",
      name: "Group",
      nodes: [
        { id: "body", type: "element", name: "Body", position: { x: 0, y: 0 }, collapsed: true, attributes: [] },
        {
          id: "d",
          type: "element",
          name: "D",
          parent: "body",
          position: { x: 0, y: 0 },
          attributes: [{ id: "value", name: "D", value: 1 }],
        },
        { id: "m", type: "modifier", kind: "add", parent: "body", position: { x: 400, y: 0 } },
      ],
      links: [],
    };
    const section = parseModel(old).nodes.find((n) => n.id === "body");
    expect(section).toMatchObject({ type: "section", name: "Body", position: { x: -40, y: -40 } });
    expect(section?.type === "section" && section.size.width).toBe(400 + 232 + 80);
  });
});

describe("functions and instances", () => {
  /** A Function "Double" (Out = In × 2) and an Instance of it with In = 5. */
  const doubled = (): Model =>
    parseModel({
      arwf: "0.3",
      id: "f",
      name: "Functions",
      nodes: [
        {
          id: "fn",
          type: "section",
          name: "Double",
          function: true,
          position: { x: 0, y: 0 },
          size: { width: 600, height: 400 },
        },
        {
          id: "in",
          type: "element",
          name: "In",
          parent: "fn",
          position: { x: 40, y: 40 },
          attributes: [{ id: "value", name: "In", value: 3 }],
        },
        { id: "two", type: "constant", name: "Two", value: 2, parent: "fn", position: { x: 40, y: 200 } },
        { id: "times", type: "modifier", kind: "multiply", parent: "fn", position: { x: 300, y: 40 } },
        {
          id: "out",
          type: "element",
          name: "Out",
          parent: "fn",
          position: { x: 300, y: 200 },
          attributes: [{ id: "value", name: "Out", value: null }],
        },
        { id: "copy", type: "instance", of: "fn", position: { x: 1000, y: 0 }, values: { "in.value": 5 } },
        { id: "show", type: "display", kind: "value", name: "Show", position: { x: 1400, y: 0 } },
      ],
      links: [
        { id: "a", from: { node: "in", port: "value" }, to: { node: "times", port: "a" } },
        { id: "b", from: { node: "two", port: "value" }, to: { node: "times", port: "b" } },
        { id: "c", from: { node: "times", port: "result" }, to: { node: "out", port: "value" } },
        { id: "d", from: { node: "copy", port: "out/value" }, to: { node: "show", port: "value" } },
      ],
    });

  it("solve the Function itself with its own values", () => {
    expect(evaluate(doubled()).values["out.value"]).toBe(6);
  });

  it("solve each Instance with its own values but the Function's logic", () => {
    const { values, errors } = evaluate(doubled());
    expect(errors).toEqual([]);
    expect(values["copy~out.value"]).toBe(10);
    expect(values["show.value"]).toBe(10);
  });

  it("place the copies relative to the Instance", () => {
    const copy = expandInstances(doubled()).model.nodes.find((n) => n.id === "copy~times");
    expect(copy?.position).toEqual({ x: 1300, y: 40 });
  });

  it("turn a 0.3 Function's numbers into hints and give them to its Instances", () => {
    const m = doubled();
    const input = m.nodes.find((n): n is ElementNode => n.id === "in" && n.type === "element");
    expect(input?.attributes[0]).toMatchObject({ value: null, hint: 3 });
    // The Instance had typed In = 5 itself, so it keeps 5.
    expect(m.nodes.find((n) => n.id === "copy")).toMatchObject({ values: { "in.value": 5 } });
  });

  it("never use the Function's hints in an Instance (decision 0009)", () => {
    const m = doubled();
    m.nodes = m.nodes.map((n) => (n.id === "copy" && n.type === "instance" ? { ...n, values: {} } : n));
    const { values, errors } = evaluate(m);
    expect(values["out.value"]).toBe(6); // the Function's own preview still uses its hint
    expect(values["copy~out.value"]).toBeUndefined();
    // An empty Instance value is an Input still to be typed, not an error.
    expect(errors.filter((e) => e.node.startsWith("copy~"))).toEqual([]);
  });

  it("say E15 when a value set to Computed has no formula", () => {
    const m = doubled();
    m.nodes = m.nodes.map((n) =>
      n.id === "copy" && n.type === "instance" ? { ...n, values: {}, modes: { "in.value": "computed" } } : n,
    );
    expect(evaluate(m).errors).toContainEqual({ node: "copy~in", port: "value", message: MESSAGES.noFormula() });
  });

  it("report an Instance whose Function is gone", () => {
    const m = doubled();
    m.nodes = m.nodes.map((n) => (n.id === "fn" && n.type === "section" ? { ...n, function: false } : n));
    expect(evaluate(m).errors).toContainEqual(
      expect.objectContaining({ node: "copy", message: expect.stringContaining("no longer exists") }),
    );
  });
});

describe("falling body example", () => {
  it("solves the Function (t = 2 s) and its Instance (t = 3 s) separately", async () => {
    const example = (await import("../../../examples/falling-body.arwf.json")).default;
    const { values, errors } = evaluate(parseModel(copy(example)));
    expect(errors).toEqual([]);
    expect(values["velocity.value"]).toBeCloseTo(19.62);
    expect(values["fall.value"]).toBeCloseTo(19.62);
    expect(values["drop-3s~fall.value"]).toBeCloseTo(44.145);
    expect(values["drop-readout.value"]).toBeCloseTo(44.145);
  });
});
