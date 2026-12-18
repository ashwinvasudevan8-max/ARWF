import { z } from "zod";
import { type Model, ModelSchema } from "./schema";

/** In 0.1 every Modifier had inputs `a` and `b`. */
const PORT_RENAMES_FROM_0_1: Record<string, Record<string, string>> = {
  divide: { a: "n", b: "d" },
  subtract: { a: "p", b: "n" },
  add: { a: "in", b: "in" },
};

const Version01 = z.looseObject({
  arwf: z.literal("0.1"),
  nodes: z.array(z.looseObject({ id: z.string(), kind: z.string().optional() })),
  links: z.array(z.looseObject({ to: z.looseObject({ node: z.string(), port: z.string() }) })),
});

function upgradeFrom01(data: z.infer<typeof Version01>) {
  const kinds = new Map(data.nodes.map((n) => [n.id, n.kind ?? ""]));
  const links = data.links.map((link) => {
    const port = PORT_RENAMES_FROM_0_1[kinds.get(link.to.node) ?? ""]?.[link.to.port];
    return port ? { ...link, to: { ...link.to, port } } : link;
  });
  return { ...data, arwf: "0.2", links };
}

/** Rough sizes of each kind of card, used to fit a Section around old groups. */
const CARD_SIZE: Record<string, { width: number; height: number }> = {
  element: { width: 236, height: 150 },
  constant: { width: 236, height: 150 },
  modifier: { width: 232, height: 64 },
  display: { width: 180, height: 100 },
};
const SECTION_PADDING = 40;

type Raw = Record<string, unknown> & { id: string };
type RawLink = { id: string; from: { node: string; port: string }; to: { node: string; port: string } };

/**
 * 0.2 → 0.3. In 0.2 a group (like Moving Body) was an Element that other nodes named as their
 * parent. In 0.3 it is a Section (Ashwin, 2026-10-18: a plain Section, not yet a Function),
 * sized to fit around what is inside it. If the group had Attributes of its own, each becomes
 * an Element inside the Section and its wires move with it. `collapsed` is dropped.
 */
function upgradeFrom02(data: { nodes: Raw[]; links: RawLink[] } & Record<string, unknown>) {
  const parents = new Set(data.nodes.map((n) => n.parent).filter((p): p is string => typeof p === "string"));
  const nodes: Raw[] = [];
  const moved = new Map<string, string>(); // "group|attribute" → new Element id
  for (const node of data.nodes) {
    const { collapsed: _dropped, ...rest } = node;
    if (node.type !== "element" || !parents.has(node.id)) {
      nodes.push(rest as Raw);
      continue;
    }
    const position = node.position as { x: number; y: number };
    const attributes = (node.attributes as { id: string; name: string }[] | undefined) ?? [];
    attributes.forEach((attribute, i) => {
      const id = `${node.id}-${attribute.id}`;
      moved.set(`${node.id}|${attribute.id}`, id);
      nodes.push({
        id,
        type: "element",
        name: attribute.name,
        parent: node.id,
        position: { x: position.x, y: position.y + i * 190 },
        attributes: [{ ...attribute, id: "value" }],
      });
    });
    nodes.push({ id: node.id, type: "section", name: node.name, position, size: { width: 1, height: 1 } });
  }
  // Fit each new Section around its members.
  for (const section of nodes.filter((n) => n.type === "section")) {
    const members = nodes.filter((n) => n.parent === section.id);
    if (members.length === 0) continue;
    const boxes = members.map((m) => {
      const p = m.position as { x: number; y: number };
      const size = CARD_SIZE[m.type as string] ?? { width: 200, height: 120 };
      return { left: p.x, top: p.y, right: p.x + size.width, bottom: p.y + size.height };
    });
    const left = Math.min(...boxes.map((b) => b.left)) - SECTION_PADDING;
    const top = Math.min(...boxes.map((b) => b.top)) - SECTION_PADDING;
    section.position = { x: left, y: top };
    section.size = {
      width: Math.max(...boxes.map((b) => b.right)) + SECTION_PADDING - left,
      height: Math.max(...boxes.map((b) => b.bottom)) + SECTION_PADDING - top,
    };
  }
  const redirect = (end: { node: string; port: string }) => {
    const id = moved.get(`${end.node}|${end.port}`);
    return id ? { node: id, port: "value" } : end;
  };
  const links = data.links.map((l) => ({ ...l, from: redirect(l.from), to: redirect(l.to) }));
  return { ...data, arwf: "0.3", nodes, links };
}

const Version02 = z.looseObject({
  arwf: z.literal("0.2"),
  nodes: z.array(z.looseObject({ id: z.string() })),
  links: z.array(z.any()),
});

const Version03 = z.looseObject({
  arwf: z.literal("0.3"),
  nodes: z.array(z.looseObject({ id: z.string() })),
  links: z.array(z.any()),
});

type RawAttribute = { id: string; value: number | null } & Record<string, unknown>;

/**
 * 0.3 → 0.4 (decision 0009). Numbers inside a Function become hints. So that every Instance
 * still gives the same results, it gets the Function's numbers as its own typed values
 * wherever it hadn't typed one itself.
 */
function upgradeFrom03(data: { nodes: Raw[] } & Record<string, unknown>) {
  const functions = new Set(data.nodes.filter((n) => n.type === "section" && n.function).map((n) => n.id));
  const typed = new Map<string, Record<string, number>>(); // Function id → "member.attribute" → number
  const nodes = data.nodes.map((node) => {
    const parent = node.parent as string | undefined;
    if (node.type !== "element" || !parent || !functions.has(parent)) return node;
    const values = typed.get(parent) ?? {};
    typed.set(parent, values);
    const attributes = (node.attributes as RawAttribute[]).map((a) => {
      if (a.value === null) return a;
      values[`${node.id}.${a.id}`] = a.value;
      return { ...a, value: null, hint: a.value };
    });
    return { ...node, attributes };
  });
  const upgraded = nodes.map((node) =>
    node.type === "instance"
      ? { ...node, values: { ...typed.get(node.of as string), ...(node.values as Record<string, number | null>) } }
      : node,
  );
  return { ...data, arwf: "0.4", nodes: upgraded };
}

/**
 * Parse unknown data (e.g. a loaded .arwf.json file) into a Model, or throw with details.
 * Files saved in older format versions are upgraded first (0.1 → 0.2 → 0.3 → 0.4).
 */
export function parseModel(data: unknown): Model {
  const old01 = Version01.safeParse(data);
  const as02 = old01.success ? upgradeFrom01(old01.data) : data;
  const old02 = Version02.safeParse(as02);
  const as03 = old02.success ? upgradeFrom02(old02.data as never) : as02;
  const old03 = Version03.safeParse(as03);
  return ModelSchema.parse(old03.success ? upgradeFrom03(old03.data as never) : as03);
}
