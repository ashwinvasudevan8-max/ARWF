import {
  evaluate,
  fromCopyId,
  type Model,
  type ModelNode,
  type ModifierKind,
  type PortRef,
  parseModel,
} from "@arwf/engine";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  type Connection,
  Controls,
  type Edge,
  type EdgeChange,
  type NodeChange,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import {
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import fallingBody from "../../../examples/falling-body.arwf.json";
import movingBody from "../../../examples/moving-body.arwf.json";
import speedTimeDistance from "../../../examples/speed-time-distance.arwf.json";
import { defaultModifierName, defaultName, wireKind, wireValue } from "./describe";
import { type EquationsLayout, EquationsView } from "./equations/EquationsView";
import {
  collapsedOwner,
  copyId,
  type FlowNode,
  fromModel,
  fromProxy,
  inHandle,
  instanceLabel,
  isHidden,
  isSection,
  type ModelInfo,
  type NodeData,
  outHandle,
  portOf,
  sectionAt,
  toModel,
  toRealRef,
  visibleEdges,
  withCopies,
} from "./flow";
import { buildFunction, PACKS } from "./library/packs";
import { ModelContext } from "./ModelContext";
import { ConstantCard } from "./nodes/ConstantCard";
import { DisplayCard } from "./nodes/DisplayCard";
import { ElementCard } from "./nodes/ElementCard";
import { InstanceNode } from "./nodes/InstanceNode";
import { ModifierShape } from "./nodes/ModifierShape";
import { MIN_SECTION, SectionBox } from "./nodes/SectionBox";
import { WireEdge } from "./nodes/WireEdge";
import { IconRail, type RailPanel } from "./shell/IconRail";
import { type CanvasMode, InsertToolbar, NEW_NODE_TYPE, type NewNode } from "./shell/InsertToolbar";
import { LeftSidebar } from "./shell/LeftSidebar";
import { Legend } from "./shell/Legend";
import { RightPanel } from "./shell/RightPanel";
import { type Theme, TopBar, type View } from "./shell/TopBar";
import { useUndo } from "./useUndo";

/** Example models offered in the main menu. */
const EXAMPLES: { id: string; label: string; model: unknown }[] = [
  { id: "moving-body", label: "Moving body", model: movingBody },
  { id: "falling-body", label: "Falling body (function)", model: fallingBody },
  { id: "speed-time-distance", label: "Speed, time, distance", model: speedTimeDistance },
];

const STORAGE_KEY = "arwf:model";

const edgeTypes = { wire: WireEdge };

/** The interface theme is a viewing preference too, kept in this browser only. */
const THEME_KEY = "arwf:theme";
function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

/** The Labels switch is a viewing preference, kept in this browser only (not in the model file). */
const LABELS_KEY = "arwf:labels";
function loadLabels() {
  try {
    return localStorage.getItem(LABELS_KEY) === "on";
  } catch {
    return false;
  }
}

const nodeTypes = {
  element: ElementCard,
  modifier: ModifierShape,
  display: DisplayCard,
  constant: ConstantCard,
  section: SectionBox,
  instance: InstanceNode,
};

/** Ports that accept only one wire: connecting a new one replaces the old. */
const SINGLE_WIRE_PORTS: Partial<Record<ModifierKind | "display", string[]>> = {
  divide: ["n", "d"],
  multiply: ["a", "b"],
  display: ["value"],
};

/** Space left around nodes when a Section is drawn around a selection. */
const WRAP_PADDING = 40;

function loadSaved(): Model | undefined {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseModel(JSON.parse(saved)) : undefined;
  } catch {
    return undefined;
  }
}

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 6)}`;

/** The size of a node on the canvas (measured by React Flow, or a Section's own size). */
function sizeOf(node: FlowNode) {
  const n = node.data.node;
  if (n.type === "section" && !(n.function && n.collapsed)) return n.size;
  return { width: node.measured?.width ?? 0, height: node.measured?.height ?? 0 };
}

/**
 * A node that has just been moved joins the Section under its centre, or leaves the one it
 * was moved out of. Sections themselves don't nest, and an Instance can't go inside the
 * Function it is a copy of.
 */
function withMembership(node: FlowNode, nodes: FlowNode[]): FlowNode {
  if (isSection(node)) return node;
  const size = sizeOf(node);
  const centre = { x: node.position.x + size.width / 2, y: node.position.y + size.height / 2 };
  let section = sectionAt(centre, nodes, node.id);
  if (node.data.node.type === "instance" && section?.id === node.data.node.of) section = undefined;
  const parent = section?.id;
  return parent === node.data.node.parent ? node : { ...node, data: { node: { ...node.data.node, parent } } };
}

function Editor() {
  const initial = useMemo(() => fromModel(loadSaved() ?? parseModel(movingBody)), []);
  const [info, setInfo] = useState<ModelInfo>(initial.info);
  const [nodes, setNodes] = useState<FlowNode[]>(initial.nodes);
  const [edges, setEdges] = useState<Edge[]>(initial.edges);
  const { screenToFlowPosition, flowToScreenPosition, fitView, getZoom } = useReactFlow();
  const fileInput = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  // Select drags nodes; Hand only moves around the canvas; Section draws a Section.
  const [mode, setMode] = useState<CanvasMode>("select");
  // The left sidebar's search text, filtering Functions and Layers.
  const [query, setQuery] = useState("");
  // What the left sidebar shows (icon rail): this file, or the function library.
  const [panel, setPanel] = useState<RailPanel>("file");
  // The middle of the screen: the canvas, or the same model written out as equations.
  const [view, setView] = useState<View>("canvas");
  const [layout, setLayout] = useState<EquationsLayout>("page");
  // The node whose name was last clicked in the Equations view, highlighted in Layers.
  // A new object on every click, so clicking the same name again opens its Section again.
  const [revealed, setRevealed] = useState<{ id: string }>();
  // An Instance's copies aren't in Layers, so a name inside an Instance reveals the Instance.
  const reveal = (id: string) => {
    setPanel("file");
    setRevealed({ id: fromCopyId(id)?.instance ?? id });
  };
  // Interface theme: System follows the computer's setting and changes with it.
  const [theme, setTheme] = useState<Theme>(loadTheme);
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Remembering the choice is a convenience only.
    }
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = theme === "system" ? (dark.matches ? "dark" : "light") : theme;
    };
    apply();
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [theme]);

  // Labels on (legend switch): every wire shows the value it carries.
  const [labels, setLabels] = useState(loadLabels);
  const toggleLabels = () =>
    setLabels((on) => {
      try {
        localStorage.setItem(LABELS_KEY, on ? "off" : "on");
      } catch {
        // Remembering the choice is a convenience only.
      }
      return !on;
    });

  const model = useMemo(() => toModel(info, nodes, edges), [info, nodes, edges]);
  // Instances' copies (see flow.ts), so they can be described and drawn like any node.
  const all = useMemo(() => withCopies(info, nodes, edges), [info, nodes, edges]);
  const latestAll = useRef(all);
  latestAll.current = all;

  // WCAG 2.4.2: the page title names the open model.
  useEffect(() => {
    document.title = `${info.name} in ARWF`;
  }, [info.name]);
  const result = useMemo(() => evaluate(model), [model]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
    } catch {
      // Autosave is a convenience; the canvas works without it.
    }
  }, [model]);

  /**
   * Put a snapshot back (Undo/Redo). Nodes keep their measured size so nothing flickers;
   * the selection is cleared, as Figma does.
   */
  const restore = useCallback((snapshot: Model) => {
    const flow = fromModel(snapshot);
    setInfo(flow.info);
    setNodes((current) => {
      const sizes = new Map(current.map((n) => [n.id, n.measured]));
      return flow.nodes.map((n) => ({ ...n, measured: sizes.get(n.id) }));
    });
    setEdges(flow.edges);
  }, []);
  const history = useUndo(model, restore);

  const load = useCallback(
    (next: Model) => {
      const flow = fromModel(next);
      history.reset();
      setInfo(flow.info);
      setNodes(flow.nodes);
      setEdges(flow.edges);
      requestAnimationFrame(() => fitView({ padding: 0.2 }));
    },
    [fitView, history.reset],
  );

  // Cmd+Z undoes, Shift+Cmd+Z (or Ctrl+Y) redoes. Inside a text box they undo the typing instead.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      // Inside a text box the keys undo the typing instead (the target may be the page itself).
      const target = e.target;
      if (target instanceof Element && target.closest("input, textarea, [contenteditable='true']")) return;
      e.preventDefault();
      if (key === "y" || e.shiftKey) history.redo();
      else history.undo();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [history.undo, history.redo]);

  /**
   * Change one node. A copy inside an Instance can't really change; only its values can,
   * and they are stored on the Instance as its own values.
   */
  const updateNode = useCallback((id: string, update: (node: ModelNode) => ModelNode) => {
    const copy = fromCopyId(id);
    if (!copy) {
      setNodes((current) =>
        current.map((n) => (n.id === id ? { ...n, data: { node: update(n.data.node as ModelNode) } } : n)),
      );
      return;
    }
    const before = latestAll.current.nodes.find((n) => n.id === id)?.data.node as ModelNode | undefined;
    if (before?.type !== "element") return;
    const after = update(before);
    if (after.type !== "element") return;
    // Typed numbers are stored on the Instance; an emptied box is removed, so that value
    // can switch to Computed by itself again (decision 0009).
    const changed = after.attributes.filter((a) => before.attributes.find((b) => b.id === a.id)?.value !== a.value);
    setNodes((current) =>
      current.map((n) => {
        const d = n.data.node;
        if (n.id !== copy.instance || d.type !== "instance") return n;
        const values = { ...d.values };
        for (const a of changed) {
          const key = `${copy.inner}.${a.id}`;
          if (a.value === null) delete values[key];
          else values[key] = a.value;
        }
        return { ...n, data: { node: { ...d, values } } };
      }),
    );
  }, []);

  /** f(x): collapse a Function into its card or open it; the same for an Instance. */
  const toggleCollapse = useCallback((id: string) => {
    setNodes((current) =>
      current.map((n) => {
        const d = n.data.node;
        if (n.id !== id) return n;
        if (d.type === "section" && d.function) return { ...n, data: { node: { ...d, collapsed: !d.collapsed } } };
        if (d.type === "instance") return { ...n, data: { node: { ...d, collapsed: d.collapsed === false } } };
        return n;
      }),
    );
  }, []);

  // Copies inside opened Instances aren't in `nodes`, but React Flow still needs to know their
  // measured size before it can draw their wires, so it is kept here.
  const [copySizes, setCopySizes] = useState<Record<string, { width: number; height: number }>>({});

  const onNodesChange = useCallback((changes: NodeChange<FlowNode>[]) => {
    const measuredCopies = changes.flatMap((c) =>
      c.type === "dimensions" && c.dimensions && fromCopyId(c.id) ? [[c.id, c.dimensions] as const] : [],
    );
    if (measuredCopies.length > 0) setCopySizes((sizes) => ({ ...sizes, ...Object.fromEntries(measuredCopies) }));
    // Copies inside Instances are drawn from the Instance, never changed directly.
    const own = changes.filter((c) => !("id" in c && fromCopyId(c.id)));
    setNodes((current) => {
      const before = new Map(current.map((n) => [n.id, n.position]));
      // A Section being resized keeps its size in the model file, not just on screen.
      const resizing = new Set<string>();
      let next = applyNodeChanges(own, current).map((n) => {
        const change = own.find((c) => c.type === "dimensions" && c.id === n.id && c.resizing);
        if (change?.type !== "dimensions" || !change.dimensions || n.data.node.type !== "section") return n;
        resizing.add(n.id);
        return { ...n, data: { node: { ...n.data.node, size: { ...change.dimensions } } } };
      });

      // Moving a Section carries what is inside it along (not when it is only being resized).
      const moved = new Set(own.flatMap((c) => (c.type === "position" ? [c.id] : [])));
      for (const change of own) {
        if (change.type !== "position" || !change.position || resizing.has(change.id)) continue;
        const old = before.get(change.id);
        if (!old) continue;
        const dx = change.position.x - old.x;
        const dy = change.position.y - old.y;
        next = next.map((n) =>
          n.data.node.parent === change.id && !moved.has(n.id)
            ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } }
            : n,
        );
      }

      // When a move finishes (a drag is let go, or an arrow-key step), the node joins the
      // Section it now sits in, or leaves the one it was moved out of.
      const settled = new Set(
        own.flatMap((c) => (c.type === "position" && c.dragging === false && !resizing.has(c.id) ? [c.id] : [])),
      );
      if (settled.size > 0) next = next.map((n) => (settled.has(n.id) ? withMembership(n, next) : n));

      // Deleting a Section leaves what was inside it on the canvas.
      const removed = new Set(own.filter((c) => c.type === "remove").map((c) => c.id));
      if (removed.size > 0) {
        next = next.map((n) =>
          n.data.node.parent && removed.has(n.data.node.parent)
            ? { ...n, data: { node: { ...n.data.node, parent: undefined } } }
            : n,
        );
      }
      return next;
    });
  }, []);

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((current) => applyEdgeChanges(changes, current)),
    [],
  );

  /** True when a node is a Modifier with "Lock connections" on. */
  const isLocked = useCallback(
    (id: string) => {
      const n = nodes.find((m) => m.id === id)?.data.node;
      return n?.type === "modifier" && n.locked === true;
    },
    [nodes],
  );

  // One place that draws wires, used by dragging on the canvas and by Properties.
  const addWire = useCallback(
    (fromRef: PortRef, toRef: PortRef, replace?: string) => {
      // A wire to a copy inside an Instance is stored on the Instance's own port.
      const from = toRealRef(fromRef);
      const to = toRealRef(toRef);
      if (isLocked(from.node) || isLocked(to.node) || from.node === to.node) return;
      const target = nodes.find((n) => n.id === to.node)?.data.node;
      const kind = target?.type === "modifier" ? target.kind : target?.type === "display" ? "display" : undefined;
      // Element values take one wire too (Ashwin, 2026-10-18), so a new wire replaces the old;
      // an Instance's ports are its Elements' values.
      const single =
        target?.type === "element" ||
        target?.type === "instance" ||
        ((kind && SINGLE_WIRE_PORTS[kind]?.includes(to.port)) ?? false);
      setEdges((current) => {
        const kept = current.filter(
          (e) => e.id !== replace && !(single && e.target === to.node && portOf(e.targetHandle) === to.port),
        );
        const wire = {
          id: newId("link"),
          source: from.node,
          sourceHandle: outHandle(from.port),
          target: to.node,
          targetHandle: inHandle(to.port),
        };
        return addEdge(wire, kept);
      });
    },
    [nodes, isLocked],
  );

  const removeWire = useCallback(
    (id: string) =>
      setEdges((current) => {
        const wire = current.find((e) => e.id === id);
        if (!wire || isLocked(wire.source) || isLocked(wire.target)) return current;
        return current.filter((e) => e.id !== id);
      }),
    [isLocked],
  );

  const onConnect = useCallback(
    (drawn: Connection) => {
      // A row on a collapsed Function stands for an Element inside it: wire to that Element.
      // A row on an Instance is the Instance's own port, so it stays as it is.
      const end = (node: string, handle: string | null | undefined): PortRef => {
        const port = portOf(handle);
        if (nodes.find((n) => n.id === node)?.data.node.type === "instance") return { node, port };
        return fromProxy(port) ?? { node, port };
      };
      addWire(end(drawn.source, drawn.sourceHandle), end(drawn.target, drawn.targetHandle));
    },
    [addWire, nodes],
  );

  /** Make these the only selected nodes. */
  const selectOnly = (ids: string[]) => {
    const chosen = new Set(ids);
    setNodes((current) =>
      current.map((n) => (chosen.has(n.id) === (n.selected === true) ? n : { ...n, selected: chosen.has(n.id) })),
    );
  };

  /**
   * Add a node. `at` is where it was dropped (screen pixels); without it the node goes in
   * the middle of the canvas, nudged a little each time so new nodes don't stack exactly.
   */
  const add = useCallback(
    (node: NodeData["node"], at?: { x: number; y: number }) => {
      const box = canvasRef.current?.getBoundingClientRect();
      const point = screenToFlowPosition(
        at ??
          (box
            ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
            : { x: window.innerWidth / 2, y: window.innerHeight / 2 }),
      );
      const offset = at ? 0 : (nodes.length % 5) * 24;
      // A dropped node is centred under the pointer; the others sit around the middle.
      const shift = at ? { x: -110, y: -40 } : { x: -100 + offset, y: -60 + offset };
      // The new node becomes the only selection, so dragging it moves it alone.
      setNodes((current) => [
        ...current.map((n) => (n.selected ? { ...n, selected: false } : n)),
        {
          id: node.id,
          type: node.type,
          position: { x: point.x + shift.x, y: point.y + shift.y },
          data: { node },
          selected: true,
        },
      ]);
    },
    [nodes.length, screenToFlowPosition],
  );

  /**
   * What each toolbar tool adds. New Elements start with one Attribute named like the Element;
   * new Modifiers get a numbered name such as "Multiplier 1" (Ashwin, 2026-10-18); Instances
   * are named after their Function ("Falling body 1").
   */
  const insert = (spec: NewNode, at?: { x: number; y: number }) => {
    switch (spec.type) {
      case "element":
        return add(
          {
            id: newId("element"),
            type: "element",
            name: "Element",
            attributes: [{ id: "value", name: "Element", value: null }],
          },
          at,
        );
      case "constant":
        return add({ id: newId("constant"), type: "constant", name: "Constant", value: 1 }, at);
      case "display":
        return add({ id: newId("display"), type: "display", kind: "value", name: "Display" }, at);
      case "modifier":
        return add(
          { id: newId(spec.kind), type: "modifier", kind: spec.kind, name: defaultModifierName(spec.kind, nodes) },
          at,
        );
      case "library":
        return addFromLibrary(spec.pack, spec.fn, at);
      case "instance": {
        const fn = nodes.find((n) => n.id === spec.of)?.data.node;
        if (fn?.type !== "section") return;
        return add(
          { id: newId("instance"), type: "instance", of: spec.of, name: defaultName(fn.name, nodes), collapsed: true },
          at,
        );
      }
    }
  };

  /**
   * Add a library function to this file: an editable copy of the Function (with its own
   * ids), centred where it was dropped or in the middle of the canvas. A second copy gets a
   * numbered name. Instances of it can then be placed from the Functions panel.
   */
  const addFromLibrary = (packId: string, fnId: string, at?: { x: number; y: number }) => {
    const recipe = PACKS.find((p) => p.id === packId)?.functions.find((f) => f.id === fnId);
    if (!recipe) return;
    const taken = nodes.some((n) => "name" in n.data.node && n.data.node.name === recipe.name);
    const name = taken ? defaultName(recipe.name, nodes) : recipe.name;
    const box = canvasRef.current?.getBoundingClientRect();
    const point = screenToFlowPosition(
      at ?? (box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: 0, y: 0 }),
    );
    const draft = buildFunction(recipe, newId("lib"), { x: 0, y: 0 }, name);
    const section = draft.nodes[0];
    const size = section?.type === "section" ? section.size : { width: 0, height: 0 };
    const built = buildFunction(
      recipe,
      section?.id.replace(/-fn$/, "") ?? newId("lib"),
      { x: point.x - size.width / 2, y: point.y - size.height / 2 },
      name,
    );
    const flow = fromModel({ ...model, nodes: built.nodes, links: built.links });
    setNodes((current) => [
      ...current.map((n) => (n.selected ? { ...n, selected: false } : n)),
      ...flow.nodes.map((n) => (n.data.node.type === "section" ? { ...n, selected: true } : n)),
    ]);
    setEdges((current) => [...current, ...flow.edges]);
  };

  /** A new Section around a box on the canvas (flow coordinates); nodes inside it join it. */
  const createSection = (box: { x: number; y: number; width: number; height: number }) => {
    const id = newId("section");
    const centreInside = (n: FlowNode) => {
      const size = sizeOf(n);
      const cx = n.position.x + size.width / 2;
      const cy = n.position.y + size.height / 2;
      return cx >= box.x && cx <= box.x + box.width && cy >= box.y && cy <= box.y + box.height;
    };
    setNodes((current) => [
      {
        id,
        type: "section",
        position: { x: box.x, y: box.y },
        data: {
          node: {
            id,
            type: "section",
            name: defaultName("Section", current),
            size: { width: box.width, height: box.height },
          },
        },
        selected: true,
      },
      ...current.map((n) => {
        const joins = !n.data.node.parent && !isSection(n) && centreInside(n);
        const node = joins ? { ...n, data: { node: { ...n.data.node, parent: id } } } : n;
        return node.selected ? { ...node, selected: false } : node;
      }),
    ]);
  };

  /**
   * The Section tool: with nodes selected, it draws a Section around them at once (which also
   * works from the keyboard); otherwise it lets you drag out a box on the canvas.
   */
  const sectionTool = () => {
    const chosen = nodes.filter((n) => n.selected && !isSection(n) && !n.data.node.parent);
    if (chosen.length === 0) {
      setMode("section");
      return;
    }
    const boxes = chosen.map((n) => ({ ...n.position, ...sizeOf(n) }));
    const left = Math.min(...boxes.map((b) => b.x)) - WRAP_PADDING;
    const top = Math.min(...boxes.map((b) => b.y)) - WRAP_PADDING;
    const right = Math.max(...boxes.map((b) => b.x + b.width)) + WRAP_PADDING;
    const bottom = Math.max(...boxes.map((b) => b.y + b.height)) + WRAP_PADDING;
    createSection({ x: left, y: top, width: right - left, height: bottom - top });
  };

  // Drawing a Section: press, drag, release. Escape cancels.
  const [drawing, setDrawing] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(
    null,
  );
  useEffect(() => {
    if (mode !== "section") return;
    const cancel = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawing(null);
        setMode("select");
      }
    };
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [mode]);
  const drawStart = (e: PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    setDrawing({ start: { x: e.clientX, y: e.clientY }, end: { x: e.clientX, y: e.clientY } });
  };
  const drawMove = (e: PointerEvent) => drawing && setDrawing({ ...drawing, end: { x: e.clientX, y: e.clientY } });
  const drawEnd = () => {
    if (!drawing) return;
    const a = screenToFlowPosition(drawing.start);
    const b = screenToFlowPosition(drawing.end);
    const width = Math.abs(b.x - a.x);
    const height = Math.abs(b.y - a.y);
    // A click without dragging makes a Section of a useful default size there.
    const box =
      width < MIN_SECTION.width / 2 || height < MIN_SECTION.height / 2
        ? { x: a.x, y: a.y, width: 480, height: 320 }
        : { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width, height };
    createSection(box);
    setDrawing(null);
    setMode("select");
  };

  /** Convert to function: a Section becomes a Function (Figma: main component). */
  // Converting turns the numbers inside into hints (decision 0009): a Function is a formula,
  // and each Instance types its own values.
  const convertToFunction = (id: string) =>
    setNodes((current) =>
      current.map((n) => {
        const d = n.data.node;
        if (n.id === id && d.type === "section") return { ...n, data: { node: { ...d, function: true } } };
        if (d.type === "element" && d.parent === id) {
          const attributes = d.attributes.map((a) => (a.value === null ? a : { ...a, value: null, hint: a.value }));
          return { ...n, data: { node: { ...d, attributes } } };
        }
        return n;
      }),
    );

  /** Go to function: select an Instance's Function and bring it into view. */
  const goToFunction = (instanceId: string) => {
    const instance = nodes.find((n) => n.id === instanceId)?.data.node;
    if (instance?.type !== "instance") return;
    selectOnly([instance.of]);
    requestAnimationFrame(() => fitView({ nodes: [{ id: instance.of }], padding: 0.3, duration: 300 }));
  };

  /**
   * Detach instance: the Instance becomes an ordinary Section with its own editable copies
   * of the Function's nodes, values and wires, no longer linked to the Function.
   */
  const detachInstance = (instanceId: string) => {
    const instanceNode = nodes.find((n) => n.id === instanceId);
    const instance = instanceNode?.data.node;
    if (!instanceNode || instance?.type !== "instance") return;
    const fn = nodes.find((n) => n.id === instance.of)?.data.node;
    if (fn?.type !== "section") return;
    const copies = all.nodes.filter((n) => n.data.copy?.instance === instanceId);
    const newIds = new Map(copies.map((c) => [c.id, newId(c.data.node.type)]));
    const sectionId = newId("section");
    const section: FlowNode = {
      id: sectionId,
      type: "section",
      position: instanceNode.position,
      data: {
        node: {
          id: sectionId,
          type: "section",
          name: instanceLabel(instanceNode, new Map(nodes.map((n) => [n.id, n]))),
          size: fn.size,
        },
      },
      selected: true,
    };
    const detached: FlowNode[] = copies.map((c) => {
      const id = newIds.get(c.id) ?? c.id;
      return { id, type: c.type, position: c.position, data: { node: { ...c.data.node, id, parent: sectionId } } };
    });
    // The copies' own wires come from the expanded model; wires to the Instance's ports move to the copies.
    const realEnd = (node: string, handle: string | null | undefined, make: (p: string) => string) => {
      if (node === instanceId) {
        const row = fromProxy(portOf(handle));
        if (row) return { node: newIds.get(copyId(instanceId, row.node)) ?? node, handle: make(row.port) };
      }
      return { node: newIds.get(node) ?? node, handle };
    };
    const inside = all.edges
      .filter((e) => newIds.has(e.source) && newIds.has(e.target))
      .map((e) => ({
        ...e,
        id: newId("link"),
        source: newIds.get(e.source) ?? e.source,
        target: newIds.get(e.target) ?? e.target,
      }));
    setEdges((current) => [
      ...current.map((e) => {
        const from = realEnd(e.source, e.sourceHandle, outHandle);
        const to = realEnd(e.target, e.targetHandle, inHandle);
        return { ...e, source: from.node, sourceHandle: from.handle, target: to.node, targetHandle: to.handle };
      }),
      ...inside,
    ]);
    setNodes((current) => [
      section,
      ...current.filter((n) => n.id !== instanceId).map((n) => (n.selected ? { ...n, selected: false } : n)),
      ...detached,
    ]);
  };

  /**
   * Clicking a row in Layers selects that node on the canvas (additive = Shift/Cmd held).
   * A node inside a collapsed Function selects the Function's card.
   * If the selection is off screen, the canvas moves to show it without zooming in.
   */
  const selectLayer = useCallback(
    (id: string, additive: boolean) => {
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const node = byId.get(id);
      if (!node) return;
      const target = collapsedOwner(node, byId)?.id ?? id;
      setNodes((current) =>
        current.map((n) => {
          const selected = n.id === target ? (additive ? !n.selected : true) : additive && n.selected === true;
          return selected === (n.selected === true) ? n : { ...n, selected };
        }),
      );
      const box = canvasRef.current?.getBoundingClientRect();
      const n = byId.get(target);
      if (!n || !box) return;
      const size = sizeOf(n);
      const topLeft = flowToScreenPosition(n.position);
      const bottomRight = flowToScreenPosition({ x: n.position.x + size.width, y: n.position.y + size.height });
      const offScreen =
        topLeft.x < box.left || topLeft.y < box.top || bottomRight.x > box.right || bottomRight.y > box.bottom;
      if (offScreen) fitView({ nodes: [{ id: target }], padding: 0.3, maxZoom: getZoom(), duration: 300 });
    },
    [nodes, flowToScreenPosition, fitView, getZoom],
  );

  // Dragging a tool or a Function onto the canvas places it where it is dropped.
  const onDragOver = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes(NEW_NODE_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };
  const onDrop = (e: DragEvent) => {
    const data = e.dataTransfer.getData(NEW_NODE_TYPE);
    if (!data) return;
    e.preventDefault();
    insert(JSON.parse(data) as NewNode, { x: e.clientX, y: e.clientY });
  };

  const save = () => {
    const blob = new Blob([`${JSON.stringify(model, null, 2)}\n`], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${model.id}.arwf.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const open = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      load(parseModel(JSON.parse(await file.text())));
    } catch (error) {
      alert(`That file isn't a valid ARWF model.\n\n${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const openExample = (id: string) => {
    const example = EXAMPLES.find((e) => e.id === id);
    if (example) load(parseModel(example.model));
  };

  const newModel = () =>
    load(parseModel({ arwf: "0.3", id: newId("model"), name: "Untitled model", nodes: [], links: [] }));

  /**
   * What React Flow draws:
   * - Sections (and opened Instances) at their fixed size, behind everything, dragged by
   *   their name tag;
   * - nodes inside a collapsed Function hidden;
   * - the copies inside each opened Instance, which can't be moved, selected or wired.
   */
  const opened = useMemo(
    () =>
      new Set(nodes.filter((n) => n.data.node.type === "instance" && n.data.node.collapsed === false).map((n) => n.id)),
    [nodes],
  );
  const shown = useMemo((): FlowNode[] => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const real = nodes.map((n): FlowNode => {
      const d = n.data.node;
      const hidden = isHidden(n, byId);
      if (d.type === "section" && !(d.function && d.collapsed)) {
        return {
          ...n,
          hidden,
          width: d.size.width,
          height: d.size.height,
          zIndex: -1,
          dragHandle: ".section-handle",
          // Clicks on the empty inside reach the canvas and the nodes; only the name tag and edges catch them.
          className: "section-frame",
        };
      }
      if (d.type === "instance" && opened.has(n.id)) {
        const fn = byId.get(d.of)?.data.node;
        const size = fn?.type === "section" ? fn.size : { width: 400, height: 300 };
        return {
          ...n,
          hidden,
          width: size.width,
          height: size.height,
          zIndex: -1,
          dragHandle: ".section-handle",
          className: "section-frame",
        };
      }
      return { ...n, hidden };
    });
    const copies = all.nodes
      .filter((n) => n.data.copy && opened.has(n.data.copy.instance))
      .map((n) => ({
        ...n,
        measured: copySizes[n.id],
        draggable: false,
        selectable: false,
        connectable: false,
        deletable: false,
      }));
    return [...real, ...copies];
  }, [nodes, all.nodes, opened, copySizes]);

  // Wires are rounded elbows, coloured by what they carry (Input green, Computed violet, Constant grey).
  const shownEdges = useMemo(() => {
    const byId = new Map(all.nodes.map((n) => [n.id, n]));
    // Inside an opened Instance, its copied wires are drawn and wires to its rows go to the copies.
    const toCopies = (e: Edge): Edge => {
      const move = (node: string, handle: string | null | undefined, make: (p: string) => string) => {
        const row = opened.has(node) ? fromProxy(portOf(handle)) : undefined;
        return row ? { node: copyId(node, row.node), handle: make(row.port) } : { node, handle };
      };
      const from = move(e.source, e.sourceHandle, outHandle);
      const to = move(e.target, e.targetHandle, inHandle);
      return { ...e, source: from.node, sourceHandle: from.handle, target: to.node, targetHandle: to.handle };
    };
    const insideOpened = all.edges.filter((e) => {
      const from = fromCopyId(e.id);
      return from && opened.has(from.instance);
    });
    return [...visibleEdges(edges, nodes).map(toCopies), ...insideOpened].map((e) => ({
      ...e,
      type: "wire",
      className: `wire ${wireKind(e, byId)}`,
      data: { kind: wireKind(e, byId), label: labels ? wireValue(e, all.nodes, all.edges, result.values) : undefined },
      // Wires of a locked Modifier, or inside an Instance, can't be deleted with the keyboard either.
      deletable: !(isLocked(e.source) || isLocked(e.target) || fromCopyId(e.id)),
    }));
  }, [edges, nodes, all, opened, isLocked, labels, result]);

  const context = useMemo(
    () => ({ result, nodes: all.nodes, edges: all.edges, updateNode, toggleCollapse, addWire, removeWire }),
    [result, all, updateNode, toggleCollapse, addWire, removeWire],
  );

  const box = drawing && {
    left: Math.min(drawing.start.x, drawing.end.x),
    top: Math.min(drawing.start.y, drawing.end.y),
    width: Math.abs(drawing.end.x - drawing.start.x),
    height: Math.abs(drawing.end.y - drawing.start.y),
  };

  // Layout (see styles.css): top bar across the top, then left sidebar | canvas | right panel.
  // The legend and insert toolbar float over the canvas.
  return (
    <ModelContext.Provider value={context}>
      <div className={`app ${view === "equations" ? "equations-view" : ""}`}>
        <TopBar
          name={info.name}
          onRename={(name) => setInfo((i) => ({ ...i, name }))}
          onNew={newModel}
          onOpen={() => fileInput.current?.click()}
          onSave={save}
          examples={EXAMPLES}
          onExample={openExample}
          onFit={() => fitView({ padding: 0.2, duration: 200 })}
          theme={theme}
          onTheme={setTheme}
          onUndo={history.canUndo ? history.undo : undefined}
          onRedo={history.canRedo ? history.redo : undefined}
          view={view}
          onView={(v) => {
            setView(v);
            setRevealed(undefined);
          }}
        />
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={open} />
        <IconRail panel={panel} onPanel={setPanel} />
        <LeftSidebar
          nodes={nodes}
          query={query}
          onQuery={setQuery}
          onSelect={selectLayer}
          onPlace={(of) => insert({ type: "instance", of })}
          panel={panel}
          onAddFromLibrary={(pack, fn) => insert({ type: "library", pack, fn })}
          revealed={view === "equations" ? revealed : undefined}
        />
        {view === "equations" && (
          <EquationsView modelName={info.name} layout={layout} onLayout={setLayout} onReveal={reveal} />
        )}
        {/* The canvas stays loaded (hidden) in the Equations view, so its zoom and layout are kept. */}
        <main
          className={`canvas ${mode}`}
          ref={canvasRef}
          aria-label="Canvas"
          hidden={view === "equations"}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={shown}
            edges={shownEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            // Sections stay behind their contents even when selected.
            elevateNodesOnSelect={false}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={{ type: "wire" }}
            deleteKeyCode={["Backspace", "Delete"]}
            nodesDraggable={mode === "select"}
            nodesConnectable={mode === "select"}
            elementsSelectable={mode === "select"}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.1}
          >
            <Background gap={24} />
            <Controls showInteractive={false} />
          </ReactFlow>
          {mode === "section" && (
            // A drawing surface for the Section tool; the keyboard way is the Section tool with nodes selected.
            <div className="draw-layer" onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={drawEnd}>
              {box && <div className="draw-box" style={{ ...box, position: "fixed" }} />}
            </div>
          )}
          <Legend labels={labels} onToggleLabels={toggleLabels} />
          <InsertToolbar mode={mode} onMode={setMode} onAdd={(spec) => insert(spec)} onSection={sectionTool} />
        </main>
        {view === "canvas" && (
          <RightPanel
            result={result}
            realNodes={nodes}
            nodes={all.nodes}
            edges={all.edges}
            onDeselect={() => setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))}
            onConvert={convertToFunction}
            onPlace={(of) => insert({ type: "instance", of })}
            onGoToFunction={goToFunction}
            onDetach={detachInstance}
          />
        )}
      </div>
    </ModelContext.Provider>
  );
}

export function App() {
  return (
    <ReactFlowProvider>
      <Editor />
    </ReactFlowProvider>
  );
}
