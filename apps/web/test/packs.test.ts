import { evaluate, parseModel } from "@arwf/engine";
import { describe, expect, it } from "vitest";
import { buildFunction, PACKS } from "../src/library/packs";

describe("starter packs", () => {
  for (const pack of PACKS) {
    for (const recipe of pack.functions) {
      it(`${pack.name}: ${recipe.name} builds and solves without errors`, () => {
        const { nodes, links } = buildFunction(recipe, "t", { x: 0, y: 0 });
        const result = evaluate(parseModel({ arwf: "0.3", id: "m", name: "m", nodes, links }));
        expect(result.errors).toEqual([]);
      });
    }
  }
});
