/**
 * Undo and redo for the model.
 *
 * Every change to the model file is remembered as a snapshot. Changes that come quickly one
 * after another (a node being dragged, a number being typed) are merged into one step, so
 * Undo takes back the whole drag or the whole number, not one pixel or one digit.
 *
 * Only what is saved in the model file is undone (nodes, values, wires, names, sizes);
 * selection and zoom are not, as in Figma. Opening a file or an example starts afresh.
 */
import type { Model } from "@arwf/engine";
import { useCallback, useEffect, useRef, useState } from "react";

/** Changes closer together than this count as one step. */
const MERGE_MS = 600;
/** How many steps are kept. */
const LIMIT = 200;

export function useUndo(model: Model, restore: (model: Model) => void) {
  const past = useRef<string[]>([]);
  const future = useRef<string[]>([]);
  const present = useRef(JSON.stringify(model));
  const lastChange = useRef(0);
  // Set while Undo/Redo puts a snapshot back, so that change isn't recorded as a new step.
  const restoring = useRef(false);
  // Re-render when what can be undone changes (for the menu items).
  const [, setVersion] = useState(0);

  useEffect(() => {
    const now = JSON.stringify(model);
    if (now === present.current) {
      // Nothing really changed (e.g. the same file opened again): don't skip the next change.
      restoring.current = false;
      return;
    }
    if (restoring.current) {
      restoring.current = false;
      present.current = now;
      return;
    }
    const time = Date.now();
    if (time - lastChange.current > MERGE_MS) {
      past.current.push(present.current);
      if (past.current.length > LIMIT) past.current.shift();
    }
    lastChange.current = time;
    present.current = now;
    future.current = [];
    setVersion((v) => v + 1);
  }, [model]);

  const step = useCallback(
    (from: { current: string[] }, to: { current: string[] }) => {
      const snapshot = from.current.pop();
      if (snapshot === undefined) return;
      to.current.push(present.current);
      present.current = snapshot;
      restoring.current = true;
      // The next change starts a new step rather than merging into this one.
      lastChange.current = 0;
      restore(JSON.parse(snapshot) as Model);
      setVersion((v) => v + 1);
    },
    [restore],
  );

  const undo = useCallback(() => step(past, future), [step]);
  const redo = useCallback(() => step(future, past), [step]);

  /** Forget everything (a different file was opened). */
  const reset = useCallback(() => {
    past.current = [];
    future.current = [];
    // The opened model arrives as the next change; take it as the new starting point.
    restoring.current = true;
    lastChange.current = 0;
    setVersion((v) => v + 1);
  }, []);

  return { undo, redo, reset, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
