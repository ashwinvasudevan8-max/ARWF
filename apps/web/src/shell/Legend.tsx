/**
 * The small floating legend in the top-right of the canvas.
 *
 * It names the value colours (Input = typed by you, Computed = solved by the model,
 * Constant = a fixed value) and holds the Labels switch: on, every wire shows the value
 * it carries. The switch is remembered in this browser.
 */
import { COPY } from "../copy";

export function Legend({ labels, onToggleLabels }: { labels: boolean; onToggleLabels: () => void }) {
  return (
    <div className="legend">
      <span className="legend-title">Values</span>
      <span className="tag input with-dot">Input</span>
      <span className="tag computed with-dot">Computed</span>
      <span className="tag constant with-dot">Constant</span>
      <span className="legend-divider" aria-hidden="true" />
      <span className="legend-title" id="labels-switch-label">
        Labels
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={labels}
        aria-labelledby="labels-switch-label"
        className="switch"
        title={COPY.labelsTooltip}
        onClick={onToggleLabels}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}
