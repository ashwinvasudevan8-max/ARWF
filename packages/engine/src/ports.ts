/** The kinds of Modifier, and the input ports each one has. */
export const MODIFIER_KINDS = ["add", "subtract", "multiply", "divide"] as const;
export type ModifierKind = (typeof MODIFIER_KINDS)[number];

export interface PortSpec {
  id: string;
  /** Short label drawn on the port, e.g. "N". */
  label: string;
  /** Used in messages, e.g. "N (numerator)". */
  name: string;
  /** Whether several wires may connect to this port. */
  multiple: boolean;
  /** Whether at least one wire must connect to this port. */
  required: boolean;
}

/** Every Modifier has a single output port with this id. */
export const OUTPUT_PORT = "result";

/** Every Display has a single input port with this id. */
export const DISPLAY_PORT = "value";

/** Every Constant has a single output port with this id. */
export const CONSTANT_PORT = "value";

export const MODIFIER_PORTS: Record<ModifierKind, PortSpec[]> = {
  divide: [
    { id: "n", label: "N", name: "N (numerator)", multiple: false, required: true },
    { id: "d", label: "D", name: "D (denominator)", multiple: false, required: true },
  ],
  multiply: [
    { id: "a", label: "", name: "input 1", multiple: false, required: true },
    { id: "b", label: "", name: "input 2", multiple: false, required: true },
  ],
  add: [{ id: "in", label: "", name: "the input", multiple: true, required: true }],
  subtract: [
    { id: "p", label: "P", name: "P (added)", multiple: true, required: true },
    { id: "n", label: "N", name: "N (subtracted)", multiple: true, required: false },
  ],
};
