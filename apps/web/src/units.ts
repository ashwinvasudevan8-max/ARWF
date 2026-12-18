/**
 * Unit arithmetic, so a Multiply or Divide can work out the unit of its result:
 *   km ÷ h = km/h      km/h × h = km      km ÷ km/h = h      kg × m/s² = kg·m/s²
 *
 * A unit is read as a list of symbols with powers, e.g. "m/s²" is m¹ s⁻². Symbols are
 * kept exactly as typed: "km" and "m" are different symbols, and nothing is converted
 * (so km ÷ m stays "km/m", it does not become 1000). Units that cancel out completely
 * (km ÷ km) give "", meaning "no unit".
 *
 * Understood when typing: "/" for divide; a space, "·", "*" or "×" between symbols; powers
 * as ² ³ or ^2 (also negative, ^-1).
 */

/** Symbol → power, in the order the symbols first appear. */
type Powers = Map<string, number>;

const SUPERSCRIPT: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": "-",
};
const TO_SUPERSCRIPT: Record<string, string> = Object.fromEntries(
  Object.entries(SUPERSCRIPT).map(([sup, plain]) => [plain, sup]),
);

/** Read one side of a "/" (e.g. "kg·m") into powers, multiplied by `sign`. */
function addTerms(into: Powers, text: string, sign: 1 | -1) {
  for (const token of text.split(/[\s·*×]+/).filter(Boolean)) {
    // "s²" → "s^2" so both ways of writing a power read the same.
    const plain = token.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+$/, (sup) => `^${[...sup].map((c) => SUPERSCRIPT[c]).join("")}`);
    const match = plain.match(/^(.+?)(?:\^(-?\d+))?$/);
    if (!match?.[1] || match[1] === "1") continue;
    const power = (match[2] ? Number(match[2]) : 1) * sign;
    into.set(match[1], (into.get(match[1]) ?? 0) + power);
  }
}

/** "km/h" → { km: 1, h: -1 }. Everything after the first "/" is divided (a/b/c = a/(b·c)). */
export function parseUnit(unit: string): Powers {
  const powers: Powers = new Map();
  const [top = "", ...bottoms] = unit.split("/");
  addTerms(powers, top, 1);
  for (const bottom of bottoms) addTerms(powers, bottom, -1);
  return powers;
}

const power = (symbol: string, p: number) =>
  p === 1 ? symbol : `${symbol}${String(p).replace(/./g, (c) => TO_SUPERSCRIPT[c] ?? c)}`;

/** { km: 1, h: -1 } → "km/h"; { s: -1 } → "1/s"; nothing left → "". */
export function formatUnit(powers: Powers): string {
  const entries = [...powers].filter(([, p]) => p !== 0);
  const top = entries.filter(([, p]) => p > 0).map(([s, p]) => power(s, p));
  const bottom = entries.filter(([, p]) => p < 0).map(([s, p]) => power(s, -p));
  if (top.length === 0 && bottom.length === 0) return "";
  const numerator = top.length > 0 ? top.join("·") : "1";
  return bottom.length > 0 ? `${numerator}/${bottom.join("·")}` : numerator;
}

/** The unit of a × b × … */
export function multiplyUnits(units: string[]): string {
  const result: Powers = new Map();
  for (const unit of units) {
    for (const [symbol, p] of parseUnit(unit)) result.set(symbol, (result.get(symbol) ?? 0) + p);
  }
  return formatUnit(result);
}

/** The unit of n ÷ d. */
export function divideUnits(n: string, d: string): string {
  const inverse = formatUnit(new Map([...parseUnit(d)].map(([s, p]) => [s, -p])));
  return multiplyUnits([n, inverse]);
}
