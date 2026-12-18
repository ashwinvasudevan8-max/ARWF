/**
 * The thin bar across the top of the app (Framer-style).
 *
 * Left:   the ARWF mark with the main menu (New, Open, Save, Examples, Interface theme).
 * Centre: the name of the open model — click it to rename.
 * Right:  the Canvas | Equations switch, the zoom level (click to fit the model on screen;
 *         canvas only) and Share.
 *
 * Share is shown but disabled: sharing needs accounts, which arrive in Phase 5.
 */
import { useViewport } from "@xyflow/react";
import { useEffect, useRef, useState } from "react";
import { COPY } from "../copy";
import { MonoIcon } from "../icons";
import { Switch } from "./Switch";

interface TopBarProps {
  name: string;
  onRename: (name: string) => void;
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  examples: { id: string; label: string }[];
  onExample: (id: string) => void;
  onFit: () => void;
  /** Interface theme: follow the computer, or always light / dark (the canvas stays light). */
  theme: Theme;
  onTheme: (theme: Theme) => void;
  /** Undefined when there is nothing to undo / redo (the menu item is greyed out). */
  onUndo?: () => void;
  onRedo?: () => void;
  /** Which view fills the middle: the canvas of nodes, or the model written out as equations. */
  view: View;
  onView: (view: View) => void;
}

export type View = "canvas" | "equations";

export type Theme = "system" | "light" | "dark";

export function TopBar(props: TopBarProps) {
  const { zoom } = useViewport();
  return (
    <header className="topbar">
      <MainMenu {...props} />
      <input
        className="topbar-name"
        value={props.name}
        onChange={(e) => props.onRename(e.target.value)}
        aria-label="Model name"
        spellCheck={false}
      />
      <div className="topbar-right">
        <Switch
          label={COPY.viewLabel}
          options={[
            { id: "canvas", label: COPY.views.canvas },
            { id: "equations", label: COPY.views.equations },
          ]}
          value={props.view}
          onChange={props.onView}
        />
        {props.view === "canvas" && (
          <button type="button" className="ghost-button" onClick={props.onFit} title={COPY.fitTooltip}>
            {Math.round(zoom * 100)}%
          </button>
        )}
        <button type="button" className="primary-button" disabled title={COPY.shareLater}>
          Share
        </button>
      </div>
    </header>
  );
}

/** The menu behind the ARWF mark. Opens on click; Escape or a click outside closes it. */
function MainMenu({ onNew, onOpen, onSave, examples, onExample, theme, onTheme, onUndo, onRedo }: TopBarProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  // Every menu item runs its action and closes the menu; without an action it is greyed out.
  const item = (label: string, action: (() => void) | undefined, shortcut?: string) => (
    <div key={label}>
      <button
        type="button"
        role="menuitem"
        className="menu-item"
        disabled={!action}
        onClick={() => {
          action?.();
          setOpen(false);
        }}
      >
        {label}
        {shortcut && <span className="menu-hint">{shortcut}</span>}
      </button>
    </div>
  );
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <div className="main-menu" ref={root}>
      <button
        type="button"
        className="ghost-button main-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Main menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="logo-mark" aria-hidden="true" />
        <MonoIcon name="chevron-down" size={14} />
      </button>
      {open && (
        <div className="menu" role="menu" aria-label="Main menu">
          {item(COPY.undo, onUndo, mac ? "⌘Z" : "Ctrl Z")}
          {item(COPY.redo, onRedo, mac ? "⇧⌘Z" : "Ctrl Y")}
          <hr className="menu-separator" />
          {item("New model", onNew)}
          {item("Open…", onOpen)}
          {item("Save a copy", onSave)}
          <hr className="menu-separator" />
          {examples.map((e) => item(`Example: ${e.label}`, () => onExample(e.id)))}
          <hr className="menu-separator" />
          <div className="menu-group-label" aria-hidden="true">
            {COPY.themeLabel}
          </div>
          {(["system", "light", "dark"] as const).map((t) => (
            <div key={t}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={theme === t}
                className="menu-item"
                onClick={() => {
                  onTheme(t);
                  setOpen(false);
                }}
              >
                <span className="menu-check" aria-hidden="true">
                  {theme === t && <MonoIcon name="check" size={14} />}
                </span>
                {COPY.themes[t]}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
