/**
 * The Equations view: the model written out as text instead of drawn as nodes (Ashwin,
 * 2026-10-18: "only the equations, more textual than the canvas").
 *
 *   Page   one group under another, each with Given lines and numbered Steps:
 *            1  Velocity = g × Time = 9.81 m/s² × 2 s = 19.62 m/s
 *   Flow   the same text in columns, Given → Step 1 → Step 2 …, with the Modifier's name
 *          under each step
 *
 * Typed values (green, underlined) can be changed right here; they change the model just
 * like typing on the canvas, so Undo works the same. Computed results are bold violet;
 * Constants are grey and marked "constant". Everything is read from the canvas model.
 */
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { COPY } from "../copy";
import { fromCopyId } from "../flow";
import { format, useModel } from "../ModelContext";
import { functionOf } from "../nodes/valueView";
import { Switch } from "../shell/Switch";
import { buildEquations, type EquationGroup, type Given, type Step, stepColumns, type Term } from "./equations";

export type EquationsLayout = "page" | "flow";

interface Props {
  modelName: string;
  layout: EquationsLayout;
  onLayout: (layout: EquationsLayout) => void;
  /** Clicking a name shows that node in the Layers panel (the canvas is left as it is). */
  onReveal: (node: string) => void;
}

/** Lets every name in the view reveal its node without passing the action through each part. */
const RevealContext = createContext<(node: string) => void>(() => {});

