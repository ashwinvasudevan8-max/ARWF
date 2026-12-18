import { describe, expect, it } from "vitest";
import { divideUnits, multiplyUnits } from "../src/units";

describe("unit arithmetic", () => {
  it("divides", () => {
    expect(divideUnits("km", "h")).toBe("km/h");
    expect(divideUnits("km", "km/h")).toBe("h");
    expect(divideUnits("m", "s²")).toBe("m/s²");
    expect(divideUnits("1", "s")).toBe("1/s");
  });

  it("multiplies", () => {
    expect(multiplyUnits(["km/h", "h"])).toBe("km");
    expect(multiplyUnits(["kg", "m/s²"])).toBe("kg·m/s²");
    expect(multiplyUnits(["m", "m"])).toBe("m²");
  });

  it("gives no unit when everything cancels", () => {
    expect(divideUnits("km", "km")).toBe("");
  });

  it("reads the usual ways of writing powers and products", () => {
    expect(multiplyUnits(["m^2", "s^-1"])).toBe("m²/s");
    expect(multiplyUnits(["N m"])).toBe("N·m");
    expect(divideUnits("kg*m", "s^2")).toBe("kg·m/s²");
  });

  it("never converts between symbols", () => {
    expect(divideUnits("km", "m")).toBe("km/m");
  });
});
