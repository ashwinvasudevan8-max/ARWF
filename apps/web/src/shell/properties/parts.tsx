/**
 * Building blocks shared by the Properties views (Figma: "Sidebar · Right").
 *
 * Spacing follows the panel system: sections 20px apart, 8px between a title and its
 * content and between boxes; every box is 12px/10px padded with an 8px radius, and a
 * 28px slot on the right holds the link toggle (or stays empty) so right edges line up.
 *
 * Connections are live (Figma: "Connection link states"):
 * - click a box to choose what it connects to, from a searchable list;
 * - the link toggle outside the box unlinks (blue → grey, the box says "Not connected");
 *   clicking the grey toggle relinks the same connection, until you select something else;
 * - inputs that take many wires get "+ Add input"; outputs get "+ Connect output".
 * A locked Modifier shows all of this but nothing can be changed.
 */
import { type ReactNode, useState } from "react";
import { COPY } from "../../copy";
import { type Connection, type ConnectionOption, connectionOptions, destinationsOf, sourcesInto } from "../../describe";
import { MonoIcon } from "../../icons";
import { format, useModel } from "../../ModelContext";
import { ConnectionPicker } from "./ConnectionPicker";

/** "MODIFIER" eyebrow, a tinted icon tile, the title and a × that clears the selection. */
export function Identity(props: {
  eyebrow: string;
  icon: ReactNode;
  /** Tile colours, e.g. the Modifier kind's tint. */
  tint: string;
  title: ReactNode;
  tag?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="prop-section identity">
      <p className="prop-eyebrow">{props.eyebrow}</p>
      <div className="prop-header">
        <span className="prop-icon" style={{ background: props.tint }} aria-hidden="true">
          {props.icon}
        </span>
        <h2 className="prop-title">{props.title}</h2>
        {props.tag}
        <button
          type="button"
          className="prop-close"
          onClick={props.onClose}
          aria-label={COPY.deselect}
          title={COPY.deselect}
        >
          <MonoIcon name="close" size={16} />
        </button>
      </div>
      {props.children}
    </section>
  );
}

