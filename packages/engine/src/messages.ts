/**
 * Every error and warning the engine can report, in one place.
 *
 * Each message has an id (E01, E02…) that matches a row in the "ARWF copy review" table
 * in Airtable, where Ashwin reviews the wording. To change a message, edit it here and
 * keep the id; the canvas, the Issues list and the API all show the same text.
 */
export const MESSAGES = {
  /** E01: a wire points at a node that no longer exists (a broken file). */
  unknownNode: (node: string) => `Unknown node "${node}".`,
  /** E02: a wire points at an Attribute the Element does not have (a broken file). */
  unknownAttribute: (element: string, attribute: string) => `"${element}" has no attribute "${attribute}".`,
  /** E03: an Element value is empty and nothing is wired into it. */
  needsValue: (attribute: string) => `Enter a value for ${attribute}, or connect something to it.`,
  /** E04: the loop has too few typed values to solve this one. */
  notEnoughValues: (attribute: string) => `Not enough values to work out ${attribute}. Enter one more value.`,
  /** E05: a Display has no wire yet. */
  displayNotConnected: () => "Connect a node first.",
  /** E06: a Display has more than one wire. */
  displayTooManyWires: (count: number) => `A display takes one wire, but ${count} are connected.`,
  /** E07: a wire starts from a Modifier input instead of its output (a broken file). */
  wireFromInput: (port: string) => `"${port}" is an input. Wires must start from the output.`,
  /** E08: a required Modifier input has no wire yet. */
  inputNotConnected: (port: string) => `Connect a node to ${port} first.`,
  /** E09: a single-wire Modifier input has several wires. */
  inputTooManyWires: (port: string, count: number) => `${port} takes one wire, but ${count} are connected.`,
  /** E12: an Element's value has more than one wire into it (it takes one). */
  attributeTooManyWires: (attribute: string, count: number) =>
    `${attribute} takes one wire, but ${count} are connected. Unlink the extra ones.`,
  /** E10: Divide with D = 0. */
  divideByZero: () => "Cannot divide by zero.",
  /** E11: a value is needed to work itself out (a loop with no way in). */
  loop: () => "This value depends on itself.",
  /** E13: an Instance points at something that isn't a Function (it was deleted or un-converted). */
  notAFunction: () => "This instance's function no longer exists.",
  /** E14: Functions inside Functions went too deep (or a Function contains an Instance of itself). */
  instanceTooDeep: () => "Functions are nested too deeply, or a function contains itself.",
  /** E15: an Instance value is set to Computed, but nothing drawn in its Function works it out. */
  noFormula: () => "Can't compute. No formula available.",
  /** W01 (warning): a typed value disagrees with what the wired logic gives. */
  typedDisagrees: (typed: number, computed: number) => `You typed ${typed}, but the connected logic gives ${computed}.`,
} as const;
