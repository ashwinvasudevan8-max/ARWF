import { evaluate, parseModel } from "@arwf/engine";
import { describe, expect, it } from "vitest";
import fallingBody from "../../../examples/falling-body.arwf.json";
import movingBody from "../../../examples/moving-body.arwf.json";
import { buildEquations, stepColumns } from "../src/equations/equations";
import { fromModel, withCopies } from "../src/flow";

function equations(example: unknown) {
  const model = parseModel(example);
  const { info, nodes, edges } = fromModel(model);
  const all = withCopies(info, nodes, edges);
  return buildEquations(model.name, all.nodes, all.edges, evaluate(model));
}

/** A step written out the way the Page view shows it, e.g. "Velocity = g × Time = 19.62". */
const line = (s: ReturnType<typeof equations>[number]["steps"][number]) =>
  `${s.name.name} = ${s.parts.map((p) => `${p.op ? `${p.op} ` : ""}${p.term.name}`).join(" ")} = ${Number(s.result.value?.toFixed(4))}`;

describe("the Equations view", () => {
  it("writes a Function's givens and steps in the order they are worked out", () => {
    const fn = equations(fallingBody).find((g) => g.type === "function");
    expect(fn?.givens.map((g) => `${g.name} ${g.kind}`)).toEqual(expect.arrayContaining(["Time input", "g constant"]));
    expect(fn?.steps.map(line)).toEqual([
      "Velocity = g × Time = 19.62",
      "Multiplier 2 = Velocity × Time = 39.24",
      "Fall distance = Multiplier 2 ÷ Two = 19.62",
    ]);
    expect(stepColumns(fn?.steps ?? []).map((c) => c.length)).toEqual([1, 1, 1]);
  });

  it("gives an Instance its own values and results", () => {
    const instance = equations(fallingBody).find((g) => g.type === "instance");
    expect(instance?.of).toBe("Falling body");
    expect(instance?.givens.find((g) => g.name === "Time")).toMatchObject({ value: 3 });
    expect(instance?.results.map((r) => `${r.name} ${Number(r.value?.toFixed(4))}`)).toContain("Velocity 29.43");
  });

  it("puts Modifiers that only feed typed values under Checks", () => {
    const body = equations(movingBody).find((g) => g.type === "section");
    expect(body?.steps.map((s) => s.name.name)).toEqual(["Velocity"]);
    expect(body?.checks.map((s) => s.name.name).sort()).toEqual(["Distance", "Time"]);
  });
});
