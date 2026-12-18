/**
 * Help text, hints, tooltips and empty states shown by the interface, in one place.
 *
 * Each entry's id (H01, H02…) matches a row in the "ARWF copy review" table in Airtable,
 * where Ashwin reviews the wording. Error messages from the model itself live in
 * packages/engine/src/messages.ts (E01…, W01).
 */
export const COPY = {
  // Canvas
  /** H01: a Modifier or Display with nothing wired in yet. */
  connectFirst: "Connect a node first",
  /** H02: a Modifier that can't work out its result (an input is missing, or ÷ 0). */
  notComputed: "Not computed",
  /** H58: the sticker on a collapsed Function / Instance with several problems inside. */
  issuesInside: (count: number) => `${count} issues inside`,
  /** H59: read after the sticker by screen readers; clicking it opens the card. */
  openToSee: "Open to see where",
  /** H03: placeholder in an empty value box that the model will work out. */
  computedPlaceholder: "Computed",
  /** H04: tooltip on a Computed value box. */
  computedTooltip: "Computed by the model from its wires",
  /** H46: tooltip on an empty UNIT box showing a unit carried in through the wires. */
  derivedUnitTooltip: "Unit from the connected logic. Type to set your own",
  /** H05: tooltip on an Input value box. */
  inputTooltip: "Typed value (Input)",
  /** H06: tooltip on the − button of an open Function or Instance. */
  collapseGroup: "Collapse into one card",
  /** H07: tooltip on the + button of a collapsed Function or Instance. */
  expandGroup: "Expand into separate nodes",
  /** H21: the dashed tag on an unnamed Modifier (shown on hover or when selected). */
  addName: "+ Name",
  /** H22: tooltip on a Modifier's name tag. */
  renameTooltip: "Click to rename",

  // Left sidebar
  // Icon rail
  /** H61: screen-reader name of the icon rail. */
  railLabel: "Sidebar",
  /** H62: tooltip on the disabled Agent item, and its small label. */
  agentLater: "An AI helper that builds models with you, coming later",
  soon: "Soon",
  /** H08: placeholder in the global search. */
  searchPlaceholder: "Search layers and functions",
  /** H56: Layers when the search matches nothing. */
  noSearchResults: "Nothing matches. Try a name, a kind like “divide”, or a unit like “km”.",
  /** H09: hint under the functions made in this file. */
  functionsHint: "Draw a section around nodes, then convert it to a function in Properties",
  /** H47: tooltip on a Function in the Functions panel. */
  dragFunction: "Drag onto the canvas to place an instance",
  /** H48: the + button on a Function in the Functions panel. */
  placeInstance: "Place an instance",
  /** H49: hint under "Convert to function" on a Section. */
  convertHint: "Turns this Section into a reusable function you can place as instances",
  /** H50: a Section or Function with nothing inside yet. */
  sectionEmpty: "Drag nodes into the box to add them",
  /** H51: hint under "Detach instance". */
  detachHint: "Makes an editable copy that no longer follows the function",
  /** H53: the button that clears a value typed on an Instance. */
  resetValue: "Clear value",
  /** H54: how many Instances a Function has; {count} is the number. */
  instanceCount: (count: number) => (count === 1 ? "1 instance" : `${count} instances`),
  // Library panel (icon rail → Library)
  /** H63: the Library panel's heading. */
  libraryTitle: "Library",
  /** H64: how many functions a pack holds. */
  functionCount: (count: number) => (count === 1 ? "1 function" : `${count} functions`),
  /** H65: the + beside a library function. */
  addToFile: "Add to this file",
  /** H66: hint under the packs. */
  libraryHint: "Drag a function onto the canvas, or press + to add it to this file.",
  /** H67: the button for community packs (with accounts). */
  browsePacks: "Browse more packs",

  // Right panel
  /** H11: Properties when nothing is selected. */
  propertiesEmpty: "Select a node on the canvas to see and edit its properties.",
  /** H12: Issues when the model has none. */
  noIssues: "Everything is computed.",
  /** H23: an input box in Properties with no wire. */
  notConnected: "Not connected",
  /** H24: "Output connected to" / "Used by" when nothing uses the value yet. */
  outputUnused: "Not connected to anything yet",
  /** H25: hint under "Lock connections". */
  lockHint: "Wires to and from this modifier can’t be changed",
  /** H27: Properties title when several nodes are selected; {count} is the number. */
  severalSelected: (count: number) => `${count} selected`,
  /** H28: placeholder in an empty Name field. */
  addNameOptional: "Add a name (optional)",
  /** H29: tooltip on the × in the Properties header. */
  deselect: "Deselect",
  /** H30: label in an Element's value box in Properties, for an Input / a Computed value. */
  typedValue: "Typed value",
  computedValue: "Computed value",
  /** H31: "Comes from" for a typed value with no wires in. */
  comesFromTyped: "Nothing, it’s typed in",
  /** H32: "Comes from" for a Computed value with no wires in yet. */
  comesFromNothing: "Nothing yet",

  // Live connections (Properties)
  /** H33: placeholder and label of the search in the connection list. */
  searchConnections: "Search connections",
  /** H34: the connection list when the search matches nothing. */
  noMatches: "No matches",
  /** H35: note under the list when choosing what goes into an input. */
  inputNote: "Only items that can connect to this input are shown",
  /** H36: note under the list when choosing where an output goes. */
  outputNote: "Only items this output can connect to are shown",
  /** H37: tooltip on a box you can click to choose its connection. */
  chooseConnection: "Choose a connection",
  /** H38: tooltip on the blue link toggle. */
  unlink: "Unlink",
  /** H39: tooltip on the grey link toggle of a connection you unlinked. */
  relink: "Relink",
  /** H40: tooltip on connection controls of a locked Modifier. */
  locked: "Connections are locked",
  /** H41: button under an input that takes many wires (Add, Subtract). */
  addInput: "Add input",
  /** H42: button under "Output connected to" / "Used by". */
  connectOutput: "Connect output",

  // Constants and the Display menu
  /** H55: label on a Display's empty "Comes from" box. */
  displayInput: "Input",
  /** H43: label in a Constant's value box in Properties. */
  constantValue: "Fixed value",
  /** H45: what new Modifiers are called, followed by a number (e.g. "Multiplier 1"). */
  modifierNames: { divide: "Divider", multiply: "Multiplier", add: "Adder", subtract: "Subtractor" },
  /** H44: hints beside each kind in the Display menu. */
  displayHints: { value: "one number", table: "coming later" },

  // Top bar, legend and toolbar
  /** H60: main menu items. */
  undo: "Undo",
  redo: "Redo",
  /** H57: the theme group in the main menu, and its three choices. */
  themeLabel: "Interface",
  themes: { system: "Match my computer", light: "Light", dark: "Dark" },
  /** H13: tooltip on the zoom level. */
  fitTooltip: "Fit the model on screen",
  /** H14: tooltip on the disabled Share button. */
  shareLater: "Sharing comes with accounts (Phase 5)",
  /** H15: tooltip on the Labels switch in the legend. */
  labelsTooltip: "Show the value on every wire",
  /** H16: tooltip on tools that are not built yet. */
  comingLater: "Coming in a later step",
  /** H17–H20: hints beside each kind in the Modifier menu. */
  modifierHints: { divide: "N ÷ D", multiply: "a × b", add: "any number", subtract: "P − N" },

  // Equations view (Figma "Equations · Page / Flow view (v2, text)")
  /** H68: the Canvas | Equations switch in the top bar (and its name for screen readers). */
  viewLabel: "View",
  views: { canvas: "Canvas", equations: "Equations" },
  /** H69: the Equations view's title and its Page | Flow switch. */
  equationsTitle: "Equations",
  layoutLabel: "Layout",
  layouts: { page: "Page", flow: "Flow" },
  /** H70: headings inside a group. */
  given: "Given",
  steps: "Steps",
  checks: "Checks",
  step: (n: number) => `Step ${n}`,
  /** H71: notes beside a group's title. */
  groupNotes: { function: "Function", section: "Section" },
  instanceOf: (fn: string) => `instance of ${fn}, with its own values`,
  /** H72: note beside a Constant's Given line. */
  constantNote: "constant",
  /** H73: notes on a Check line. */
  checkAgrees: "agrees with your value",
  /** H74: show or hide an Instance's steps. */
  showSteps: "Show steps",
  hideSteps: "Hide steps",
  /** H75: legend at the bottom of the Page and Flow views. */
  equationsLegend: "Green = typed by you (click the number to change it). Violet = computed. Grey = constant.",
  flowLegend:
    "Each column is one step of computing; a step sits one column right of the last value it needs. Green = typed by you (click the number to change it). Violet = computed. Grey = constant.",
  /** H77: tooltip on a name in the Equations view (clicking it highlights the node in Layers). */
  revealInLayers: "Show in Layers",
  /** H78: under an Instance value that switched to Computed by itself (decision 0009). */
  allInputsGiven: "All inputs given",
  /** H79: tooltip on a value box inside a Function (its numbers are only hints). */
  hintTooltip: "Example value. It only previews this function; each instance types its own.",
  /** H80: tooltip on a locked Computed value on an Instance. */
  lockedTooltip: "Computed from the values you typed. To type it instead, set it to Input in Properties.",
  /** H81: the Input / Computed switch for each value in an Instance's Properties. */
  valueModeLabel: (name: string) => `${name}: Input or Computed`,
  /** H82: the + / − button on a Function's or Instance's name pill (screen-reader names). */
  expandNamed: (name: string) => `Expand ${name}`,
  collapseNamed: (name: string) => `Collapse ${name}`,
  /** H83: what a Function's or Instance's pill is, for screen readers. */
  pillKinds: { function: "Function", instance: "Instance" },
  /** H84: label above a value inside a Function, in Properties. */
  hintLabel: "Hint, previews this function only",
  /** H76: shown when there is nothing to write out yet. */
  equationsEmpty: "No equations yet. Add Elements and Modifiers on the canvas, and they are written out here.",
} as const;
