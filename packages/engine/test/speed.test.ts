/**
 * Speed checks for the solver (decision record 0008).
 *
 * The engine stays in TypeScript as long as solving stays fast. These tests build models much
 * bigger than anyone builds today and fail if solving them gets slow, so we notice long
 * before users do. Each check takes the fastest of a few runs, so a busy computer doesn't
 * make it fail by accident. The limits are deliberately generous; the time each run takes
 * is printed so trends can be watched.
 */
import { describe, expect, it } from "vitest";
import fallingBody from "../../../examples/falling-body.arwf.json";
import { evaluate, type Model, type ModelNode, parseModel } from "../src";

// The engine is built without browser or Node types (it must never depend on either), so the
// two runtime helpers this test uses are declared here. Vitest runs it in Node, which has both.
declare const performance: { now(): number };
declare const console: { info(message: string): void };

/** The fastest of `runs` solves, in milliseconds. */
function fastest(model: Model, runs = 5) {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    evaluate(model);
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

/** A chain: Start (typed) → Add → Step 1 → Add → Step 2 … `length` times. */
function chain(length: number): Model {
  const nodes: ModelNode[] = [
    {
      id: "e0",
      type: "element",
      name: "Start",
      position: { x: 0, y: 0 },
      attributes: [{ id: "value", name: "Start", value: 1 }],
    },
  ];
  const links = [];
  for (let i = 1; i <= length; i++) {
    nodes.push({ id: `m${i}`, type: "modifier", kind: "add", position: { x: i, y: 0 } });
    nodes.push({
      id: `e${i}`,
      type: "element",
      name: `Step ${i}`,
      position: { x: i, y: 1 },
      attributes: [{ id: "value", name: `Step ${i}`, value: null }],
    });
    links.push({ id: `a${i}`, from: { node: `e${i - 1}`, port: "value" }, to: { node: `m${i}`, port: "in" } });
    links.push({ id: `b${i}`, from: { node: `m${i}`, port: "result" }, to: { node: `e${i}`, port: "value" } });
  }
  return parseModel({ arwf: "0.3", id: "chain", name: "Chain", nodes, links });
}

/** The Falling body example with `count` extra Instances of its Function, each with its own time. */
function manyInstances(count: number): Model {
  const model = parseModel(JSON.parse(JSON.stringify(fallingBody)));
  for (let i = 0; i < count; i++) {
    model.nodes.push({
      id: `drop-${i}`,
      type: "instance",
      of: "falling",
      position: { x: 0, y: i * 200 },
      values: { "time.value": i },
    });
  }
  return model;
}

describe("solver speed (decision 0008)", () => {
  it("solves a chain of 2,001 nodes quickly", () => {
    const model = chain(1000);
    expect(evaluate(model).values["e1000.value"]).toBe(1);
    const ms = fastest(model);
    console.info(`chain of ${model.nodes.length} nodes: ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(250);
  });

  it("solves a Function with 100 Instances quickly", () => {
    const model = manyInstances(100);
    expect(evaluate(model).values["drop-10~fall.value"]).toBeCloseTo((9.81 * 10 * 10) / 2);
    const ms = fastest(model);
    console.info(`function with 100 instances: ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(250);
  });

  it("solves the example models within one screen refresh (16 ms)", () => {
    const ms = fastest(parseModel(JSON.parse(JSON.stringify(fallingBody))));
    console.info(`falling body example: ${ms.toFixed(2)} ms`);
    expect(ms).toBeLessThan(16);
  });
});
