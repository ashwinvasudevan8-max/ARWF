/**
 * The compact card for a collapsed Function or an Instance: one Value + Unit row per
 * Element inside it, so its values can be read, typed and wired without opening it.
 *
 *     [f(x)| Falling body |+]                       the same name pill as the open frame;
 *   ┌─────────────────────────────────────────────┐  + opens it again
 *   ●│ TIME          2              │ UNIT  s     │●  each row is a port: "element/attribute"
 *   ●│ FALL DISTANCE = 19.62        │ UNIT  m     │●
 *   └─────────────────────────────────────────────┘
 *
 * For a Function the rows show hints and a grey preview. For an Instance they show the values
 * typed on it; values the typed ones are enough to work out lock as Computed (decision 0009).
 * Problems with anything inside show as a red sticker on the bottom edge.
 */
import { fromCopyId } from "@arwf/engine";
import { COPY } from "../copy";
import { KIND_LABEL } from "../describe";
import { type FlowNode, proxyPort } from "../flow";
import { useModel } from "../ModelContext";
import { ValueRow } from "./ElementCard";
import { FramePill } from "./FramePill";

interface Props {
  kind: "Function" | "Instance";
  name: string;
  /** The Elements inside: the Function's own, or an Instance's copies of them. */
  members: FlowNode[];
  selected: boolean;
  onToggle: () => void;
}

/** What a node inside is called on the sticker, without the Instance's name in front. */
function ownName(member: FlowNode) {
  const n = member.data.node;
  if (n.type === "modifier") return n.name || KIND_LABEL[n.kind];
  return "name" in n && n.name ? n.name : "";
}

export function FunctionCard({ kind, name, members, selected, onToggle }: Props) {
  const { result } = useModel();
  // Problems inside a collapsed card would be invisible, so they pop out as a sticker on its
  // bottom edge (Ashwin, 2026-10-18). Clicking it opens the card to show where they are.
  const byId = new Map(members.map((m) => [m.id, m]));
  const issues = result.errors.flatMap((i) => {
    const member = byId.get(i.node);
    return member ? [`${ownName(member)}: ${i.message}`] : [];
  });
  const [first] = issues;

  return (
    <div
      className={`node-card element-card group ${kind === "Instance" ? "instance" : "function"} ${selected ? "selected" : ""} ${issues.length > 0 ? "has-issues" : ""}`}
    >
      {/* Collapsed or open, a Function (or Instance) has the same pill and colours (Ashwin, 2026-10-18). */}
      <FramePill kind={kind === "Instance" ? "instance" : "function"} name={name} open={false} onToggle={onToggle} />
      {members.flatMap((member) => {
        const node = member.data.node;
        if (node.type !== "element") return [];
        // On an Instance the row's port names the Function's Element, not the copy.
        const inner = fromCopyId(member.id)?.inner ?? member.id;
        return node.attributes.map((attribute) => (
          <ValueRow
            key={`${member.id}/${attribute.id}`}
            owner={node}
            attribute={attribute}
            port={proxyPort(inner, attribute.id)}
            label={node.attributes.length === 1 ? node.name : `${node.name} ${attribute.name}`}
            locked={kind === "Instance"}
            connectable
          />
        ));
      })}
      {first && (
        <button
          type="button"
          className="nodrag issue-sticker"
          onClick={onToggle}
          title={issues.join("\n")}
          aria-label={`${issues.length === 1 ? first : COPY.issuesInside(issues.length)}. ${COPY.openToSee}`}
        >
          <span className="issue-mark" aria-hidden="true">
            !
          </span>
          {issues.length === 1 ? first : COPY.issuesInside(issues.length)}
        </button>
      )}
    </div>
  );
}