/** A titled section, with an optional count on the right (e.g. "Output connected to   1"). */
export function PropSection({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="prop-section">
      <h3 className="prop-section-title">
        <span>{title}</span>
        {count !== undefined && <span className="prop-count">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

/** A box plus the 28px slot on its right. */
export function Row({ children, slot }: { children: ReactNode; slot?: ReactNode }) {
  return (
    <div className="prop-row">
      {children}
      <span className="prop-slot">{slot}</span>
    </div>
  );
}

/** "120 km", or "—" when the value isn't known. */
export const valueText = (value: number | undefined, unit: string | undefined) =>
  value === undefined ? "—" : unit ? `${format(value)} ${unit}` : format(value);

/** The link toggle: blue = linked (click to unlink), grey = unlinked (click to relink). */
function LinkToggle(props: { linked: boolean; onClick?: () => void; locked: boolean; name: string }) {
  // An empty box with nothing to relink just says it isn't connected.
  const tip = props.locked ? COPY.locked : props.linked ? COPY.unlink : props.onClick ? COPY.relink : COPY.notConnected;
  return (
    <button
      type="button"
      className={`link-toggle ${props.linked ? "on" : ""}`}
      aria-pressed={props.linked}
      aria-label={`${tip} ${props.name}`}
      title={tip}
      disabled={props.locked || !props.onClick}
      onClick={props.onClick}
    >
      <MonoIcon name="link" size={16} />
    </button>
  );
}

/** Remembers wires you unlinked while this node is selected, so the grey toggle can relink them. */
function useUnlinked() {
  const [gone, setGone] = useState<Connection[]>([]);
  return {
    gone,
    remember: (c: Connection) => setGone((g) => [...g, c]),
    forget: (c: Connection) => setGone((g) => g.filter((x) => x.edgeId !== c.edgeId)),
  };
}

/** A box that opens the connection list when clicked, with the list underneath it. */
function PickerBox(props: {
  className: string;
  children: ReactNode;
  options: ConnectionOption[];
  current: string[];
  note: string;
  locked: boolean;
  onPick: (o: ConnectionOption) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="picker-anchor">
      <button
        type="button"
        className={`prop-box as-button ${props.className} ${open ? "open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={props.locked ? COPY.locked : COPY.chooseConnection}
        disabled={props.locked}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="prop-box-body">{props.children}</span>
        <MonoIcon name="chevron-down" size={14} />
      </button>
      {open && (
        <ConnectionPicker
          options={props.options}
          current={props.current}
          note={props.note}
          onClose={() => setOpen(false)}
          onPick={(o) => {
            setOpen(false);
            props.onPick(o);
          }}
        />
      )}
    </div>
  );
}

/** An outline "+ …" button that opens the connection list under itself. */
function AddButton(props: {
  label: string;
  options: ConnectionOption[];
  current: string[];
  note: string;
  locked: boolean;
  onPick: (o: ConnectionOption) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Row>
      <div className="picker-anchor">
        <button
          type="button"
          className="outline-button brand"
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={props.locked}
          title={props.locked ? COPY.locked : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          <MonoIcon name="add" size={16} />
          {props.label}
        </button>
        {open && (
          <ConnectionPicker
            options={props.options}
            current={props.current}
            note={props.note}
            onClose={() => setOpen(false)}
            onPick={(o) => {
              setOpen(false);
              props.onPick(o);
            }}
          />
        )}
      </div>
    </Row>
  );
}

/**
 * Everything wired into one input port: one box per wire (plus wires you just unlinked),
 * or a single "Not connected" box. Ports that take many wires also get "+ Add input".
 */
export function InputSlots(props: {
  nodeId: string;
  port: string;
  label: string;
  multiple: boolean;
  locked: boolean;
  /** False when the value is shown in its own box instead (Displays). */
  showValue?: boolean;
  /** The small label on a connected box; defaults to `label` (e.g. "N (numerator)"). */
  labelFor?: (c: Connection) => string;
}) {
  const showValue = props.showValue ?? true;
  const { nodes, edges, result, addWire, removeWire } = useModel();
  const memory = useUnlinked();
  const to = { node: props.nodeId, port: props.port };
  const wires = sourcesInto(props.nodeId, props.port, nodes, edges, result.values);
  const options = connectionOptions("source", props.nodeId, nodes, edges, result.values);
  const current = wires.map((w) => `${w.ref.node}.${w.ref.port}`);
  const unlinked = memory.gone.filter((g) => !current.includes(`${g.ref.node}.${g.ref.port}`));
  const pickerProps = { options, current, note: COPY.inputNote, locked: props.locked };

  const linkedBox = (w: Connection) => (
    <Row
      key={w.edgeId}
      slot={
        <LinkToggle
          linked
          locked={props.locked}
          name={w.name}
          onClick={() => {
            memory.remember(w);
            removeWire(w.edgeId);
          }}
        />
      }
    >
      <PickerBox {...pickerProps} className={w.kind} onPick={(o) => addWire(o.ref, to, w.edgeId)}>
        <span className="prop-box-label">{props.labelFor?.(w) ?? props.label}</span>
        <span className="prop-box-line">
          <span className="prop-box-name">{w.name}</span>
          {showValue && <span className="prop-box-value">{valueText(w.value, w.unit)}</span>}
        </span>
      </PickerBox>
    </Row>
  );

  const emptyBox = (key: string, remembered?: Connection) => (
    <Row
      key={key}
      slot={
        <LinkToggle
          linked={false}
          locked={props.locked}
          name={remembered?.name ?? props.label}
          onClick={
            remembered
              ? () => {
                  addWire(remembered.ref, to);
                  memory.forget(remembered);
                }
              : undefined
          }
        />
      }
    >
      <PickerBox
        {...pickerProps}
        className="empty"
        onPick={(o) => {
          addWire(o.ref, to);
          if (remembered) memory.forget(remembered);
        }}
      >
        <span className="prop-box-label">{props.label}</span>
        <span className="prop-box-muted">{COPY.notConnected}</span>
      </PickerBox>
    </Row>
  );

  return (
    <>
      {wires.map(linkedBox)}
      {/* A port that takes one wire shows at most one box. */}
      {(props.multiple || wires.length === 0) && unlinked.map((g) => emptyBox(g.edgeId, g))}
      {wires.length === 0 && unlinked.length === 0 && emptyBox("empty")}
      {props.multiple && (wires.length > 0 || unlinked.length > 0) && (
        <AddButton {...pickerProps} label={COPY.addInput} onPick={(o) => addWire(o.ref, to)} />
      )}
    </>
  );
}

/** Everything an output port is wired to, with link toggles, and "+ Connect output". */
export function OutputSlots(props: { nodeId: string; port: string; locked: boolean }) {
  const { nodes, edges, result, addWire, removeWire } = useModel();
  const memory = useUnlinked();
  const from = { node: props.nodeId, port: props.port };
  const wires = destinationsOf(props.nodeId, props.port, nodes, edges, result.values);
  const options = connectionOptions("destination", props.nodeId, nodes, edges, result.values);
  const current = wires.map((w) => `${w.ref.node}.${w.ref.port}`);
  const unlinked = memory.gone.filter((g) => !current.includes(`${g.ref.node}.${g.ref.port}`));

  const row = (c: Connection, linked: boolean) => (
    <Row
      key={c.edgeId}
      slot={
        <LinkToggle
          linked={linked}
          locked={props.locked}
          name={c.name}
          onClick={() => {
            if (linked) {
              memory.remember(c);
              removeWire(c.edgeId);
            } else {
              addWire(from, c.ref);
              memory.forget(c);
            }
          }}
        />
      }
    >
      <div className={`prop-box ${linked ? "neutral" : "empty"}`}>
        <span className="prop-box-line">
          <span className={`type-badge ${c.kind}`} aria-hidden="true">
            {c.type[0]}
          </span>
          <span className="prop-box-stack">
            <span className="prop-box-name small">{c.name}</span>
            <span className="prop-box-meta">
              {linked ? (
                <>
                  <span>{c.type}</span>
                  {c.type === "Element" && (
                    <span className={`tag ${c.kind}`}>{c.kind === "input" ? "Input" : "Computed"}</span>
                  )}
                </>
              ) : (
                <span>{COPY.notConnected}</span>
              )}
            </span>
          </span>
        </span>
      </div>
    </Row>
  );

  return (
    <>
      {wires.length === 0 && unlinked.length === 0 && <p className="prop-muted">{COPY.outputUnused}</p>}
      {wires.map((c) => row(c, true))}
      {unlinked.map((c) => row(c, false))}
      <AddButton
        options={options}
        current={current}
        note={COPY.outputNote}
        locked={props.locked}
        label={COPY.connectOutput}
        onPick={(o) => addWire(from, o.ref)}
      />
    </>
  );
}

/** Problems with the selected node, in words (WCAG 3.3.1). */
export function NodeIssues({ messages }: { messages: { level: "error" | "warning"; message: string }[] }) {
  if (messages.length === 0) return null;
  return (
    <ul className="issue-list">
      {messages.map((m) => (
        <li key={m.message} className={m.level}>
          {m.message}
        </li>
      ))}
    </ul>
  );
}
