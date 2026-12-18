import { MESSAGES } from "./messages";
import type { InstanceNode, Link, Model, ModelNode, PortRef } from "./schema";

/**
 * Instances of Functions, worked out by copying.
 *
 * An Instance has no logic of its own: to solve it, every node inside its Function is copied
 * with a new id "instance~node", it takes the values typed on the Instance (the Function's
 * own numbers are only hints), and the wires between those nodes are copied too. Wires to the Instance's ports
 * ("node/attribute") are moved onto the matching copy. The result is an ordinary model the
 * solver already understands, so values come back keyed by the copies' ids, e.g.
 * "fall-1~time.value".
 */

/** The id of the copy of `inner` inside `instance`. */
export const copyId = (instance: string, inner: string) => `${instance}~${inner}`;

/** For a copy's id, which Instance and which node of the Function it came from. */
export function fromCopyId(id: string): { instance: string; inner: string } | undefined {
  const at = id.indexOf("~");
  return at > 0 ? { instance: id.slice(0, at), inner: id.slice(at + 1) } : undefined;
}

/** An Instance port "node/attribute" → the copy it stands for. */
function portOnCopy(instance: string, port: string): PortRef | undefined {
  const at = port.indexOf("/");
  return at > 0 ? { node: copyId(instance, port.slice(0, at)), port: port.slice(at + 1) } : undefined;
}

/** Everything inside a Function (direct members; Sections are not nested). */
export const membersOf = (model: Model, functionId: string) => model.nodes.filter((n) => n.parent === functionId);

/** Instances inside Functions are expanded again, up to this depth (stops a Function containing itself). */
const MAX_DEPTH = 5;

/**
 * The model with every Instance replaced by copies of its Function's nodes, plus problems
 * found on the way (an Instance of something that isn't a Function). Sections stay in the
 * result; the solver ignores them.
 */
export function expandInstances(model: Model): { model: Model; problems: { node: string; message: string }[] } {
  const problems: { node: string; message: string }[] = [];
  let current = model;
  for (let depth = 0; depth < MAX_DEPTH && current.nodes.some((n) => n.type === "instance"); depth++) {
    current = expandOnce(current, problems);
  }
  for (const n of current.nodes) {
    if (n.type === "instance") problems.push({ node: n.id, message: MESSAGES.instanceTooDeep() });
  }
  return { model: { ...current, nodes: current.nodes.filter((n) => n.type !== "instance") }, problems };
}

function expandOnce(model: Model, problems: { node: string; message: string }[]): Model {
  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  const nodes: ModelNode[] = [];
  const links: Link[] = [];
  const instances = model.nodes.filter((n): n is InstanceNode => n.type === "instance");

  for (const node of model.nodes) if (node.type !== "instance") nodes.push(node);

  for (const instance of instances) {
    const fn = byId.get(instance.of);
    if (fn?.type !== "section" || !fn.function) {
      problems.push({ node: instance.id, message: MESSAGES.notAFunction() });
      nodes.push(instance);
      continue;
    }
    const members = membersOf(model, fn.id);
    const inside = new Set(members.map((m) => m.id));
    for (const member of members) {
      const copy = {
        ...member,
        id: copyId(instance.id, member.id),
        parent: instance.id,
        // Placed where it sits inside the Function, but relative to the Instance.
        position: {
          x: instance.position.x + member.position.x - fn.position.x,
          y: instance.position.y + member.position.y - fn.position.y,
        },
      } as ModelNode;
      // The Function's numbers are only hints (decision 0009): a copy has the values typed
      // on its Instance and nothing else; the rest are left for the solver to work out.
      if (copy.type === "element") {
        copy.attributes = copy.attributes.map((a) => ({
          ...a,
          value: instance.values?.[`${member.id}.${a.id}`] ?? null,
        }));
      }
      nodes.push(copy);
    }
    // Wires inside the Function are copied into the Instance.
    for (const link of model.links) {
      if (inside.has(link.from.node) && inside.has(link.to.node)) {
        links.push({
          id: copyId(instance.id, link.id),
          from: { node: copyId(instance.id, link.from.node), port: link.from.port },
          to: { node: copyId(instance.id, link.to.node), port: link.to.port },
        });
      }
    }
  }

  // Wires to and from an Instance's ports move onto the matching copy.
  const isInstance = new Set(instances.map((i) => i.id));
  for (const link of model.links) {
    const from = isInstance.has(link.from.node) ? portOnCopy(link.from.node, link.from.port) : link.from;
    const to = isInstance.has(link.to.node) ? portOnCopy(link.to.node, link.to.port) : link.to;
    if (from && to) links.push({ ...link, from, to });
  }
  return { ...model, nodes, links };
}
