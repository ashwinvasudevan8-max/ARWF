/**
 * A two-or-more-way switch ("segmented control"), as in the top bar's Canvas | Equations
 * and the Equations view's Page | Flow. The chosen option is a white raised tile; screen
 * readers hear it as a pressed button, so the choice isn't shown by colour only (WCAG 1.4.1).
 */
interface SwitchProps<T extends string> {
  /** What the switch chooses, for screen readers (e.g. "View"). */
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Switch<T extends string>({ label, options, value, onChange }: SwitchProps<T>) {
  return (
    <fieldset className="segmented" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={o.id === value ? "active" : ""}
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </fieldset>
  );
}
