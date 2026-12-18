import { parseModel } from "@arwf/engine";
import { describe, expect, it } from "vitest";
import fallingBody from "../../../examples/falling-body.arwf.json";
import movingBody from "../../../examples/moving-body.arwf.json";
import speedTimeDistance from "../../../examples/speed-time-distance.arwf.json";
import {
  type FlowNode,
  fromModel,
  isHidden,
  sectionAt,
  toModel,
  toRealRef,
  visibleEdges,
  withCopies,
} from "../src/flow";

/** The Falling body Function, open or collapsed (f(x)). */
function fallingFlow(collapsed: boolean) {
  const model = parseModel(fallingBody);
  for (const n of model.nodes) if (n.id === "falling" && n.type === "section") n.collapsed = collapsed;
  const flow = fromModel(model);
  const nodes: FlowNode[] = flow.nodes.map((n) => ({ ...n, measured: { width: 100, height: 100 } }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const hidden = nodes.filter((n) => isHidden(n, byId)).map((n) => n.id);
  return { ...flow, nodes, hidden };
}

describe("canvas ↔ model file", () => {
  it.each([
    ["moving body", movingBody],
    ["falling body", fallingBody],
    ["speed, time and distance", speedTimeDistance],
  ])("round-trips the %s example without losing anything", (_, example) => {
    const model = parseModel(example);
    const { info, nodes, edges } = fromModel(model);
    expect(toModel(info, nodes, edges)).toEqual(model);
  });
});

describe("sections", () => {
  it("find the Section under a point (for dragging nodes in and out)", () => {
    const { nodes } = fromModel(parseModel(movingBody));
    expect(sectionAt({ x: 100, y: 100 }, nodes)?.id).toBe("body");
    expect(sectionAt({ x: 2000, y: 100 }, nodes)).toBeUndefined();
  });
});

describe("a collapsed Function", () => {
  it("hides what is inside it", () => {
    expect(fallingFlow(false).hidden).toEqual([]);
    expect(fallingFlow(true).hidden).toHaveLength(8);
  });

  it("re-attaches outside wires to its rows and hides the inside ones", () => {
    const { nodes, edges } = fallingFlow(true);
    const shown = visibleEdges(edges, nodes);
    // Only the Instance's wire to the readout is outside the Function.
    expect(shown.map((e) => e.id)).toEqual(["l9"]);
  });
});

describe("instances", () => {
  it("get copies of the Function's nodes, named after the Instance", () => {
    const { info, nodes, edges } = fromModel(parseModel(fallingBody));
    const all = withCopies(info, nodes, edges);
    const time = all.nodes.find((n) => n.id === "drop-3s~time");
    expect(time?.data.copy).toEqual({ instance: "drop-3s", label: "Falling body 1" });
    expect(time?.data.node.type === "element" && time.data.node.attributes[0]?.value).toBe(3);
  });

  it("are never saved as copies", () => {
    const { info, nodes, edges } = fromModel(parseModel(fallingBody));
    const all = withCopies(info, nodes, edges);
    expect(toModel(info, all.nodes, edges).nodes.some((n) => n.id.includes("~"))).toBe(false);
  });

  it("store a wire to a copy on the Instance's own port", () => {
    expect(toRealRef({ node: "drop-3s~fall", port: "value" })).toEqual({ node: "drop-3s", port: "fall/value" });
    expect(toRealRef({ node: "time", port: "value" })).toEqual({ node: "time", port: "value" });
  });
});
