import { z } from "zod";
import { MODIFIER_KINDS } from "./ports";

/**
 * The ARWF model file format, version 0.4.
 *
 * A model is a graph. Its nodes are Elements, Constants, Modifiers and Displays, plus
 * Sections (boxes that organise nodes; a Section can be turned into a reusable Function)
 * and Instances (copies of a Function). Links carry values from an output port to an input port.
 * The canvas, the API and the MCP server all read and write this one format.
 */

export const FORMAT_VERSION = "0.4";

const Id = z.string().min(1);

const Position = z.object({ x: z.number(), y: z.number() });

/** Fields every node has. `parent` puts a node inside a Section (or Function). */
const base = {
  id: Id,
  position: Position,
  parent: Id.optional(),
};

/**
 * A property of an Element. `value: null` means it is worked out from its links.
 * Inside a Function, numbers are only `hint`s (decision 0009): they preview the Function
 * while it is drawn, but an Instance never uses them; each Instance types its own values.
 */
export const AttributeSchema = z.object({
  id: Id,
  name: z.string(),
  value: z.number().nullable(),
  unit: z.string().optional(),
  hint: z.number().optional(),
});

/** A thing in the model (Spinoza's substance): a set of Attributes. */
export const ElementSchema = z.object({
  ...base,
  type: z.literal("element"),
  name: z.string(),
  attributes: z.array(AttributeSchema),
});

/** Acts on Attributes to produce a new value. Ports are defined in `MODIFIER_PORTS`. */
export const ModifierSchema = z.object({
  ...base,
  type: z.literal("modifier"),
  kind: z.enum(MODIFIER_KINDS),
  /** Optional name, e.g. "Average speed". New Modifiers get a numbered one ("Multiplier 1"). */
  name: z.string().optional(),
  /** When true, wires to and from this Modifier can't be added or removed ("Lock connections"). */
  locked: z.boolean().optional(),
});

export const DISPLAY_KINDS = ["value", "table"] as const;

/** Shows a value. Input port `value`. */
export const DisplaySchema = z.object({
  ...base,
  type: z.literal("display"),
  kind: z.enum(DISPLAY_KINDS),
  name: z.string(),
});

/**
 * A fixed value that never changes, such as g = 9.81 m/s². It has one output (`value`)
 * and no inputs, so nothing can work it out or override it.
 */
export const ConstantSchema = z.object({
  ...base,
  type: z.literal("constant"),
  name: z.string(),
  value: z.number(),
  unit: z.string().optional(),
});

/**
 * A box drawn around nodes to organise them (Figma: Section). Its size is fixed; nodes
 * belong to it by naming it as their `parent`. With `function: true` it is a **Function**:
 * the single definition of a reusable formula, which can be collapsed into one card (f(x))
 * and placed as Instances.
 */
export const SectionSchema = z.object({
  ...base,
  type: z.literal("section"),
  name: z.string(),
  size: z.object({ width: z.number().positive(), height: z.number().positive() }),
  function: z.boolean().optional(),
  /** Functions only: shown as one card with a row per Element inside. */
  collapsed: z.boolean().optional(),
});

/**
 * A copy of a Function (Figma: instance). It shares the Function's logic but keeps its own
 * values: `values` holds the ones that differ, keyed "innerNode.attribute". Its ports are
 * the Function's Element rows, written "innerNode/attribute".
 */
export const InstanceSchema = z.object({
  ...base,
  type: z.literal("instance"),
  /** The id of the Function (a Section with `function: true`). */
  of: Id,
  name: z.string().optional(),
  /** The values typed on this Instance (its Inputs), keyed "innerNode.attribute". */
  values: z.record(z.string(), z.number().nullable()).optional(),
  /**
   * Values set to Input or Computed in Properties, keyed like `values`. Without an entry a
   * value switches by itself: Computed as soon as the typed values are enough to work it out.
   */
  modes: z.record(z.string(), z.enum(["input", "computed"])).optional(),
  /** Shown as one card (default) or opened to show its insides, read-only. */
  collapsed: z.boolean().optional(),
});

export const NodeSchema = z.discriminatedUnion("type", [
  ElementSchema,
  ModifierSchema,
  DisplaySchema,
  ConstantSchema,
  SectionSchema,
  InstanceSchema,
]);

/** A port on a node: an Attribute id on an Element, or a named port on a Modifier/Display. */
export const PortRefSchema = z.object({ node: Id, port: Id });

export const LinkSchema = z.object({
  id: Id,
  from: PortRefSchema,
  to: PortRefSchema,
});

export const ModelSchema = z.object({
  arwf: z.literal(FORMAT_VERSION),
  id: Id,
  name: z.string(),
  description: z.string().optional(),
  nodes: z.array(NodeSchema),
  links: z.array(LinkSchema),
});

export type Attribute = z.infer<typeof AttributeSchema>;
export type ElementNode = z.infer<typeof ElementSchema>;
export type ModifierNode = z.infer<typeof ModifierSchema>;
export type DisplayNode = z.infer<typeof DisplaySchema>;
export type ConstantNode = z.infer<typeof ConstantSchema>;
export type SectionNode = z.infer<typeof SectionSchema>;
export type InstanceNode = z.infer<typeof InstanceSchema>;
export type ModelNode = z.infer<typeof NodeSchema>;
export type PortRef = z.infer<typeof PortRefSchema>;
export type Link = z.infer<typeof LinkSchema>;
export type Model = z.infer<typeof ModelSchema>;