export function EquationsView({ modelName, layout, onLayout, onReveal }: Props) {
  const { nodes, edges, result, updateNode } = useModel();
  const groups = useMemo(() => buildEquations(modelName, nodes, edges, result), [modelName, nodes, edges, result]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  /**
   * Change a typed value. A copy inside an Instance stores it on the Instance; inside a
   * Function the number is a hint (decision 0009).
   */
  const edit = (given: Given, value: number) => {
    const copy = fromCopyId(given.node);
    if (copy) {
      const key = `${copy.inner}.${given.attribute}`;
      updateNode(copy.instance, (n) => (n.type === "instance" ? { ...n, values: { ...n.values, [key]: value } } : n));
      return;
    }
    const inFunction = functionOf(byId.get(given.node)?.data.node ?? {}, byId);
    updateNode(given.node, (n) =>
      n.type === "element"
        ? {
            ...n,
            attributes: n.attributes.map((a) =>
              a.id !== given.attribute ? a : inFunction ? { ...a, value: null, hint: value } : { ...a, value },
            ),
          }
        : n,
    );
  };

  return (
    <RevealContext.Provider value={onReveal}>
      <main className="canvas equations" aria-label={COPY.equationsTitle}>
        <div className="eq-bar">
          <h1 className="eq-title">{COPY.equationsTitle}</h1>
          <Switch
            label={COPY.layoutLabel}
            options={[
              { id: "page", label: COPY.layouts.page },
              { id: "flow", label: COPY.layouts.flow },
            ]}
            value={layout}
            onChange={onLayout}
          />
        </div>
        <div className={`eq-scroll ${layout}`}>
          <div className="eq-content">
            {groups.length === 0 && <p className="hint-box">{COPY.equationsEmpty}</p>}
            {groups.map((group) => (
              <GroupView key={group.id} group={group} layout={layout} onEdit={edit} />
            ))}
            {groups.length > 0 && (
              <p className="eq-legend">{layout === "page" ? COPY.equationsLegend : COPY.flowLegend}</p>
            )}
          </div>
        </div>
      </main>
    </RevealContext.Provider>
  );
}

function GroupView({
  group,
  layout,
  onEdit,
}: {
  group: EquationGroup;
  layout: EquationsLayout;
  onEdit: (given: Given, value: number) => void;
}) {
  const [showSteps, setShowSteps] = useState(false);
  const headingId = `eq-${group.id}`;
  const note =
    group.type === "instance"
      ? group.of && COPY.instanceOf(group.of)
      : group.type === "model"
        ? undefined
        : COPY.groupNotes[group.type];
  const isInstance = group.type === "instance";
  // An Instance shows only the values you can change; its Constants are the Function's.
  const givens = isInstance ? group.givens.filter((g) => g.kind === "input") : group.givens;
  const stepsShown = !isInstance || showSteps;

  return (
    <section className={`eq-group ${group.type}`} aria-labelledby={headingId}>
      <header className="eq-group-head">
        <h2 id={headingId}>{group.title}</h2>
        {note && <span className="eq-note">{note}</span>}
      </header>

      {layout === "page" ? (
        <>
          {givens.length > 0 && (
            <div className="eq-block">
              {!isInstance && <h3 className="eq-label">{COPY.given}</h3>}
              <ul className="eq-lines">
                {givens.map((g) => (
                  <GivenLine key={g.key} given={g} onEdit={onEdit} />
                ))}
              </ul>
            </div>
          )}
          {isInstance && (
            <ul className="eq-lines">
              {group.results.map((r) => (
                <li key={r.name} className="eq-line">
                  <TermName term={r} /> <Op>=</Op> <Result term={r} />
                </li>
              ))}
            </ul>
          )}
          {stepsShown && group.steps.length > 0 && (
            <div className="eq-block">
              <h3 className="eq-label">{COPY.steps}</h3>
              <ol className="eq-lines eq-steps">
                {group.steps.map((s, i) => (
                  <StepLine key={s.id} step={s} number={i + 1} />
                ))}
              </ol>
            </div>
          )}
          {stepsShown && group.checks.length > 0 && (
            <div className="eq-block">
              <h3 className="eq-label">{COPY.checks}</h3>
              <ul className="eq-lines eq-steps">
                {group.checks.map((s) => (
                  <StepLine key={s.id} step={s} check />
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <FlowGroup group={group} givens={givens} stepsShown={stepsShown} onEdit={onEdit} />
      )}

      {isInstance && group.steps.length + group.checks.length > 0 && (
        <button type="button" className="link-button" aria-expanded={showSteps} onClick={() => setShowSteps((s) => !s)}>
          {showSteps ? COPY.hideSteps : COPY.showSteps}
        </button>
      )}
    </section>
  );
}

/** Flow layout: Given → Step 1 → Step 2 … as columns (an Instance shows its results in one row). */
function FlowGroup({
  group,
  givens,
  stepsShown,
  onEdit,
}: {
  group: EquationGroup;
  givens: Given[];
  stepsShown: boolean;
  onEdit: (given: Given, value: number) => void;
}) {
  const columns = stepsShown ? stepColumns(group.steps) : [];
  return (
    <>
      <div className="eq-flow">
        <FlowColumn
          title={isInstanceRow(group) ? undefined : COPY.given}
          last={columns.length === 0 && !hasResults(group)}
        >
          <ul className="eq-lines">
            {givens.map((g) => (
              <GivenLine key={g.key} given={g} onEdit={onEdit} />
            ))}
          </ul>
        </FlowColumn>
        {isInstanceRow(group) && (
          <FlowColumn last={columns.length === 0}>
            <ul className="eq-lines">
              {group.results.map((r) => (
                <li key={r.name} className="eq-line">
                  <TermName term={r} /> <Op>=</Op> <Result term={r} />
                </li>
              ))}
            </ul>
          </FlowColumn>
        )}
        {columns.map((column, i) => (
          <FlowColumn key={column[0]?.id} title={COPY.step(i + 1)} last={i === columns.length - 1}>
            {column.map((s) => (
              <FlowStep key={s.id} step={s} />
            ))}
          </FlowColumn>
        ))}
      </div>
      {stepsShown && group.checks.length > 0 && (
        <div className="eq-flow">
          <FlowColumn title={COPY.checks} last>
            {group.checks.map((s) => (
              <FlowStep key={s.id} step={s} check />
            ))}
          </FlowColumn>
        </div>
      )}
    </>
  );
}

const isInstanceRow = (group: EquationGroup) => group.type === "instance";
const hasResults = (group: EquationGroup) => group.type === "instance" && group.results.length > 0;

function FlowColumn({ title, last, children }: { title?: string; last: boolean; children: ReactNode }) {
  return (
    <div className="eq-column">
      {title && (
        <h3 className="eq-label eq-column-title">
          {title}
          {!last && (
            <span className="eq-arrow" aria-hidden="true">
              →
            </span>
          )}
        </h3>
      )}
      {!title && !last && (
        <span className="eq-arrow row" aria-hidden="true">
          →
        </span>
      )}
      {children}
    </div>
  );
}

/** "Time = 2 s" with the number editable, or "g = 9.81 m/s²  constant". */
function GivenLine({ given, onEdit }: { given: Given; onEdit: (given: Given, value: number) => void }) {
  const term: Term = { name: given.name, kind: given.kind, value: given.value, unit: given.unit, node: given.node };
  const note = given.kind === "constant" ? COPY.constantNote : undefined;
  return (
    <li className="eq-line given">
      <span className="eq-given-text">
        <TermName term={term} /> <Op>=</Op>{" "}
        {given.kind === "input" ? (
          <NumberField
            value={given.value}
            label={given.group ? `${given.group} ${given.name} value` : `${given.name} value`}
            onCommit={(v) => onEdit(given, v)}
          />
        ) : (
          <span className="eq-value constant">{format(given.value)}</span>
        )}
        {given.unit && <span className={`eq-unit ${given.kind}`}> {given.unit}</span>}
      </span>
      {note && <span className="eq-note">{note}</span>}
    </li>
  );
}

/** One numbered step on the Page: names, then values, then the result. */
function StepLine({ step, number, check = false }: { step: Step; number?: number; check?: boolean }) {
  return (
    <li className="eq-line step">
      {number !== undefined && (
        <span className="eq-step-number" aria-hidden="true">
          {number}
        </span>
      )}
      <span className="eq-step-text">
        <TermName term={step.name} /> <Op>=</Op> <Names step={step} />
        {!step.error && (
          <>
            {" "}
            <Op>=</Op> <Values step={step} /> <Op>=</Op> <Result term={step.result} />
          </>
        )}
        <StepNote step={step} check={check} />
      </span>
    </li>
  );
}

/** One step in a Flow column: names; then values; then the result; then the Modifier's name. */
function FlowStep({ step, check = false }: { step: Step; check?: boolean }) {
  return (
    <div className="eq-flow-step">
      <div className="eq-line">
        <TermName term={step.name} /> <Op>=</Op> <Names step={step} />
      </div>
      {!step.error && (
        <>
          <div className="eq-line eq-values">
            <Op>=</Op> <Values step={step} />
          </div>
          <div className="eq-line">
            <Op>=</Op> <Result term={step.result} />
          </div>
        </>
      )}
      <StepNote step={step} check={check} />
      <div className="eq-modifier">{step.modifier}</div>
    </div>
  );
}

/** A step's problem (it couldn't be worked out, or a check disagrees), or "agrees" for a check. */
function StepNote({ step, check }: { step: Step; check: boolean }) {
  if (step.error) return <span className="eq-issue error">{step.error}</span>;
  if (step.warning) return <span className="eq-issue warning">{step.warning}</span>;
  return check ? <span className="eq-note">{COPY.checkAgrees}</span> : null;
}

function Names({ step }: { step: Step }) {
  return (
    <>
      {step.parts.map(({ op, term }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the same name can be wired in twice
        <span key={i}>
          {op && (
            <>
              <Op>{op}</Op>{" "}
            </>
          )}
          <TermName term={term} />{" "}
        </span>
      ))}
    </>
  );
}

function Values({ step }: { step: Step }) {
  return (
    <span className="eq-values-text">
      {step.parts.map(({ op, term }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the same value can be wired in twice
        <span key={i}>
          {op && `${op} `}
          {withUnit(term)}{" "}
        </span>
      ))}
    </span>
  );
}

const withUnit = (term: Term) => (term.unit ? `${format(term.value)} ${term.unit}` : format(term.value));

/** A name coloured by what it is: typed (green), computed (violet) or constant (grey). */
function TermName({ term }: { term: Term }) {
  const reveal = useContext(RevealContext);
  const { node } = term;
  if (!node) return <span className={`eq-term ${term.kind}`}>{term.name}</span>;
  // A plain-looking button: click (or Enter) shows this node in Layers.
  return (
    <button
      type="button"
      className={`eq-term ${term.kind}`}
      title={COPY.revealInLayers}
      aria-label={`${term.name}. ${COPY.revealInLayers}`}
      onClick={() => reveal(node)}
    >
      {term.name}
    </button>
  );
}

function Result({ term }: { term: Term }) {
  return <strong className={`eq-result ${term.kind}`}>{withUnit(term)}</strong>;
}

function Op({ children }: { children: ReactNode }) {
  return <span className="eq-op">{children}</span>;
}

/**
 * A typed number you can change in place. The model updates as you type a valid number;
 * clearing the box and leaving it puts the old number back (an empty Input would turn it
 * into a Computed value, which is a canvas decision, not a typo).
 */
function NumberField({ value, label, onCommit }: { value: number; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? format(value);
  return (
    <input
      className="eq-number"
      type="text"
      inputMode="decimal"
      value={shown}
      size={Math.max(shown.length, 1)}
      aria-label={label}
      onFocus={(e) => {
        setDraft(format(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        const number = Number(e.target.value);
        if (e.target.value.trim() !== "" && Number.isFinite(number)) onCommit(number);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }}
    />
  );
}
