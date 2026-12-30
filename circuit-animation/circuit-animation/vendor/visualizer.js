// Orchestrator Grid · 3D execution topology.
//
// Promo copy of html/visualizer.js. Promo additions (marked "Promo") add a
// scroll-scrubbed turn, direct camera poses and the promo topology; never
// port them back blindly. On screen the engine is "the Orchestrator".
// Routing and line drawing (routeOnGrid, lanes, two-way pairs, end pads,
// arrows) are unchanged from html/visualizer.js: every promo line, lit or
// idle, goes through the same router as the main Grid tool.
//
// Drop-in replacement for the old 2D canvas visualizer. The public surface
// app.js relies on (constructor options, setSkills, beginTurn, play, setState,
// setActivity, friendlyName, patternLabel, turnIndex, isAnimating, turn history,
// controlled-sequence rail) is unchanged; only the rendering is new.
import * as THREE from "./vendor/three/three.module.js";
import { OrbitControls } from "./vendor/three/addons/controls/OrbitControls.js";
import { EffectComposer } from "./vendor/three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/three/addons/postprocessing/RenderPass.js";
import { OutputPass } from "./vendor/three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "./vendor/three/addons/geometries/RoundedBoxGeometry.js";
import { ConvexGeometry } from "./vendor/three/addons/geometries/ConvexGeometry.js";
import { Line2 } from "./vendor/three/addons/lines/Line2.js";
import { LineGeometry } from "./vendor/three/addons/lines/LineGeometry.js";
import { LineMaterial } from "./vendor/three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "./vendor/three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "./vendor/three/addons/lines/LineSegmentsGeometry.js";
import {
  CSS2DRenderer,
  CSS2DObject,
} from "./vendor/three/addons/renderers/CSS2DRenderer.js";

// Futuretech light theme. The renderer uses the original token names
// for its neutral surfaces, active routes and memory nodes.
const PALETTE = {
  taupe950: "#f7fbff",
  taupe900: "#e2edf8",
  taupe800: "#c6d9ef",
  taupe700: "#96aed0",
  taupe600: "#6686af",
  taupe300: "#334d70",
  taupe200: "#122a45",
  pink950: "#dbefff",
  pink900: "#a8d8ff",
  pink800: "#81beff",
  pink700: "#529cff",
  pink600: "#2a80fa",
  pink500: "#1469ed",
  pink400: "#0959d6",
  pink300: "#084cb9",
  pink200: "#083d95",
  pink100: "#062e77",
  lavender: "#66c6e3",
  lavender500: "#3185c0",
  lavender700: "#23547e",
  // Promo (Iteration 19): brand gold/original, only for the external agent
  // (MCP); 500 / 700 are its darker steps, like lavender's.
  gold: "#F6E668",
  gold500: "#ABA04A",
  gold700: "#5F5A2E",
  coral: "#FFB28C",
};

const C = Object.fromEntries(
  Object.entries(PALETTE).map(([key, hex]) => [key, new THREE.Color(hex)]),
);

// Floor heights: zone outlines, idle connectors, completed hops, live hop.
const FLOOR = { zone: 0.008, edge: 0.016, route: 0.024, live: 0.032 };
const MIN_DISTANCE = 7;
const MAX_DISTANCE = 160;
// Zoom-out cap relative to the fitted overview distance, and the margin the
// orbit target may stray beyond the topology bounds.
const ZOOM_OUT_LIMIT = 1.1;
// Direction arrow length in world units at the base line width.
// Promo (Iteration 10): about 70% of the main Grid's 0.4, to match the
// thinner lines.
const ARROW_SIZE = 0.28;
const PAN_MARGIN = 4;
const FOV = 30;
// Default view direction: the classic isometric angle of the reference
// diagram (30° elevation, 45° azimuth). Screen-right is +x −z on the floor.
const ISO_DIRECTION = new THREE.Vector3(
  Math.cos(Math.PI / 6) / Math.SQRT2,
  Math.sin(Math.PI / 6),
  Math.cos(Math.PI / 6) / Math.SQRT2,
).normalize();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Floor coordinates: x → world X, y → world Z. `elev` lifts a node off the
// floor. The arrangement mirrors the reference diagram: skills top-left,
// patterns to the left, memory and tools below, Knowledge and the Model to the
// right and above. Intelligence and external reach float above the floor;
// memory sits in a sunken well.
const FIXED_NODES = [
  { id: "user", label: "User", x: -5.2, y: -10.2, elev: 0, kind: "terminal" },
  { id: "engine", label: "Orchestrator", x: 0, y: 0, elev: 0, kind: "engine" },
  { id: "rag", label: "Knowledge", x: 8.2, y: -3.4, elev: 0, kind: "district" },
  { id: "llm", label: "Language model", x: 2.8, y: -9.8, elev: 0, kind: "llm" },
  // Promo: the external agent sits just past the floor's edge, by the tools.
  { id: "external", label: "Travel insurance agent (MCP)", x: 22.5, y: 6.6, elev: 0, kind: "district" },
];

const FIXED_EDGES = [
  ["user", "engine"],
  ["engine", "rag"],
  ["engine", "llm"],
  ["engine", "external"],
];

const ZONES = {
  skills: { label: "Skills", x: -9.4, y: -4.4, cols: 2, dx: 5.4, dy: 4.6, elev: 0, labelCorner: "bottom" },
  tools: { label: "Tools", x: 9.2, y: 6.6, cols: 3, dx: 4.6, dy: 4.2, elev: 0, labelCorner: "bottom" },
  patterns: { label: "Patterns", x: -3.6, y: 9.4, cols: 2, dx: 3.6, dy: 3.4, elev: 0, labelCorner: "bottom" },
  memory: { label: "Memory", x: 4.6, y: 13.4, cols: 3, dx: 2.7, dy: 2.7, elev: 0, labelCorner: "left", fixedCols: true, tint: true },
  mcp: { label: "MCP", x: 14.4, y: -6.4, cols: 1, dx: 2.6, dy: 2.6, elev: 0, labelCorner: "right", fixedCols: true },
};

// Fixed nodes that get their own district plate, as in the reference.
const DISTRICTS = {
  rag: { label: "", pad: 2.2, labelCorner: "right" },
  external: { label: "Outside your agent", pad: 2.6, labelCorner: "right" },
};

const ZONE_PADDING = 1.7;

// Zones whose members choose their own cells (see layoutZones).
const SLOTTED_ZONES = ["skills", "patterns", "tools"];

// Routing grid cell (Iteration 25). No line may use another line's cell or
// the cells beside it, so LINE_SPACING (two cells) is the smallest gap
// between two unrelated lines, a little wider than the old 0.3 lane gap.
const GRID_CELL = 0.2;
const LINE_SPACING = GRID_CELL * 2;
// Gap between the two lanes of a pair used in both directions (Iteration 22;
// Iteration 25: one line spacing, so each lane sits on a grid line).
const PAIR_GAP = LINE_SPACING;

const MEMORY_CUBES = [
  { kind: "project", id: "memory-project", label: "Project memory" },
  { kind: "skill-shared", id: "memory-skill-shared", label: "Shared memory" },
  { kind: "skill-local", id: "memory-skill-local", label: "Skill memory" },
];

// Height above the floor where the camera focuses and the label sits, and the
// footprint radius routes stop at.
const SHAPES = {
  engine: { anchor: 1.65, label: 2.5, radius: 1.8 },
  skill: { anchor: 1.5, label: 2.15, radius: 1.0 },
  tool: { anchor: 0.92, label: 1.55, radius: 0.65 },
  "external-tool": { anchor: 1.0, label: 1.85, radius: 0.65 },
  pattern: { anchor: 0.5, label: 1.2, radius: 1.0 },
  memory: { anchor: 0.82, label: 1.45, radius: 0.8 },
  llm: { anchor: 1.0, label: 2.55, radius: 1.0 },
  terminal: { anchor: 0.95, label: 2.3, radius: 0.75 },
  district: { anchor: 0.95, label: 2.25, radius: 0.85 },
};
const shapeOf = (node) => SHAPES[node.kind] || SHAPES.tool;
// One floor halo style for every shape: line width (px), dash and gap.
const HALO = { width: 1, dash: 0.18, gap: 0.16 };
// Edge opacity of every inactive shape (linear-space blending: keep it low).
const INACTIVE_EDGE = 0.32;

// Default view is the restrained technical look; Enhanced (presentation)
// strengthens the active path and lets the rest recede, by contrast alone:
// no bloom, blur or soft halos anywhere, every edge stays sharp. `enhance`
// eases between 0 and 1, so every difference below is a lerp on it.
const VIEW_KEY = "orchestratorGrid.view";
const VIEW_EASE = 10; // about 400ms to settle
// Labels that stay visible in Enhanced even off the active path.
const ANCHOR_NODES = new Set(["user", "engine", "llm"]);

// Node labels read in sentence case; short all-caps words stay acronyms.
const sentenceCase = (text) => String(text)
  .split(" ")
  .map((word, i) => {
    // Promo: an acronym in brackets, like "(MCP)", stays too.
    if (/^\(?[A-Z0-9]{2,4}\)?$/.test(word)) return word;
    const lower = word.toLowerCase();
    return i ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
  })
  .join(" ");

// One material for both states. `glass` 0 is a matte Taupe solid with lighter
// tops; 1 is unlit light: one static radial fade across the node's
// screen-space silhouette, brightest near its centre and smoothly darker
// toward the edges, with a thin, slightly brighter rim. `power` 1 shows the
// `lit` stops (the current node), 0 the `seen` stops (a visited node, two
// steps darker). The stops are set per node: Pink, Lavender on memory, one
// step brighter while selected. It ignores scene lights entirely. Every node
// compiles to the same program; only the uniforms differ.
const BODY_VERTEX = `uniform vec2 span;
  varying vec3 vWorld; varying vec3 vNormal; varying float vHeight;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vHeight = clamp((position.y - span.x) / max(span.y - span.x, 0.001), 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const BODY_FRAGMENT = `uniform vec3 body; uniform vec3 top;
  uniform vec3 lit0; uniform vec3 lit1; uniform vec3 lit2; uniform vec3 lit3; uniform vec3 litRim;
  uniform vec3 seen0; uniform vec3 seen1; uniform vec3 seen2; uniform vec3 seen3; uniform vec3 seenRim;
  uniform float glass; uniform float power; uniform float opacity; uniform float faceted;
  uniform vec2 center; uniform float radius;
  varying vec3 vWorld; varying vec3 vNormal; varying float vHeight;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 radial(vec3 c0, vec3 c1, vec3 c2, vec3 c3, float r) {
    vec3 c = mix(c0, c1, smoothstep(0.0, 0.5, r));
    c = mix(c, c2, smoothstep(0.35, 0.85, r));
    return mix(c, c3, smoothstep(0.75, 1.1, r));
  }
  void main() {
    vec3 n = faceted > 0.5 ? normalize(cross(dFdx(vWorld), dFdy(vWorld))) : normalize(vNormal);
    vec3 v = normalize(cameraPosition - vWorld);
    if (dot(n, v) < 0.0 && faceted > 0.5) n = -n;
    float side = 0.86 + 0.14 * dot(n, normalize(vec3(0.5, 0.55, -0.65)));
    vec3 matte = mix(body, top, smoothstep(0.6, 0.92, n.y)) * side;

    // 0 at the silhouette's centre, about 1 at its edge, in screen space.
    float r = length((gl_FragCoord.xy - center) / max(radius, 1.0));
    float p = clamp(power, 0.0, 1.0);
    vec3 light = mix(radial(seen0, seen1, seen2, seen3, r), radial(lit0, lit1, lit2, lit3, r), p);
    // A thin brighter rim keeps the silhouette crisp against the floor.
    float fresnel = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 3.0);
    light = mix(light, mix(seenRim, litRim, p), 0.55 * fresnel);
    // Static dither, only to keep the fade from banding.
    light += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
    gl_FragColor = vec4(mix(matte, max(light, 0.0), glass), opacity);
  }`;
// Fade stops per tier: centre, middle, edge, outermost, rim. Tier 0 is a
// visited node, 1 the current node, 2 a selected current node.
// Enhanced stops: brighter centres, more contrast toward the edge.
// Shape outline width in pixels, active and inactive.
const EDGE_WIDTH = 1.4;
const FADES_ENHANCED = {
  pink: [
    [C.pink500, C.pink600, C.pink700, C.pink900, C.pink500],
    [C.pink100, C.pink200, C.pink500, C.pink800, C.pink300],
    // Selected: the same small step as Default, never toward white.
    [C.pink100, C.pink200.clone().lerp(C.pink100, 0.3), C.pink400.clone().lerp(C.pink500, 0.5), C.pink700, C.pink300],
  ],
  lavender: [
    [C.lavender, C.lavender500, C.lavender700, C.taupe900, C.lavender500],
    [C.taupe200.clone().lerp(C.lavender, 0.5), C.lavender, C.lavender500, C.taupe900, C.lavender],
    [C.taupe200.clone().lerp(C.lavender, 0.5), C.lavender, C.lavender500.clone().lerp(C.lavender, 0.4), C.taupe900.clone().lerp(C.lavender700, 0.5), C.lavender],
  ],
  // Promo (Iteration 19): the external agent, the lavender recipe in gold.
  gold: [
    [C.gold, C.gold500, C.gold700, C.taupe900, C.gold500],
    [C.taupe200.clone().lerp(C.gold, 0.5), C.gold, C.gold500, C.taupe900, C.gold],
    [C.taupe200.clone().lerp(C.gold, 0.5), C.gold, C.gold500.clone().lerp(C.gold, 0.4), C.taupe900.clone().lerp(C.gold700, 0.5), C.gold],
  ],
};
const FADES = {
  pink: [
    [C.pink600, C.pink700, C.pink800, C.pink900, C.pink700],
    [C.pink300.clone().lerp(C.pink400, 0.35), C.pink400, C.pink600, C.pink800, C.pink600],
    [C.pink200, C.pink300, C.pink400, C.pink600, C.pink400],
  ],
  lavender: [
    [C.lavender500, C.lavender700, C.taupe900, C.taupe900, C.lavender700],
    [C.lavender, C.lavender500, C.lavender700, C.taupe900, C.lavender500],
    [C.lavender, C.lavender, C.lavender500, C.lavender700, C.lavender],
  ],
  gold: [
    [C.gold500, C.gold700, C.taupe900, C.taupe900, C.gold700],
    [C.gold, C.gold500, C.gold700, C.taupe900, C.gold500],
    [C.gold, C.gold, C.gold500, C.gold700, C.gold],
  ],
};
// Promo (Iteration 19): a node's colour family. Lavender for memory, gold
// for the external agent (MCP), pink for everything else.
const ACCENT = { lavender: "lavender", gold: "gold" };
function accentOf(node) {
  if (!node) return null;
  if (node.kind === "memory") return ACCENT.lavender;
  if (node.id === "external" || node.kind === "external-tool") return ACCENT.gold;
  return null;
}
// A route kept at its own vertices (Iteration 17: no resampling, so corner
// arcs stay as finely tessellated as they were built). `t` reads as
// distance travelled along it.
class RoutePath {
  constructor(points) {
    this.points = points;
    this.lengths = [0];
    for (let i = 1; i < points.length; i += 1) {
      this.lengths.push(this.lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    }
    this.length = this.lengths.at(-1) || 0.0001;
  }

  // Index of the segment holding distance `s`.
  segment(s) {
    let lo = 1;
    let hi = this.points.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.lengths[mid] < s) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  at(t, out = new THREE.Vector3()) {
    const s = clamp(t, 0, 1) * this.length;
    const i = this.segment(s);
    const span = this.lengths[i] - this.lengths[i - 1] || 1;
    return out.lerpVectors(this.points[i - 1], this.points[i], clamp((s - this.lengths[i - 1]) / span, 0, 1));
  }

  // Unit direction of travel at `t`.
  direction(t, out = new THREE.Vector3()) {
    const i = this.segment(clamp(t, 0, 1) * this.length);
    return out.subVectors(this.points[i], this.points[i - 1]).normalize();
  }

  // Flat xyz positions from `from` to `until`, ending exactly on `until`.
  positions(until = 1, from = 0) {
    const out = [];
    const start = this.at(from);
    out.push(start.x, start.y, start.z);
    const s0 = from * this.length;
    const s1 = until * this.length;
    for (let i = 1; i < this.points.length - 1; i += 1) {
      if (this.lengths[i] <= s0 + 1e-6) continue;
      if (this.lengths[i] >= s1 - 1e-6) break;
      const p = this.points[i];
      out.push(p.x, p.y, p.z);
    }
    const end = this.at(until);
    out.push(end.x, end.y, end.z);
    return out;
  }

  // Fraction travelled at each vertex `positions(until, from)` returns.
  fractions(until = 1, from = 0) {
    const out = [from];
    for (let i = 1; i < this.points.length - 1; i += 1) {
      const t = this.lengths[i] / this.length;
      if (t <= from + 1e-6 / this.length) continue;
      if (t >= until - 1e-6 / this.length) break;
      out.push(t);
    }
    out.push(until);
    return out;
  }
}

// One global router (Iteration 25). Every route of a turn is found together
// on an invisible floor grid (GRID_CELL). A route owns the cells it runs
// through; no other route may use those cells or the cells right beside them
// (a two-way pair owns a corridor one cell wider), so two unrelated lines are
// never closer than LINE_SPACING. A line may only pass another square on,
// straight through (a crossing). Node footprints plus a clearance margin are
// blocked except for each route's own ends. A* finds each route with one cost
// model, highest first: crossing (near-hard), running next to another route
// or hugging a shape, bending (a short jog more), length. Routes in a
// crossing are then ripped up and rerouted one at a time (see below).

// Clearance kept around every footprint box, in floor units.
const GRID_CLEARANCE = 0.6;
const GRID_COST = {
  // Near-hard when an active line is involved (about 20 floor units of
  // detour). Two idle dashed connectors may cross for less, so they never
  // circle the whole scene to avoid each other.
  crossing: 100,
  idleCrossing: 30,
  // Per cell run right next to another route's spacing band.
  proximity: 4,
  // Per cell run within two cells of a footprint's clearance (hugging).
  hug: 3,
  // High, so a line never takes a bend it does not need.
  bend: 50,
  // A bend straight after another (a one-cell leg) costs this much on top
  // (Iteration 18: small jogs stay expensive; longer ones pay two bends).
  jog: 80,
  // Per cell inside a zone plate neither end belongs to.
  zone: 1.5,
  length: 1,
  // Ports off the middle of a footprint side cost a little per cell.
  portOffset: 0.4,
  // Only when nothing legal exists: per cell alongside another route or
  // through another footprint.
  spacing: 300,
  footprint: 1000,
};
const GRID_ROUNDS = 8;
// Stop adding rounds once this much time is spent (ms).
const GRID_BUDGET = 80;
// Promo (Iteration 15): the promo routes by rounds only (no time budget), so
// the layout never depends on how busy the page is while it loads.
let gridBudget = GRID_BUDGET;
// Corner radius: half the line spacing, so rounding never brings two lines
// closer than the grid keeps them.
const ROUTE_RADIUS = LINE_SPACING / 2;
const GRID_DX = [1, 0, -1, 0];
const GRID_DZ = [0, 1, 0, -1];

// `nodes`: [{ id, x, z, hx, hz }] (footprint half extents); `plates`: zone
// rectangles; `routes`: [{ key, from, to, wide, active }] in floor terms,
// in routing order. Returns { paths: Map(key → [[x, z], ...]), stats }.
// Each path starts and ends inside its node's footprint, straight through the
// side it actually leaves or arrives by.
function routeOnGrid(nodes, plates, routes) {
  const started = performance.now();
  const cs = GRID_CELL;
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.hx); maxX = Math.max(maxX, n.x + n.hx);
    minZ = Math.min(minZ, n.z - n.hz); maxZ = Math.max(maxZ, n.z + n.hz);
  }
  const ox = minX - 3;
  const oz = minZ - 3;
  const W = Math.ceil((maxX + 3 - ox) / cs);
  const H = Math.ceil((maxZ + 3 - oz) / cs);
  const N = W * H;
  const cx = (i) => ox + (i + 0.5) * cs;
  const cz = (j) => oz + (j + 0.5) * cs;
  const ci = (x) => Math.floor((x - ox) / cs);
  const cj = (z) => Math.floor((z - oz) / cs);
  const inGrid = (i, j) => i >= 0 && j >= 0 && i < W && j < H;

  // Footprint blocks (box plus clearance) in cells, and the hugging ring.
  const index = new Map(nodes.map((n, k) => [n.id, k]));
  const rects = nodes.map((n) => ({
    i0: ci(n.x - n.hx - GRID_CLEARANCE + cs / 2),
    i1: ci(n.x + n.hx + GRID_CLEARANCE - cs / 2),
    j0: cj(n.z - n.hz - GRID_CLEARANCE + cs / 2),
    j1: cj(n.z + n.hz + GRID_CLEARANCE - cs / 2),
  }));
  const blocked = new Int16Array(N);
  const hug = new Uint8Array(N);
  rects.forEach((r, k) => {
    for (let j = Math.max(0, r.j0 - 2); j <= Math.min(H - 1, r.j1 + 2); j += 1) {
      for (let i = Math.max(0, r.i0 - 2); i <= Math.min(W - 1, r.i1 + 2); i += 1) {
        if (i >= r.i0 && i <= r.i1 && j >= r.j0 && j <= r.j1) blocked[j * W + i] = k + 1;
        else hug[j * W + i] = 1;
      }
    }
  });
  const usable = plates.slice(0, 30);
  const plateMask = new Int32Array(N);
  usable.forEach((p, b) => {
    for (let j = Math.max(0, cj(p.y0)); j <= Math.min(H - 1, cj(p.y1)); j += 1) {
      for (let i = Math.max(0, ci(p.x0)); i <= Math.min(W - 1, ci(p.x1)); i += 1) plateMask[j * W + i] |= 1 << b;
    }
  });
  const plateBit = (n) => usable.reduce((m, p, b) =>
    (n.x > p.x0 && n.x < p.x1 && n.z > p.y0 && n.z < p.y1 ? m | (1 << b) : m), 0);

  // Occupancy, as counts so a route can be ripped up again: centre-line
  // cells per axis, the spacing band per axis of the line that made it, and
  // the proximity ring outside the band.
  const lineX = new Int16Array(N);
  const lineZ = new Int16Array(N);
  const bandX = new Int16Array(N);
  const bandZ = new Int16Array(N);
  const near = new Int16Array(N);
  // Centre-line cells of this turn's active lines.
  const lineActive = new Int16Array(N);

  // Search scratch, reused across searches with a generation stamp. A state
  // packs (cell, direction, whether it has run straight since a bend).
  const S = N * 8;
  const g = new Float64Array(S);
  const seen = new Int32Array(S);
  const prev = new Int32Array(S);
  const closed = new Int32Array(S);
  const targetGen = new Int32Array(N);
  const targetDir = new Int8Array(N);
  const targetOff = new Float32Array(N);
  // Lines still to cross from each cell to the target (see `crossLeft`).
  const left = new Int16Array(N);
  const leftGen = new Int32Array(N);
  const deque = new Int32Array(N * 8);
  let gen = 0;
  let popped = 0;
  let heap = new Int32Array(1 << 16);
  let heapF = new Float64Array(1 << 16);
  let size = 0;
  const push = (s, f) => {
    if (size === heap.length) {
      const h2 = new Int32Array(size * 2); h2.set(heap); heap = h2;
      const f2 = new Float64Array(size * 2); f2.set(heapF); heapF = f2;
    }
    let k = size;
    size += 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heapF[p] <= f) break;
      heap[k] = heap[p]; heapF[k] = heapF[p];
      k = p;
    }
    heap[k] = s; heapF[k] = f;
  };
  const pop = () => {
    const top = heap[0];
    size -= 1;
    const s = heap[size];
    const f = heapF[size];
    if (size) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= size) break;
        if (c + 1 < size && heapF[c + 1] < heapF[c]) c += 1;
        if (heapF[c] >= f) break;
        heap[k] = heap[c]; heapF[k] = heapF[c];
        k = c;
      }
      heap[k] = s; heapF[k] = f;
    }
    return top;
  };
  const cellOf = (s) => s >> 3;
  const dirOf = (s) => (s >> 1) & 3;

  // Ring cells just outside a node's block, by side, with the outward
  // direction, limited to where a straight lead still meets the footprint.
  const ports = (k, wide) => {
    const n = nodes[k];
    const r = rects[k];
    const out = [];
    // The middle 60% of each side, so leads from two sides never meet in
    // the corner between the footprint and its box.
    const inset = wide ? PAIR_GAP / 2 : 0;
    const spanX = Math.max(cs * 0.6, n.hx * 0.6 - inset);
    const spanZ = Math.max(cs * 0.6, n.hz * 0.6 - inset);
    for (let j = r.j0; j <= r.j1; j += 1) {
      const off = Math.abs(cz(j) - n.z);
      if (off <= spanZ) out.push({ i: r.i1 + 1, j, d: 0, off }, { i: r.i0 - 1, j, d: 2, off });
    }
    for (let i = r.i0; i <= r.i1; i += 1) {
      const off = Math.abs(cx(i) - n.x);
      if (off <= spanX) out.push({ i, j: r.j1 + 1, d: 1, off }, { i, j: r.j0 - 1, d: 3, off });
    }
    return out.filter((p) => inGrid(p.i, p.j));
  };

  // Would entering `c` along `d` run alongside a line placed so far? A wide
  // route also checks the cells beside it.
  const alongside = (c, d, wide) => {
    const par = GRID_DX[d] ? bandX : bandZ;
    if (par[c]) return true;
    if (!wide) return false;
    const side = GRID_DX[d] ? W : 1;
    return (c - side >= 0 && par[c - side] > 0) || (c + side < N && par[c + side] > 0);
  };

  // Fewest lines a path from each cell to `route`'s target must cross,
  // found by a backward 0-1 breadth-first pass over cells (a relaxation of
  // the real rules, so it never overestimates). Cells that cannot reach the
  // target keep no entry.
  const crossLeft = (route, box) => {
    let head = N * 4;
    let tail = N * 4;
    const b = index.get(route.to) + 1;
    for (const p of ports(b - 1, route.wide)) {
      const c = p.j * W + p.i;
      leftGen[c] = gen;
      left[c] = 0;
      deque[tail++] = c;
    }
    while (head < tail) {
      const n = deque[head++];
      const dn = left[n];
      if (leftGen[n] !== gen) continue;
      const i = n % W;
      const j = (n - i) / W;
      for (let d = 0; d < 4; d += 1) {
        // The cell a forward move along `d` into `n` comes from.
        const pi = i - GRID_DX[d];
        const pj = j - GRID_DZ[d];
        if (pi < box[0] || pj < box[2] || pi > box[1] || pj > box[3]) continue;
        const c = pj * W + pi;
        if (blocked[c] || (GRID_DX[d] ? bandX : bandZ)[n]) continue;
        const cost = dn + ((GRID_DX[d] ? lineZ[n] : lineX[n]) > 0 ? 1 : 0);
        if (leftGen[c] === gen && left[c] <= cost) continue;
        leftGen[c] = gen;
        left[c] = cost;
        if (cost === dn) deque[--head] = c;
        else deque[tail++] = c;
      }
    }
  };

  // Cheapest path for `route` against what is placed; `box` limits the
  // search ([i0, i1, j0, j1]); `soft` turns hard rules into large costs.
  const search = (route, soft, box) => {
    gen += 1;
    size = 0;
    const a1 = index.get(route.from) + 1;
    const b1 = index.get(route.to) + 1;
    const tr = rects[b1 - 1];
    for (const p of ports(b1 - 1, route.wide)) {
      targetGen[p.j * W + p.i] = gen;
      targetDir[p.j * W + p.i] = (p.d + 2) % 4;
      targetOff[p.j * W + p.i] = p.off;
    }
    const avoid = ~(plateBit(nodes[a1 - 1]) | plateBit(nodes[b1 - 1]));
    const wide = route.wide;
    if (!soft) crossLeft(route, box);
    const C = GRID_COST;
    const [bi0, bi1, bj0, bj1] = box;
    const ti0 = tr.i0 - 1;
    const ti1 = tr.i1 + 1;
    const tj0 = tr.j0 - 1;
    const tj1 = tr.j1 + 1;
    // Inflated distance to the target plus the crossings no path from here
    // can avoid: the search heads straight for the cheapest way through
    // instead of flooding the floor before it accepts a crossing.
    const h = (i, j, c) => (Math.max(0, ti0 - i, i - ti1) + Math.max(0, tj0 - j, j - tj1)) * C.length * 2
      + (!soft && leftGen[c] === gen ? left[c] * C.idleCrossing : 0);
    // Cost of stepping into `c` along `d`, or -1 where that is not allowed.
    const enter = (c, d) => {
      let cost = C.length;
      const other = blocked[c];
      if (other) {
        if (other === a1 || other === b1 || !soft) return -1;
        cost += C.footprint;
      }
      const horizontal = (d & 1) === 0;
      const par = horizontal ? bandX : bandZ;
      if (par[c] || (wide && (par[c - (horizontal ? W : 1)] > 0 || par[c + (horizontal ? W : 1)] > 0))) {
        if (!soft) return -1;
        cost += C.spacing;
      }
      const across = horizontal ? lineZ[c] : lineX[c];
      if (across) cost += (route.active || lineActive[c] ? C.crossing : C.idleCrossing) * across;
      else if (near[c] && !bandX[c] && !bandZ[c]) cost += C.proximity;
      if (plateMask[c] & avoid) cost += C.zone;
      if (hug[c]) cost += C.hug;
      return cost;
    };
    for (const p of ports(a1 - 1, wide)) {
      const c = p.j * W + p.i;
      const extra = enter(c, p.d);
      if (extra < 0) continue;
      // The lead through the clearance counts as a straight run.
      const s0 = (c << 3) | (p.d << 1) | 1;
      const cost = extra + C.portOffset * (p.off / cs);
      if (seen[s0] === gen && g[s0] <= cost) continue;
      seen[s0] = gen; g[s0] = cost; prev[s0] = -1;
      push(s0, cost + h(p.i, p.j, c));
    }
    while (size) {
      const s0 = pop();
      if (closed[s0] === gen) continue;
      closed[s0] = gen;
      popped += 1;
      const run = s0 & 1;
      const d = (s0 >> 1) & 3;
      const c = s0 >> 3;
      if (targetGen[c] === gen && targetDir[c] === d) {
        const states = [];
        for (let k = s0; k >= 0; k = prev[k]) states.push(k);
        return states.reverse();
      }
      const i = c % W;
      const j = (c - i) / W;
      // No bend inside another route's band: crossings stay square.
      const inBand = bandX[c] > 0 || bandZ[c] > 0;
      const g0 = g[s0];
      for (let q = 0; q < 3; q += 1) {
        const nd = q === 0 ? d : (d + (q === 1 ? 1 : 3)) & 3;
        const bend = q !== 0;
        if (bend && inBand) continue;
        const ni = i + GRID_DX[nd];
        const nj = j + GRID_DZ[nd];
        if (ni < bi0 || nj < bj0 || ni > bi1 || nj > bj1) continue;
        const nc = nj * W + ni;
        const step = enter(nc, nd);
        if (step < 0) continue;
        // A bend right after a bend (a one-cell leg) is a jog.
        const ns = (nc << 3) | (nd << 1) | (bend ? 0 : 1);
        const cost = g0 + step + (bend ? C.bend + (run ? 0 : C.jog) : 0);
        if (seen[ns] === gen && g[ns] <= cost) continue;
        seen[ns] = gen; g[ns] = cost; prev[ns] = s0;
        push(ns, cost + h(ni, nj, nc));
      }
    }
    return null;
  };

  const full = [0, W - 1, 0, H - 1];
  const find = (route) => {
    const states = search(route, false, full);
    if (states) return { states, soft: false };
    const forced = search(route, true, full);
    return forced ? { states: forced, soft: true } : null;
  };

  // Centre-line cells of a found route with its straight leads into both
  // footprints, each with whether it runs along x and along z.
  const centreLine = (states) => {
    const cells = states.map((s) => [cellOf(s), dirOf(s)]);
    const lead = Math.ceil(GRID_CLEARANCE / cs);
    const [c0, d0] = cells[0];
    const [cl, dl] = cells.at(-1);
    for (let k = 1; k <= lead; k += 1) {
      cells.unshift([c0 - k * (GRID_DX[d0] + GRID_DZ[d0] * W), d0]);
      cells.push([cl + k * (GRID_DX[dl] + GRID_DZ[dl] * W), dl]);
    }
    return cells.map(([c, d], k) => {
      // A corner cell belongs to both legs.
      const dn = k + 1 < cells.length ? cells[k + 1][1] : d;
      return { c, alongX: GRID_DX[d] !== 0 || GRID_DX[dn] !== 0, alongZ: GRID_DZ[d] !== 0 || GRID_DZ[dn] !== 0 };
    }).filter(({ c }) => c >= 0 && c < N);
  };

  // Adds (sign 1) or removes (sign -1) a route's centre line and bands.
  const stamp = (hit, route, sign) => {
    const reach = route.wide ? 2 : 1;
    for (const { c, alongX, alongZ } of hit.line) {
      if (route.active) lineActive[c] += sign;
      if (alongX) lineX[c] += sign;
      if (alongZ) lineZ[c] += sign;
      const i = c % W;
      const j = (c - i) / W;
      for (let v = -reach - 1; v <= reach + 1; v += 1) {
        for (let u = -reach - 1; u <= reach + 1; u += 1) {
          if (!inGrid(i + u, j + v)) continue;
          const nc = (j + v) * W + i + u;
          if (Math.abs(u) <= reach && Math.abs(v) <= reach) {
            if (alongX) bandX[nc] += sign;
            if (alongZ) bandZ[nc] += sign;
          } else {
            near[nc] += sign;
          }
        }
      }
    }
  };

  // Cells → floor polyline: interior start, corners, interior end.
  const polyline = (states, route) => {
    const a = nodes[index.get(route.from)];
    const b = nodes[index.get(route.to)];
    const at = (s) => {
      const c = cellOf(s);
      const i = c % W;
      return [cx(i), cz((c - i) / W)];
    };
    const [x0, z0] = at(states[0]);
    const pts = [GRID_DX[dirOf(states[0])] ? [a.x, z0] : [x0, a.z]];
    for (let k = 1; k < states.length; k += 1) {
      if (dirOf(states[k]) !== dirOf(states[k - 1])) pts.push(at(states[k - 1]));
    }
    const [xl, zl] = at(states.at(-1));
    pts.push(GRID_DX[dirOf(states.at(-1))] ? [b.x, zl] : [xl, b.z]);
    return pts;
  };

  const hits = new Array(routes.length).fill(null);
  const place = (k) => {
    const route = routes[k];
    if (!index.has(route.from) || !index.has(route.to)) return;
    const hit = find(route);
    if (!hit) return;
    hit.line = centreLine(hit.states);
    let bends = 0;
    for (let q = 1; q < hit.states.length; q += 1) if (dirOf(hit.states[q]) !== dirOf(hit.states[q - 1])) bends += 1;
    hit.drawn = hit.states.length * GRID_COST.length + bends * GRID_COST.bend;
    hits[k] = hit;
    stamp(hit, route, 1);
  };
  // Crossings of the whole layout: every centre-line cell a route passes
  // straight through while another route's line runs across it.
  const evaluate = () => {
    const blame = new Set();
    let crossings = 0;
    let violations = 0;
    let drawn = 0;
    hits.forEach((hit, k) => {
      if (!hit) return;
      drawn += hit.drawn;
      if (hit.soft) {
        violations += 1;
        blame.add(k);
      }
      for (const { c, alongX, alongZ } of hit.line) {
        if (alongX && alongZ) continue;
        if ((alongX && lineZ[c]) || (alongZ && lineX[c])) {
          crossings += 0.5;
          blame.add(k);
        }
      }
    });
    return { crossings: Math.round(crossings), violations, drawn, blame };
  };

  routes.forEach((_, k) => place(k));
  let rounds = 1;
  let state = evaluate();
  // Lines another route's path runs across, with that route lifted off.
  const crossingsOf = (hit) => hit.line.reduce((n, { c, alongX, alongZ }) =>
    n + (alongX !== alongZ && ((alongX && lineZ[c]) || (alongZ && lineX[c])) ? 1 : 0), 0);
  // Rip-up and reroute, one route at a time against all the others: a
  // route in a crossing or a forced violation is lifted, routed again and
  // the new path kept only if it crosses less (or as much, drawn shorter),
  // so every pass can only improve the layout. Passes repeat while they
  // still improve something and time allows.
  while (state.blame.size && rounds < GRID_ROUNDS && performance.now() - started < gridBudget) {
    rounds += 1;
    let improved = false;
    for (const k of [...state.blame].sort((p, q) => p - q)) {
      if (performance.now() - started > gridBudget) break;
      const old = hits[k];
      if (!old) continue;
      stamp(old, routes[k], -1);
      const weight = routes[k].active ? GRID_COST.crossing : GRID_COST.idleCrossing;
      const before = (old.soft ? 1e6 : 0) + crossingsOf(old) * weight + old.drawn;
      hits[k] = null;
      place(k);
      const next = hits[k];
      const after = next ? (next.soft ? 1e6 : 0) + crossingsOf(next) * weight + next.drawn : Infinity;
      if (after < before - 1e-6) {
        improved = true;
      } else {
        if (next) stamp(next, routes[k], -1);
        hits[k] = old;
        stamp(old, routes[k], 1);
      }
    }
    state = evaluate();
    if (!improved) break;
  }
  const best = { hits, crossings: state.crossings, violations: state.violations };
  const paths = new Map();
  best.hits.forEach((hit, k) => {
    if (hit) paths.set(routes[k].key, polyline(hit.states, routes[k]));
  });
  return {
    paths,
    stats: {
      crossings: best.crossings,
      violations: best.violations,
      rounds,
      popped,
      routes: routes.length,
      ms: Math.round((performance.now() - started) * 10) / 10,
    },
  };
}

function segmentDistance(x, z, [x0, z0], [x1, z1]) {
  const vx = x1 - x0;
  const vz = z1 - z0;
  const t = clamp(((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1), 0, 1);
  return Math.hypot(x - (x0 + vx * t), z - (z0 + vz * t));
}

// Moves each leg of an orthogonal polyline sideways by its shift. Neighbouring
// legs are perpendicular, so they just stretch or shrink to stay joined.
function shiftLanes(points, shifts) {
  const out = points.map(([x, z]) => [x, z]);
  shifts.forEach((shift, i) => {
    if (!shift) return;
    const alongX = Math.abs(points[i + 1][1] - points[i][1]) < 0.05;
    const axis = alongX ? 1 : 0;
    out[i][axis] += shift;
    out[i + 1][axis] += shift;
  });
  return out;
}

// Floor polyline with small rounded corners: each corner is a true circular
// fillet tessellated about every 3 degrees (at least 16 segments), so curves
// stay smooth at the closest zoom and in recordings. The ends are the ports.
// `keep` is how far this lane sits right of its pair's centre line (negative:
// left); corners then share the centre line's arc, so a two-way pair keeps
// an even gap through every bend (Iteration 22).
function floorPath(points, y, keep = 0) {
  const v = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  const smooth = [v[0]];
  const u1 = new THREE.Vector3();
  const u2 = new THREE.Vector3();
  for (let i = 1; i < v.length - 1; i += 1) {
    const prev = v[i - 1];
    const corner = v[i];
    const next = v[i + 1];
    u1.subVectors(prev, corner);
    u2.subVectors(next, corner);
    const legA = u1.length();
    const legB = u2.length();
    if (legA < 1e-4 || legB < 1e-4) continue;
    u1.divideScalar(legA);
    u2.divideScalar(legB);
    const inner = Math.acos(clamp(u1.dot(u2), -1, 1));
    const turn = Math.PI - inner;
    if (turn < 0.01) continue;
    // A near-reversal would fillet into a loop; leave it a sharp corner.
    if (turn > Math.PI * 0.9) {
      smooth.push(corner.clone());
      continue;
    }
    const half = Math.tan(inner / 2);
    let r;
    if (keep) {
      // Right turn with the lane on the right: it is the inner lane.
      const right = u1.x * u2.z - u1.z * u2.x < 0;
      const off = right === keep > 0 ? -Math.abs(keep) : Math.abs(keep);
      // The partner's legs are about 2|keep| longer (inner) or shorter
      // (outer); the centre radius respects both lanes' clamps.
      const leg = Math.min(legA, legB);
      const partner = leg - 2 * off;
      const centre = Math.min(ROUTE_RADIUS + Math.abs(keep), leg * 0.45 - off, partner * 0.45 + off);
      r = Math.max(0.01, centre + off);
    } else {
      r = Math.min(ROUTE_RADIUS / half, legA * 0.45, legB * 0.45) * half;
    }
    const tangent = r / half;
    const p0 = corner.clone().addScaledVector(u1, tangent);
    const centre = corner.clone().addScaledVector(u1.clone().add(u2).normalize(), r / Math.sin(inner / 2));
    const p1 = corner.clone().addScaledVector(u2, tangent);
    const a0 = Math.atan2(p0.z - centre.z, p0.x - centre.x);
    let delta = Math.atan2(p1.z - centre.z, p1.x - centre.x) - a0;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    const steps = Math.max(16, Math.ceil(turn / THREE.MathUtils.degToRad(3)));
    for (let k = 0; k <= steps; k += 1) {
      const a = a0 + (delta * k) / steps;
      smooth.push(new THREE.Vector3(centre.x + Math.cos(a) * r, y, centre.z + Math.sin(a) * r));
    }
  }
  smooth.push(v.at(-1));
  return new RoutePath(smooth);
}

// Colours fading from dim at the start to full at the end, so a hop's
// direction reads without arrowheads.
function gradientColors(count, color, dim = 0.28, from = null) {
  const start = from || color.clone().multiplyScalar(dim);
  const out = [];
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    c.copy(start).lerp(color, count > 1 ? i / (count - 1) : 1);
    out.push(c.r, c.g, c.b);
  }
  return out;
}

function circlePositions(center, radius, segments = 48, phase = 0) {
  const positions = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2 + phase;
    positions.push(
      center.x + Math.cos(angle) * radius,
      center.y,
      center.z + Math.sin(angle) * radius,
    );
  }
  return positions;
}

// Floor outline of a shape's plan: the convex hull of its vertices seen from
// above, pushed out by `margin` with round corners, so the marker keeps the
// shape's own outline and corner rounding.
function footprintPositions(geometries, margin, segments = 6) {
  const points = [];
  for (const geometry of geometries) {
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i += 1) points.push([position.getX(i), position.getZ(i)]);
  }
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 1e-9) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  let hull = [...half(points), ...half([...points].reverse())];
  // Drop near-duplicate neighbours so tiny edges don't bend the normals.
  hull = hull.filter((p, i) => {
    const q = hull[(i + 1) % hull.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3;
  });
  const count = hull.length;
  const normal = (a, b) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz) || 1;
    return Math.atan2(-dx / length, dz / length);
  };
  const positions = [];
  for (let i = 0; i < count; i += 1) {
    const p = hull[i];
    let from = normal(hull[(i + count - 1) % count], p);
    let to = normal(p, hull[(i + 1) % count]);
    while (to < from) to += Math.PI * 2;
    const steps = Math.max(1, Math.ceil(((to - from) / (Math.PI / 2)) * segments));
    for (let k = 0; k <= steps; k += 1) {
      const angle = from + ((to - from) * k) / steps;
      positions.push(p[0] + Math.cos(angle) * margin, 0, p[1] + Math.sin(angle) * margin);
    }
  }
  positions.push(positions[0], positions[1], positions[2]);
  return positions;
}

class OrchestratorGrid3D {
  constructor(canvas, options = {}) {
    this.promoMode = Boolean(options.promo);
    if (this.promoMode) gridBudget = Infinity;
    this.canvas = canvas;
    this.activityLabel = options.activityLabel || null;
    this.activityIndex = options.activityIndex || null;
    this.activitySteps = options.activitySteps || null;
    this.mapState = options.mapState || null;
    this.activityCard = options.activityCard || null;
    this.previousTurnButton = options.previousTurnButton || null;
    this.nextTurnButton = options.nextTurnButton || null;
    this.sequenceRail = options.sequenceRail || null;
    this.activeSkillLabel = options.activeSkillLabel || null;
    this.sequenceName = options.sequenceName || null;
    this.sequenceStatus = options.sequenceStatus || null;
    this.sequenceOrigin = options.sequenceOrigin || null;
    this.sequenceProgress = options.sequenceProgress || null;
    this.sequenceSteps = options.sequenceSteps || null;
    this.nodes = new Map();
    this.edges = [];
    this.skills = [];
    this.tools = [];
    this.mcpTools = [];
    this.patterns = [];
    this.memories = [];
    this.activeNode = "engine";
    this.route = null;
    this.persistentRoutes = [];
    this.visitedNodes = new Set();
    this.hoverOrder = null;
    this.turnIndex = 0;
    this.traceCounter = 0;
    this.currentTraceSteps = [];
    this.currentControlledSequence = null;
    this.currentActiveSkill = null;
    this.turnHistory = [];
    this.selectedTurnPosition = -1;
    this.time = 0;
    this.isAnimating = false;
    this.traceHidden = false;
    // Stays false until the camera is moved by hand, so load, resize and new
    // topology keep refitting the whole grid instead of a hand-placed view.
    this.viewUserAdjusted = false;
    this.reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // 3D bookkeeping.
    this.nodeViews = new Map();
    this.edgeViews = new Map();
    this._hoverPoint = new THREE.Vector3();
    this.zoneViews = new Map();
    this.routeViews = [];
    this.routeSource = null;
    this.routeSourceLength = -1;
    this.lineMaterials = new Set();
    this.layoutKey = "";
    this.layoutSettling = 0;
    this.pointerNodeId = null;
    this.cameraTween = null;
    this.viewOffset = { x: 0, y: 0 };
    this.width = 1;
    this.height = 1;
    this.needsFit = true;
    this.hasFitted = false;

    let stored = null;
    try {
      stored = localStorage.getItem(VIEW_KEY);
    } catch {}
    this.viewMode = stored === "enhanced" ? "enhanced" : "default";
    this.enhance = this.viewMode === "enhanced" ? 1 : 0;
    this.canvas.parentElement?.classList.toggle("is-enhanced", this.enhance === 1);

    this.resetTopology();
    this.bindTraceHover();
    this.bindTurnNavigation();

    try {
      this.initScene();
      this.bindViewControls();
    } catch (error) {
      console.error("Orchestrator Grid: WebGL unavailable", error);
      this.gl = null;
      this.setState("3D view unavailable");
    }

    // The trace card grows during a turn; refit once the turn settles.
    if (this.activityCard) {
      new ResizeObserver(() => {
        this.cardDirty = true;
      }).observe(this.activityCard);
    }
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // ---------------------------------------------------------------- scene

  initScene() {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.gl = renderer;

    const scene = new THREE.Scene();
    scene.background = C.taupe950.clone();
    scene.fog = new THREE.Fog(C.taupe950, 70, 190);
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);
    this.camera.position.copy(ISO_DIRECTION).multiplyScalar(70);
    this.camera.lookAt(0, 0, 0);

    this.root = new THREE.Group();
    scene.add(this.root);
    this.routeLayer = new THREE.Group();
    scene.add(this.routeLayer);
    // Background-coloured patches that break an idle line where an active
    // route crosses over it.

    this.buildFloor();
    this.buildRings();
    this.buildActiveRoute();

    // Light comes from the materials; the composer only keeps blending in
    // linear space before the sRGB output.
    this.finalComposer = new EffectComposer(renderer);
    this.finalComposer.addPass(new RenderPass(scene, this.camera));
    this.finalComposer.addPass(new OutputPass());

    // HTML labels, layered over the canvas and under the header and card.
    this.labels = new CSS2DRenderer();
    const labelRoot = this.labels.domElement;
    labelRoot.className = "grid-labels";
    labelRoot.setAttribute("aria-hidden", "true");
    this.canvas.insertAdjacentElement("afterend", labelRoot);

    this._rim = new THREE.Color();
    this._floor = new THREE.Color();
    this.raycaster = new THREE.Raycaster();
    this.pickables = [];
  }

  // "default" or "enhanced". Eases over about 400ms unless `instant`; never
  // moves the camera or the layout. recording.js switches without persisting.
  setViewMode(mode, { persist = true, instant = false } = {}) {
    this.viewMode = mode === "enhanced" ? "enhanced" : "default";
    if (instant) this.enhance = this.viewMode === "enhanced" ? 1 : 0;
    this.canvas.parentElement?.classList.toggle("is-enhanced", this.viewMode === "enhanced");
    if (persist) {
      try {
        localStorage.setItem(VIEW_KEY, this.viewMode);
      } catch {}
    }
  }

  // Draws the frame. No bloom or blur passes: crispness is the look.
  renderScene() {
    this.finalComposer.render();
  }

  lineMaterial({ color = C.taupe600, linewidth = 1, opacity = 1, dashed = false, dashSize = 0.4, gapSize = 0.5 } = {}) {
    const material = new LineMaterial({
      color: new THREE.Color(color),
      linewidth,
      transparent: true,
      opacity,
      dashed,
      dashSize,
      gapSize,
      worldUnits: false,
    });
    // While recording, line widths are in output pixels times the output scale
    // (recording.js supersamples), so they match at any export size.
    const ratio = this.recording ? 1 / (this.recordLineScale || 1) : this.pixelRatio();
    material.resolution.set(this.width * ratio, this.height * ratio);
    this.lineMaterials.add(material);
    return material;
  }

  pixelRatio() {
    return this.gl ? this.gl.getPixelRatio() : 1;
  }

  disposeLineMaterial(material) {
    this.lineMaterials.delete(material);
    material.dispose();
  }

  // A faint 2-unit grid that fades out radially, so it dissolves toward the
  // horizon instead of ending in a hard edge.
  buildFloor() {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        color: { value: C.taupe900.clone() },
        opacity: { value: 0.9 },
        cell: { value: 2 },
        // Promo: the floor ends before the external agent.
        fade: { value: new THREE.Vector2(12.5, 20.5) },
        // Promo (Iteration 17, hero): the assembly radius growing out of the
        // Orchestrator (`origin`; reveal = radius, soft edge), the heartbeat
        // ring (radius, width, strength) in Pink 400, and the cursor light
        // (drawing-buffer px x, y, radius, amount) toward Taupe 600.
        origin: { value: new THREE.Vector2(0, 0) },
        reveal: { value: new THREE.Vector2(1e6, 1) },
        ring: { value: new THREE.Vector3(0, 1, 0) },
        pink: { value: C.pink400.clone() },
        hover: { value: new THREE.Vector4(0, 0, 1, 0) },
        light: { value: C.taupe600.clone() },
      },
      vertexShader: `varying vec2 vFloor;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vFloor = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `uniform vec3 color; uniform float opacity; uniform float cell; uniform vec2 fade;
        uniform vec2 origin; uniform vec2 reveal; uniform vec3 ring; uniform vec3 pink; uniform vec4 hover; uniform vec3 light;
        varying vec2 vFloor;
        void main() {
          vec2 c = vFloor / cell;
          vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
          float line = 1.0 - min(min(g.x, g.y), 1.0);
          float radial = 1.0 - smoothstep(fade.x, fade.y, length(vFloor));
          float d = length(vFloor - origin);
          float shown = smoothstep(0.0, 1.0, clamp((reveal.x - d) / reveal.y, 0.0, 1.0));
          // Heartbeat (Iteration 18): a crisp Pink 400 ring line (about 1.5px)
          // with a soft glow either side; floor lines it passes turn pink.
          float dr = abs(d - ring.x);
          float band = ring.z * max(0.0, 1.0 - dr / ring.y);
          float core = ring.z * (1.0 - smoothstep(0.75, 1.75, dr / max(fwidth(d), 1e-4)));
          float halo = ring.z * exp(-dr * dr / (ring.y * ring.y * 0.35));
          float near = 0.0;
          if (hover.w > 0.0) {
            float h = clamp(1.0 - length(gl_FragCoord.xy - hover.xy) / hover.z, 0.0, 1.0);
            near = h * h * (3.0 - 2.0 * h) * hover.w;
          }
          vec3 tint = mix(mix(color, light, near * 0.7), pink, min(1.0, band * 2.0));
          float alpha = line * radial * radial * shown * (opacity + near * 0.45 + band);
          float glowA = (core * 0.9 + halo * 0.14) * radial * shown;
          float total = alpha + glowA;
          gl_FragColor = vec4(total > 0.0 ? (tint * alpha + pink * glowA) / total : tint, min(1.0, total));
        }`,
    });
    this.floorMaterial = material;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), material);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.renderOrder = -1;
    this.scene.add(floor);
  }

  buildRings() {
    const make = (color, linewidth, dashSize, gapSize, segments = 96) => {
      const geometry = new LineGeometry();
      geometry.setPositions(circlePositions(new THREE.Vector3(), 1, segments, Math.PI / 6));
      const line = new Line2(geometry, this.lineMaterial({
        color,
        linewidth,
        dashed: true,
        dashSize,
        gapSize,
      }));
      line.computeLineDistances();
      line.visible = false;
      this.scene.add(line);
      return line;
    };
    // Pink: the skill that holds the conversation. Light Taupe dashes: a
    // skill running an authored, controlled sequence. The finer dashes mark
    // the node the turn is visiting right now. syncRings shapes each one.
    // Every halo shares one line width, dash and gap, whatever the shape
    // (Iteration 17).
    this.activeSkillRing = make(C.pink400, 1, HALO.dash, HALO.gap);
    this.controlRing = make(C.taupe200, 1, HALO.dash, HALO.gap);
    this.visitRing = make(C.pink400, 1, HALO.dash, HALO.gap, 6);
  }

  // Cached floor footprint outline for a node kind, `margin` outside the shape.
  footprint(kind, margin) {
    const key = `${kind}:${margin}`;
    this.footprintCache = this.footprintCache || new Map();
    if (!this.footprintCache.has(key)) {
      const outline = footprintPositions(this.geometry(kind).map((part) => part.geometry), margin);
      // Halos are drawn from it: resample at an even step so no shape gets a
      // pile of tiny overlapping segments (that read as a thicker line).
      const points = [];
      for (let i = 0; i < outline.length; i += 3) points.push(new THREE.Vector3(outline[i], 0, outline[i + 2]));
      const path = new RoutePath(points);
      const steps = Math.max(48, Math.ceil(path.length / 0.04));
      const even = [];
      const p = new THREE.Vector3();
      for (let i = 0; i <= steps; i += 1) {
        path.at(i / steps, p);
        even.push(p.x, 0, p.z);
      }
      this.footprintCache.set(key, margin > 0 ? even : outline);
    }
    return this.footprintCache.get(key);
  }

  buildActiveRoute() {
    const geometry = new LineGeometry();
    geometry.setPositions([0, 0, 0, 0, 0.01, 0]);
    // A solid line drawn along the floor with a small bright head. Enhanced
    // adds a bright core inside it (two-tone, hard edges) and a sharp
    // segment just behind the head.
    this.liveLine = new Line2(geometry, this.lineMaterial({ color: C.pink400, linewidth: 1.5 }));
    this.liveLine.visible = false;
    this.scene.add(this.liveLine);

    this.liveCore = new Line2(new LineGeometry(), this.lineMaterial({ color: C.pink200, linewidth: 1 }));
    this.liveCore.position.y = 0.002;
    this.liveCore.renderOrder = 1;
    this.liveCore.visible = false;
    this.scene.add(this.liveCore);

    this.liveTrail = new Line2(new LineGeometry(), this.lineMaterial({ color: C.pink100, linewidth: 1 }));
    this.liveTrail.position.y = 0.004;
    this.liveTrail.renderOrder = 2;
    this.liveTrail.visible = false;
    this.scene.add(this.liveTrail);
    // No route line writes depth, so the core and trail never z-fight the
    // edge; render order alone puts them on top.
    this.liveLine.material.depthWrite = false;
    for (const line of [this.liveCore, this.liveTrail]) {
      line.material.depthWrite = false;
    }

    this.liveHead = new THREE.Group();
    this.liveHeadDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 12),
      new THREE.MeshBasicMaterial({ color: C.pink200 }),
    );
    this.liveHeadDot.position.y = 0.03;
    this.liveHead.add(this.liveHeadDot);
    this.liveHead.visible = false;
    this.scene.add(this.liveHead);
  }

  // ------------------------------------------------------------ controls

  bindViewControls() {
    // Promo: the Grid is a fixed background, not user-navigable. No wheel,
    // pointer, touch or key handlers, so nothing blocks page scrolling.
    if (this.promoMode) {
      const controls = new OrbitControls(this.camera, document.createElement("div"));
      controls.enabled = false;
      controls.enableDamping = false;
      this.controls = controls;
      return;
    }
    const controls = new OrbitControls(this.camera, this.canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.screenSpacePanning = false;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.rotateSpeed = 0.6;
    controls.panSpeed = 0.9;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.addEventListener("start", () => {
      this.cancelTween();
      this.viewUserAdjusted = true;
    });
    this.controls = controls;

    // Wheel is handled here, ahead of OrbitControls, so trackpads behave as
    // before: two-finger scroll pans, pinch and mouse wheel zoom at the cursor.
    this.wheelGestureMode = null;
    this.wheelGestureTimer = null;
    this.canvas.parentElement.addEventListener(
      "wheel",
      (event) => {
        if (event.target !== this.canvas) return;
        event.preventDefault();
        event.stopPropagation();
        this.onWheel(event);
      },
      { passive: false, capture: true },
    );

    let down = null;
    this.canvas.addEventListener("pointerdown", (event) => {
      down = { x: event.clientX, y: event.clientY, button: event.button };
      if (event.button === 1) this.canvas.classList.add("is-middle-panning");
    });
    this.canvas.addEventListener("pointerup", (event) => {
      this.canvas.classList.remove("is-middle-panning");
      if (!down) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      const button = down.button;
      down = null;
      if (button !== 0 || moved > 5) return;
      const nodeId = this.pickNode(event.clientX, event.clientY);
      this.selectedNodeId = nodeId;
      if (nodeId) this.focusNode(nodeId);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (event.buttons) return;
      this.pointerNodeId = this.pickNode(event.clientX, event.clientY);
      this.canvas.style.cursor = this.pointerNodeId ? "pointer" : "";
    });
    this.canvas.addEventListener("pointerleave", () => {
      this.pointerNodeId = null;
      this.canvas.style.cursor = "";
    });
    this.canvas.addEventListener("auxclick", (event) => {
      if (event.button === 1) event.preventDefault();
    });
    this.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    this.canvas.addEventListener("dblclick", (event) => {
      if (!this.pickNode(event.clientX, event.clientY)) this.resetView();
    });

    const isTypingTarget = (target) => {
      if (!target || typeof target !== "object") return false;
      const tag = String(target.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      return Boolean(target.isContentEditable);
    };

    window.addEventListener("keydown", (event) => {
      if (isTypingTarget(event.target) || isTypingTarget(document.activeElement)) {
        return;
      }
      if (event.key === "Escape") {
        this.resetView();
        return;
      }
      if (event.code !== "Space" && event.key !== " ") return;
      if (event.repeat) return;
      event.preventDefault();
      this.traceHidden = !this.traceHidden;
    });
  }

  onWheel(event) {
    this.cancelTween();
    this.viewUserAdjusted = true;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.height : 1;

    // macOS trackpad pinch arrives as ctrl+wheel.
    if (event.ctrlKey) {
      this.clearWheelGesture();
      const factor = clamp(Math.exp(-event.deltaY * unit * 2.4 * 0.0016), 0.5, 2);
      this.zoomAt(event.clientX, event.clientY, factor);
      return;
    }

    if (!this.wheelGestureMode) {
      const horizontal = Math.abs(event.deltaX) > 0.5;
      const smoothVertical = event.deltaMode === 0 && Math.abs(event.deltaY) < 80;
      this.wheelGestureMode = horizontal || smoothVertical ? "pan" : "zoom";
    }
    window.clearTimeout(this.wheelGestureTimer);
    this.wheelGestureTimer = window.setTimeout(() => this.clearWheelGesture(), 140);

    if (this.wheelGestureMode === "pan") {
      this.panBy(event.deltaX * unit, event.deltaY * unit);
      return;
    }
    const factor = clamp(Math.exp(-event.deltaY * unit * 0.0016), 0.5, 2);
    this.zoomAt(event.clientX, event.clientY, factor);
  }

  clearWheelGesture() {
    window.clearTimeout(this.wheelGestureTimer);
    this.wheelGestureTimer = null;
    this.wheelGestureMode = null;
  }

  pointerNdc(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  // Dolly toward whatever sits under the pointer, keeping it anchored.
  zoomAt(clientX, clientY, factor) {
    const camera = this.camera;
    const target = this.controls.target;
    this.raycaster.setFromCamera(this.pointerNdc(clientX, clientY), camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -target.y);
    const anchor = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(plane, anchor)) anchor.copy(target);
    const distance = camera.position.distanceTo(target);
    const next = clamp(distance / factor, MIN_DISTANCE, this.controls.maxDistance);
    const ratio = next / distance;
    camera.position.sub(anchor).multiplyScalar(ratio).add(anchor);
    target.sub(anchor).multiplyScalar(ratio).add(anchor);
    this.controls.update();
  }

  // Slide the camera over the floor by a screen-space amount.
  panBy(dx, dy) {
    const camera = this.camera;
    const target = this.controls.target;
    const distance = camera.position.distanceTo(target);
    const unitsPerPixel = (2 * distance * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / this.height;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
    right.y = 0;
    right.normalize();
    const forward = new THREE.Vector3().subVectors(target, camera.position);
    forward.y = 0;
    forward.normalize();
    const elevation = Math.max(0.3, (camera.position.y - target.y) / distance);
    const move = right
      .multiplyScalar(dx * unitsPerPixel)
      .add(forward.multiplyScalar((dy * unitsPerPixel) / elevation));
    camera.position.add(move);
    target.add(move);
    this.controls.update();
  }

  pickNode(clientX, clientY) {
    if (!this.gl || !this.pickables.length) return null;
    this.raycaster.setFromCamera(this.pointerNdc(clientX, clientY), this.camera);
    const hit = this.raycaster.intersectObjects(this.pickables, false)[0];
    return hit ? hit.object.userData.nodeId : null;
  }

  cancelTween() {
    this.cameraTween = null;
  }

  tweenCamera(pose, duration = 950) {
    if (!this.gl) return;
    const from = {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
      offX: this.viewOffset.x,
      offY: this.viewOffset.y,
    };
    if (this.reducedMotion || duration <= 0) {
      this.applyPose(pose);
      return;
    }
    this.cameraTween = { from, to: pose, start: performance.now(), duration };
  }

  applyPose(pose, from = null, t = 1) {
    const camera = this.camera;
    if (from) {
      camera.position.lerpVectors(from.position, pose.position, t);
      this.controls.target.lerpVectors(from.target, pose.target, t);
      this.setViewOffset(
        THREE.MathUtils.lerp(from.offX, pose.offX, t),
        THREE.MathUtils.lerp(from.offY, pose.offY, t),
      );
    } else {
      camera.position.copy(pose.position);
      this.controls.target.copy(pose.target);
      this.setViewOffset(pose.offX, pose.offY);
    }
    this.controls.update();
  }

  stepTween(now) {
    const tween = this.cameraTween;
    if (!tween) return;
    const t = clamp((now - tween.start) / tween.duration, 0, 1);
    this.applyPose(tween.to, tween.from, easeInOut(t));
    if (t >= 1) {
      this.cameraTween = null;
      this.stopControlsMomentum();
    }
  }

  setViewOffset(x, y) {
    this.viewOffset = { x, y };
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      this.camera.clearViewOffset();
    } else {
      this.camera.setViewOffset(this.width, this.height, x, y, this.width, this.height);
    }
    this.camera.updateProjectionMatrix();
  }

  // Fly in on one node, keeping the current viewing direction.
  focusNode(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node || !this.gl) return;
    this.viewUserAdjusted = true;
    const shape = shapeOf(node);
    const target = new THREE.Vector3(node.x, (node.elev || 0) + shape.anchor * 0.6, node.y);
    const direction = new THREE.Vector3()
      .subVectors(this.camera.position, this.controls.target)
      .normalize();
    const distance = node.kind === "engine" ? 24 : 15;
    this.tweenCamera({
      position: target.clone().add(direction.multiplyScalar(distance)),
      target,
      offX: 0,
      offY: 0,
    });
  }

  // Back to the default view, fitted from scratch: current node positions and
  // the trace card's current size, with any selection cleared.
  resetView() {
    this.cancelTween();
    this.selectedNodeId = null;
    this.pointerNodeId = null;
    this.viewUserAdjusted = false;
    this.layoutZones();
    this.needsFit = false;
    const pose = this.computeFitPose();
    if (!pose) {
      this.needsFit = true;
      return;
    }
    this.stopControlsMomentum();
    this.updateZoomLimit(pose);
    this.tweenCamera(pose, this.hasFitted ? 700 : 0);
    this.hasFitted = true;
  }

  // Zoom-out stops at the default fit plus about 10%, recomputed with it.
  updateZoomLimit(pose = this.computeFitPose()) {
    if (!pose) return;
    this.controls.maxDistance = Math.max(MIN_DISTANCE * 2, pose.position.distanceTo(pose.target) * ZOOM_OUT_LIMIT);
  }

  // Requested by topology changes; the next frame refits once layout is known.
  fitContent(force = false) {
    if (!force && this.viewUserAdjusted) return;
    this.needsFit = true;
  }

  fitPadding() {
    // Promo: the page reserves room for its copy column / bottom sheet.
    if (this.promoPadding) return this.promoPadding(this.width, this.height);
    const compact = this.width < 680;
    // Extra room bottom-right keeps the topology clear of the turn-trace card.
    return compact
      ? { top: 70, right: 16, bottom: 140, left: 16 }
      : { top: 84, right: 64, bottom: 120, left: 28 };
  }

  fitPoints() {
    const points = [];
    for (const node of this.nodes.values()) {
      const shape = shapeOf(node);
      const elev = node.elev || 0;
      const r = shape.radius;
      points.push(
        new THREE.Vector3(node.x - r, elev, node.y - r),
        new THREE.Vector3(node.x + r, elev, node.y + r),
        new THREE.Vector3(node.x - r, elev, node.y + r),
        new THREE.Vector3(node.x + r, elev, node.y - r),
        new THREE.Vector3(node.x, elev + shape.label + 0.9, node.y),
      );
    }
    // Zone captions hang off a plate corner; reserve room for their text.
    const reach = {
      top: [-1.5, -1.5, 1.2],
      left: [-3.2, 3.2, 0],
      right: [3.2, -3.2, 0],
      bottom: [1.6, 1.6, -0.6],
    };
    for (const bounds of this.zoneBoundsList()) {
      if (bounds.label) {
        const [dx, dz, dy] = reach[bounds.labelCorner || "top"];
        const cx = dx < 0 ? bounds.x0 : bounds.x1;
        const cz = dz < 0 ? bounds.y0 : bounds.y1;
        points.push(new THREE.Vector3(cx + dx, bounds.elev + dy, cz + dz));
      }
      points.push(
        new THREE.Vector3(bounds.x0, bounds.elev, bounds.y0),
        new THREE.Vector3(bounds.x1, bounds.elev, bounds.y0),
        new THREE.Vector3(bounds.x1, bounds.elev, bounds.y1),
        new THREE.Vector3(bounds.x0, bounds.elev, bounds.y1),
      );
    }
    return points;
  }

  computeFitPose() {
    const points = this.fitPoints();
    if (!points.length || this.width < 40 || this.height < 40) return null;
    const pad = this.fitPadding();
    const availW = this.width - pad.left - pad.right;
    const availH = this.height - pad.top - pad.bottom;
    if (availW < 40 || availH < 40) return null;

    const camera = this.camera;
    const saved = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
      offX: this.viewOffset.x,
      offY: this.viewOffset.y,
    };
    camera.clearViewOffset();
    camera.updateProjectionMatrix();

    const box = new THREE.Box3().setFromPoints(points);
    this.panBounds = box.clone().expandByScalar(PAN_MARGIN);
    // Iteration 24: one fixed pivot, the centre of the nodes' floor bounding
    // box. Labels, zone captions and the trace card only change the distance
    // and screen offset, never the pivot or the ISO_DIRECTION angle.
    const center = this.homePivot();
    const projected = new THREE.Vector3();
    const measure = (distance) => {
      camera.position.copy(center).addScaledVector(ISO_DIRECTION, distance);
      camera.lookAt(center);
      camera.updateMatrixWorld(true);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const screen = [];
      for (const point of points) {
        projected.copy(point).project(camera);
        const px = ((projected.x + 1) / 2) * this.width;
        const py = ((1 - projected.y) / 2) * this.height;
        screen.push(px, py);
        x0 = Math.min(x0, px); x1 = Math.max(x1, px);
        y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      return { x0, y0, x1, y1, screen };
    };

    // Fit into a screen region: the distance at which the content's
    // projected box fits, and the offset that centres it there.
    const fitIn = (region) => {
      let distance = 60;
      for (let i = 0; i < 5; i += 1) {
        const extents = measure(distance);
        const scale = Math.max(
          (extents.x1 - extents.x0) / region.w,
          (extents.y1 - extents.y0) / region.h,
        );
        distance = clamp(distance * scale, MIN_DISTANCE * 2, MAX_DISTANCE);
      }
      const extents = measure(distance);
      return {
        distance,
        extents,
        offX: (extents.x0 + extents.x1) / 2 - (region.x + region.w / 2),
        offY: (extents.y0 + extents.y1) / 2 - (region.y + region.h / 2),
      };
    };
    const overlapsCard = (fit, card) => {
      const screen = fit.extents.screen;
      for (let p = 0; p < screen.length; p += 2) {
        const sx = screen[p] - fit.offX;
        const sy = screen[p + 1] - fit.offY;
        if (sx > card.left - 14 && sx < card.right + 14 && sy > card.top - 14 && sy < card.bottom + 14) {
          return true;
        }
      }
      return false;
    };

    // Use the whole panel when the topology clears the trace card; otherwise
    // the larger of the strips above or beside the card.
    const card = this.cardRect();
    const regions = [{ x: pad.left, y: pad.top, w: availW, h: availH }];
    if (card) {
      const aboveH = card.top - 16 - pad.top;
      const besideW = card.left - 16 - pad.left;
      if (aboveH > 160) regions.push({ x: pad.left, y: pad.top, w: availW, h: aboveH });
      if (besideW > 220) regions.push({ x: pad.left, y: pad.top, w: besideW, h: availH });
    }
    let best = null;
    regions.forEach((region, index) => {
      const fit = fitIn(region);
      if (index === 0 && card && overlapsCard(fit, card)) return;
      if (!best || fit.distance < best.distance) best = fit;
    });
    if (!best) best = fitIn(regions[0]);
    measure(best.distance);
    const offX = best.offX;
    const offY = best.offY;
    const pose = {
      position: camera.position.clone(),
      target: center.clone(),
      offX,
      offY,
    };

    camera.position.copy(saved.position);
    camera.quaternion.copy(saved.quaternion);
    this.setViewOffset(saved.offX, saved.offY);
    return pose;
  }

  homePivot() {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const node of this.nodes.values()) {
      x0 = Math.min(x0, node.x); x1 = Math.max(x1, node.x);
      z0 = Math.min(z0, node.y); z1 = Math.max(z1, node.y);
    }
    return Number.isFinite(x0) ? new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2) : new THREE.Vector3();
  }

  // Drops any orbit / pan / zoom momentum OrbitControls' damping still holds,
  // so nothing keeps turning the camera after a reset lands.
  stopControlsMomentum() {
    const c = this.controls;
    for (const key of ["_sphericalDelta", "sphericalDelta"]) c[key]?.set?.(0, 0, 0);
    for (const key of ["_panOffset", "panOffset"]) c[key]?.set?.(0, 0, 0);
    if ("_scale" in c) c._scale = 1;
  }

  cardRect() {
    const card = this.activityCard;
    if (!card || card.hidden) return null;
    const box = card.getBoundingClientRect();
    if (box.width < 4 || box.height < 4) return null;
    const canvas = this.canvas.getBoundingClientRect();
    return {
      left: box.left - canvas.left,
      top: box.top - canvas.top,
      right: box.right - canvas.left,
      bottom: box.bottom - canvas.top,
    };
  }

  resize() {
    // A recording owns the drawing buffer size until it restores the view.
    if (this.recording) return;
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    if (!this.gl) return;
    const ratio = this.pixelRatio();
    this.gl.setSize(this.width, this.height, false);
    this.finalComposer.setSize(this.width, this.height);
    this.labels.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.setViewOffset(this.viewOffset.x, this.viewOffset.y);
    for (const material of this.lineMaterials) {
      material.resolution.set(this.width * ratio, this.height * ratio);
    }
    if (this.viewUserAdjusted) this.updateZoomLimit();
    this.fitContent();
  }

  // ------------------------------------------------------------ topology

  resetTopology() {
    this.nodes.clear();
    this.edges = FIXED_EDGES.map(([from, to]) => ({ from, to }));
    FIXED_NODES.forEach((node) => this.nodes.set(node.id, { ...node }));
    this.skills = [];
    this.tools = [];
    this.mcpTools = [];
    this.patterns = [];
    this.memories = [];
    this.zoneSlots = new Map();
  }

  setSkills(skills = []) {
    const discovered = [];
    for (const skill of skills) {
      const skillId = String(skill.id || "");
      if (
        !skillId ||
        skill.disabled ||
        skill.is_default ||
        skill.engine_managed ||
        skillId.startsWith("default_")
      ) {
        continue;
      }
      if (!discovered.some((skill) => skill.id === skillId)) {
        discovered.push({
          id: skillId,
          label: this.friendlyName(skill.name || skillId),
          toolNames: Array.isArray(skill.tool_names) ? skill.tool_names : [],
        });
      }
    }

    discovered.forEach((skill) => {
      this.ensureSkill(skill.id, skill.label);
      skill.toolNames.forEach((toolName) =>
        this.ensureTool(toolName, false, skill.id),
      );
    });
    this.setActivity(
      discovered.length
        ? `${discovered.length} skills mapped`
        : "No user skills discovered",
    );
    this.fitContent();
  }

  friendlyName(value) {
    return String(value)
      .replace(/__main$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  placeInZone(zoneId, index) {
    const zone = ZONES[zoneId];
    return {
      x: zone.x + (index % zone.cols) * zone.dx,
      y: zone.y + Math.floor(index / zone.cols) * zone.dy,
    };
  }

  ensureSkill(skillId, label) {
    if (!skillId) return "engine";
    const id = `skill:${skillId}`;
    if (this.nodes.has(id)) return id;

    this.skills.push(skillId);
    this.nodes.set(id, {
      id,
      label: label || this.friendlyName(skillId),
      ...this.placeInZone("skills", this.skills.length - 1),
      kind: "skill",
      zone: "skills",
    });
    this.connect("engine", id);
    return id;
  }

  ensureTool(toolName, external = false, ownerSkillId = null) {
    if (!toolName) return "engine";
    const id = `tool:${toolName}`;
    if (this.nodes.has(id)) {
      if (ownerSkillId) this.connect(`skill:${ownerSkillId}`, id);
      return id;
    }

    this.tools.push(toolName);
    this.nodes.set(id, {
      id,
      label: this.friendlyName(toolName),
      ...this.placeInZone("tools", this.tools.length - 1),
      kind: external ? "external-tool" : "tool",
      zone: "tools",
    });
    // An owned tool is already reachable through its skill; only orphans
    // need their own line back to the engine.
    if (ownerSkillId) this.connect(`skill:${ownerSkillId}`, id);
    else this.connect("engine", id);
    return id;
  }

  ensurePattern(patternId, label) {
    if (!patternId) return "engine";
    const id = `pattern:${patternId}`;
    if (this.nodes.has(id)) return id;

    this.patterns.push(patternId);
    this.nodes.set(id, {
      id,
      label: label || this.patternLabel(patternId),
      ...this.placeInZone("patterns", this.patterns.length - 1),
      kind: "pattern",
      zone: "patterns",
    });
    this.connect("engine", id);
    return id;
  }

  ensureMemory(kind) {
    const spec = MEMORY_CUBES.find((cube) => cube.kind === kind);
    if (!spec) return "engine";
    if (this.nodes.has(spec.id)) return spec.id;

    this.memories.push(spec.id);
    this.nodes.set(spec.id, {
      id: spec.id,
      label: spec.label,
      ...this.placeInZone("memory", this.memories.length - 1),
      kind: "memory",
      zone: "memory",
    });
    this.connect("engine", spec.id);
    return spec.id;
  }

  ensureMcpTool(toolName) {
    if (!toolName) return "engine";
    const id = `mcp:${toolName}`;
    if (this.nodes.has(id)) return id;

    this.mcpTools.push(toolName);
    this.nodes.set(id, {
      id,
      label: this.friendlyName(toolName),
      ...this.placeInZone("mcp", this.mcpTools.length - 1),
      kind: "external-tool",
      zone: "mcp",
    });
    this.connect("engine", id);
    return id;
  }

  patternLabel(patternId) {
    return this.friendlyName(
      String(patternId).replace(/^(default_|pattern_)/, ""),
    );
  }

  connect(from, to) {
    if (!this.edges.some((edge) => edge.from === from && edge.to === to)) {
      this.edges.push({ from, to });
    }
  }

  setActivity(label) {
    if (!this.activityLabel) return;
    this.activityLabel.textContent = label;
    // The status line ellipsizes to keep the header one line tall.
    this.activityLabel.title = label;
  }

  setActiveSkill(skill) {
    this.currentActiveSkill = skill
      ? { skillId: String(skill.skillId), skillName: String(skill.skillName || skill.skillId) }
      : null;
    if (!this.activeSkillLabel) return;
    this.activeSkillLabel.hidden = !this.currentActiveSkill;
    this.activeSkillLabel.textContent = this.currentActiveSkill
      ? `Active skill · ${this.currentActiveSkill.skillName}`
      : "";
  }

  setControlledSequence(sequence) {
    this.currentControlledSequence = sequence
      ? JSON.parse(JSON.stringify(sequence))
      : null;
    const controlled = Boolean(sequence);
    this.activityCard?.classList.toggle("controlled", controlled);
    if (!this.sequenceRail) return;
    this.sequenceRail.hidden = !controlled;
    if (!controlled) {
      this.sequenceRail.removeAttribute("data-status");
      this.sequenceSteps?.replaceChildren();
      return;
    }

    const statusLabels = {
      active: "Active",
      awaiting_confirmation: "Awaiting confirmation",
      paused: "Paused",
      resumed: "Resumed",
      completed: "Completed",
      cancelled: "Cancelled",
    };
    const steps = Array.isArray(sequence.steps) ? sequence.steps : [];
    let currentIndex = steps.findIndex(
      (step) => step.id === sequence.currentStepId,
    );
    if (currentIndex < 0) currentIndex = 0;
    const terminal = ["completed", "cancelled"].includes(sequence.status);

    this.sequenceRail.dataset.status = sequence.status;
    if (this.sequenceName) {
      this.sequenceName.textContent =
        `${sequence.skillName} · ${this.friendlyName(sequence.blockId)}`;
    }
    if (this.sequenceStatus) {
      this.sequenceStatus.textContent =
        statusLabels[sequence.status] || this.friendlyName(sequence.status);
    }
    if (this.sequenceOrigin) {
      const prefix = terminal ? "Started" : "Active since";
      this.sequenceOrigin.textContent =
        `${prefix} T${String(sequence.startedTurn || this.turnIndex).padStart(2, "0")}`;
    }
    // Steps the block passed through; null when the data does not say, then every
    // step before the current one counts as done.
    const ran = Array.isArray(sequence.visitedStepIds) && sequence.visitedStepIds.length
      ? new Set(sequence.visitedStepIds)
      : null;
    if (this.sequenceProgress) {
      this.sequenceProgress.textContent = terminal && sequence.status === "completed"
        ? ran
          ? `${steps.filter((step) => ran.has(step.id)).length} of ${steps.length} steps ran`
          : `${steps.length} of ${steps.length} complete`
        : `Step ${Math.min(currentIndex + 1, steps.length)} of ${steps.length}`;
    }
    if (this.sequenceSteps) {
      this.sequenceSteps.style.setProperty(
        "--sequence-count",
        String(Math.max(steps.length, 1)),
      );
      this.sequenceSteps.replaceChildren(
        ...steps.map((step, index) => {
          const item = document.createElement("li");
          const current = !terminal && index === currentIndex;
          const passed = sequence.status === "completed" || index < currentIndex;
          const skipped = Boolean(ran) && passed && !current && !ran.has(step.id);
          const completed = passed && !skipped;
          item.className =
            `sequence-step${completed ? " completed" : ""}${skipped ? " skipped" : ""}${current ? " current" : ""}`;
          item.dataset.marker = completed ? "✓" : skipped ? "–" : String(index + 1);
          item.textContent = step.label;
          item.title = `${index + 1}. ${step.label} · ${step.kind || "step"}${skipped ? " · skipped" : ""}`;
          item.setAttribute(
            "aria-label",
            `${step.label}: ${completed ? "completed" : skipped ? "skipped" : current ? "current" : "locked"}`,
          );
          return item;
        }),
      );
    }
  }

  bindTurnNavigation() {
    this.previousTurnButton?.addEventListener("click", () =>
      this.selectRelativeTurn(-1),
    );
    this.nextTurnButton?.addEventListener("click", () =>
      this.selectRelativeTurn(1),
    );
    this.updateTurnNavigation();
  }

  updateTurnNavigation() {
    const position = this.selectedTurnPosition;
    const hasSelectedSnapshot =
      position >= 0 && position < this.turnHistory.length;
    if (this.previousTurnButton) {
      this.previousTurnButton.disabled =
        this.isAnimating ||
        !hasSelectedSnapshot ||
        position <= 0 ||
        this.turnHistory.length < 2;
    }
    if (this.nextTurnButton) {
      this.nextTurnButton.disabled =
        this.isAnimating ||
        !hasSelectedSnapshot ||
        position >= this.turnHistory.length - 1;
    }
    // A restored turn reads the same as a live one, so flag the card whenever
    // a newer turn exists than the one on screen.
    this.activityCard?.classList.toggle(
      "historical",
      hasSelectedSnapshot && position < this.turnHistory.length - 1,
    );
  }

  beginTurn(label = "Waiting for a response") {
    this.turnIndex += 1;
    this.traceCounter = 0;
    this.currentTraceSteps = [];
    this.setControlledSequence(null);
    this.persistentRoutes = [];
    this.visitedNodes = new Set();
    this.hoverOrder = null;
    this.route = null;
    this.activeNode = "user";
    this.selectedTurnPosition = this.turnHistory.length;
    if (this.activityIndex) {
      this.activityIndex.textContent = `T${String(this.turnIndex).padStart(2, "0")}`;
    }
    if (this.activitySteps) this.activitySteps.replaceChildren();
    this.setActivity(label);
    this.updateTurnNavigation();
  }

  appendTrace(label, isError = false, isProposal = false) {
    if (!this.activitySteps) return;
    this.activitySteps
      .querySelectorAll(".current")
      .forEach((item) => item.classList.remove("current"));
    const order = this.traceCounter;
    this.currentTraceSteps.push({
      label,
      error: isError,
      order,
      proposal: isProposal,
    });
    const item = this.createTraceItem(label, isError, order, isProposal);
    item.classList.add("current");
    this.activitySteps.append(item);
    this.activitySteps.scrollTop = this.activitySteps.scrollHeight;
  }

  createTraceItem(label, isError, order, isProposal = false) {
    const item = document.createElement("li");
    item.className = `trace-step${isError ? " error" : ""}${isProposal ? " proposal" : ""}`;
    item.dataset.step = String(order).padStart(2, "0");
    item.tabIndex = 0;
    item.textContent = label;
    item.addEventListener("focus", () => this.setHoveredStep(order));
    item.addEventListener("blur", () => this.setHoveredStep(null));
    return item;
  }

  archiveCurrentTurn() {
    const snapshot = Object.freeze({
      index: this.turnIndex,
      activityLabel: `Turn complete · ${this.traceCounter} observed steps`,
      traceSteps: Object.freeze(
        this.currentTraceSteps.map((step) => Object.freeze({ ...step })),
      ),
      visitedNodeIds: Object.freeze([...this.visitedNodes]),
      routes: Object.freeze(
        this.persistentRoutes.map((route) =>
          Object.freeze({
            fromId: route.from.id,
            toId: route.to.id,
            error: Boolean(route.error),
            order: route.order,
            self: Boolean(route.self),
            proposal: Boolean(route.proposal),
          }),
        ),
      ),
      controlledSequence: this.currentControlledSequence
        ? Object.freeze(JSON.parse(JSON.stringify(this.currentControlledSequence)))
        : null,
      activeSkill: this.currentActiveSkill ? { ...this.currentActiveSkill } : null,
      lanes: this.lanes,
      edgeKey: this.edgeKey,
    });
    this.turnHistory.push(snapshot);
    this.selectedTurnPosition = this.turnHistory.length - 1;
    this.updateTurnNavigation();
  }

  selectRelativeTurn(offset) {
    if (this.isAnimating) return;
    const next = this.selectedTurnPosition + offset;
    if (next < 0 || next >= this.turnHistory.length) return;
    this.restoreTurn(next);
  }

  restoreTurn(position) {
    const snapshot = this.turnHistory[position];
    if (!snapshot || !this.activitySteps) return;

    this.selectedTurnPosition = position;
    this.traceCounter = snapshot.traceSteps.length;
    this.currentTraceSteps = snapshot.traceSteps.map((step) => ({ ...step }));
    this.route = null;
    this.activeNode = "engine";
    this.hoverOrder = null;
    this.visitedNodes = new Set(snapshot.visitedNodeIds);
    this.persistentRoutes = snapshot.routes
      .map((route) => ({
        from: this.nodes.get(route.fromId),
        to: this.nodes.get(route.toId),
        error: route.error,
        order: route.order,
        self: route.self,
        proposal: Boolean(route.proposal),
      }))
      .filter((route) => route.from && route.to);
    this.setControlledSequence(snapshot.controlledSequence);
    this.setActiveSkill(snapshot.activeSkill || null);
    // Replay on the turn's own frozen layout; it is only recomputed if the
    // nodes have moved since (syncEdges compares the keys).
    if (snapshot.lanes && snapshot.lanes !== this.lanes) {
      this.lanes = snapshot.lanes;
      this.edgeKey = snapshot.edgeKey;
      this.lanesVersion = (this.lanesVersion || 0) + 1;
      this.syncEdges(true);
    }

    this.activitySteps.replaceChildren(
      ...snapshot.traceSteps.map((step) =>
        this.createTraceItem(step.label, step.error, step.order, step.proposal),
      ),
    );
    if (this.activityIndex) {
      this.activityIndex.textContent = `T${String(snapshot.index).padStart(2, "0")}`;
    }
    this.setActivity(snapshot.activityLabel);
    this.updateTurnNavigation();
  }

  bindTraceHover() {
    const list = this.activitySteps;
    if (!list) return;
    // Track the nearest row rather than per-row enter/leave, so the pointer
    // never falls into the gutter between rows and drop the highlight.
    list.addEventListener("pointermove", (event) => {
      let nearest = null;
      let nearestDistance = Infinity;
      for (const item of list.children) {
        const rect = item.getBoundingClientRect();
        const distance =
          event.clientY < rect.top
            ? rect.top - event.clientY
            : Math.max(0, event.clientY - rect.bottom);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = item;
        }
      }
      if (nearest) this.setHoveredStep(Number(nearest.dataset.step));
    });
    list.addEventListener("pointerleave", () => this.setHoveredStep(null));
  }

  setHoveredStep(order) {
    this.hoverOrder = order;
    if (!this.activitySteps) return;
    for (const item of this.activitySteps.children) {
      item.classList.toggle(
        "hovered",
        order !== null && item.dataset.step === String(order).padStart(2, "0"),
      );
    }
  }

  setState(label) {
    if (this.mapState) this.mapState.textContent = label.toUpperCase();
  }

  async play(steps, options = {}) {
    if (!options.prepared) {
      this.beginTurn(options.session ? "Initializing session" : "Tracing turn");
    }
    this.setControlledSequence(options.controlledSequence || null);
    this.setActiveSkill(options.activeSkill || null);
    const meaningful = Array.isArray(steps) ? steps.filter(Boolean) : [];
    const sequence = options.session
      ? [{ node: "user", label: "Session start" }, ...meaningful]
      : [
          { node: "user", label: "User transmission received" },
          { node: "engine", label: "Internal orchestrator received the turn" },
          ...meaningful,
        ];

    const replyStep = [...meaningful].reverse().find((step) => step.replyOrigin);
    if (!replyStep && sequence.at(-1)?.node !== "engine") {
      sequence.push({ node: "engine", label: "Response returned to Rasa" });
    }

    // Resolve every hop first so the whole turn is routed at once.
    const steps12 = sequence.slice(0, 12);
    const hops = [];
    let cursor = this.activeNode || "engine";
    for (const step of steps12) {
      const to = this.resolveNode(step);
      hops.push([step.from || cursor, to]);
      cursor = to;
    }
    if (replyStep) hops.push([this.resolveNode(replyStep), "user"]);
    this.freezeTurnLayout(hops);

    this.isAnimating = true;
    this.updateTurnNavigation();
    this.setState("Tracing execution");
    let from = this.activeNode || "engine";

    for (const step of steps12) {
      const to = this.resolveNode(step);
      const label = step.label || "Processing event";
      this.traceCounter += 1;
      this.setActivity(label);
      this.appendTrace(label, Boolean(step.error), Boolean(step.proposal));
      // A step may name its origin (an activation by the model or by the engine);
      // otherwise the line runs on from the previous step's node.
      const start = step.from || from;
      this.visitedNodes.add(start);
      this.visitedNodes.add(to);
      await this.animateRoute(
        start,
        to,
        Boolean(step.error),
        Boolean(step.proposal),
      );
      this.activeNode = to;
      from = to;
    }

    if (replyStep) {
      const origin = this.resolveNode(replyStep);
      this.traceCounter += 1;
      this.setActivity("Reply delivered to user");
      this.appendTrace("Reply delivered to user", false);
      this.visitedNodes.add(origin);
      this.visitedNodes.add("user");
      await this.animateRoute(origin, "user", false);
      this.activeNode = "user";
    }

    this.route = null;
    this.activeNode = "engine";
    this.isAnimating = false;
    // Between turns the layout may follow topology changes again; it already
    // matches this turn's routes, so nothing re-lays out here.
    this.layoutFrozen = false;
    this.setState("Awaiting input");
    this.activitySteps
      ?.querySelectorAll(".current")
      .forEach((item) => item.classList.remove("current"));
    this.setActivity(`Turn complete · ${this.traceCounter} observed steps`);
    this.archiveCurrentTurn();
  }

  // Places nodes in their zones whenever the set of nodes changes.
  updateNodeLayout() {
    const key = [...this.nodes.values()].map((node) => `${node.id}@${node.zone || ""}`).join("|");
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    this.layoutZones();
    if (!this.viewUserAdjusted) this.needsFit = true;
  }

  // Lays out every line the turn will draw before its first hop and keeps
  // that layout until the turn ends, so nothing already drawn ever moves.
  freezeTurnLayout(hops) {
    this.updateNodeLayout();
    const routes = this.persistentRoutes;
    const live = this.route;
    this.persistentRoutes = hops
      .map(([fromId, toId]) => ({
        from: this.nodes.get(fromId) || this.nodes.get("engine"),
        to: this.nodes.get(toId) || this.nodes.get("engine"),
      }))
      .filter((hop) => hop.from.id !== hop.to.id);
    this.frozenHops = this.persistentRoutes; // Promo: the fixed routing input
    this.route = null;
    this.layoutFrozen = false;
    this.syncEdges(false);
    this.layoutFrozen = true;
    this.persistentRoutes = routes;
    this.route = live;
  }

  resolveNode(step) {
    if (step.node === "skill") {
      return this.ensureSkill(step.skillId, step.skillLabel);
    }
    if (step.node === "tool") {
      return this.ensureTool(step.toolName, step.external);
    }
    if (step.node === "pattern") {
      return this.ensurePattern(step.patternId, step.patternLabel);
    }
    if (step.node === "memory") {
      return this.ensureMemory(step.memoryKind);
    }
    if (step.node === "mcp") {
      return this.ensureMcpTool(step.toolName);
    }
    return this.nodes.has(step.node) ? step.node : "engine";
  }

  animateRoute(fromId, toId, isError, isProposal = false) {
    const from = this.nodes.get(fromId) || this.nodes.get("engine");
    const to = this.nodes.get(toId) || this.nodes.get("engine");
    // Iteration 24: drawing at 0.8x speed (700ms x 1.25).
    const duration = this.reducedMotion ? 45 : 875;

    if (from.id === to.id) {
      this.route = { from, to, progress: 1, error: isError, proposal: isProposal };
      this.persistentRoutes.push({
        from,
        to,
        error: isError,
        order: this.traceCounter,
        self: true,
        proposal: isProposal,
      });
      return new Promise((resolve) =>
        setTimeout(resolve, this.reducedMotion ? 20 : 180),
      );
    }

    return new Promise((resolve) => {
      const started = performance.now();
      const frame = (now) => {
        const linear = Math.min(1, (now - started) / duration);
        const progress = 1 - Math.pow(1 - linear, 3);
        this.route = { from, to, progress, error: isError, proposal: isProposal };
        if (linear < 1) {
          requestAnimationFrame(frame);
        } else {
          this.persistentRoutes.push({
            from,
            to,
            error: isError,
            order: this.traceCounter,
            proposal: isProposal,
          });
          resolve();
        }
      };
      requestAnimationFrame(frame);
    });
  }

  hoveredRoute() {
    if (this.hoverOrder === null) return null;
    return (
      this.persistentRoutes.find(
        (route) => route.order === this.hoverOrder,
      ) || null
    );
  }

  nodeEmphasis(node) {
    if (this.traceHidden) return "idle";
    const hovered = this.hoveredRoute();
    if (hovered && (node.id === hovered.from.id || node.id === hovered.to.id)) {
      return "focus";
    }
    // Promo: while scrubbing, a node lights only once its line reaches it.
    if (this.scrubbing) return this.visitedNodes.has(node.id) ? "active" : "idle";
    const lit =
      node.id === this.activeNode ||
      node.id === this.route?.to.id ||
      this.visitedNodes.has(node.id);
    return lit ? "active" : "idle";
  }

  hasActiveControl() {
    return (
      this.currentControlledSequence &&
      !["completed", "cancelled"].includes(
        this.currentControlledSequence.status,
      )
    );
  }

  isDimmedByControl(node) {
    if (this.traceHidden || !this.hasActiveControl()) return false;
    const controlledSkillId =
      `skill:${this.currentControlledSequence.skillId}`;
    if (["user", "engine", "llm", controlledSkillId].includes(node.id)) {
      return false;
    }
    if (this.visitedNodes.has(node.id)) return false;
    const hovered = this.hoveredRoute();
    return !hovered || (node.id !== hovered.from.id && node.id !== hovered.to.id);
  }


  setLinePositions(line, positions, dashed = false, colors = null) {
    line.geometry.dispose();
    line.geometry = new LineGeometry();
    line.geometry.setPositions(positions);
    if (colors) line.geometry.setColors(colors);
    if (dashed) line.computeLineDistances();
  }

  floorPoint(node) {
    const view = this.nodeViews.get(node.id);
    return view
      ? { x: view.group.position.x, z: view.group.position.z }
      : { x: node.x, z: node.y };
  }

  // Where routing sees a node: its settled floor spot, so lines are planned
  // once for the final layout and never chase a node that is still moving.
  routePoint(node) {
    return { x: node.x, z: node.y };
  }

  // Every node as the router sees it: settled floor spot and footprint box.
  routeNodes() {
    return [...this.nodes.values()].map((node) => {
      const p = this.routePoint(node);
      const hull = this.footprintHull(node.kind);
      return {
        id: node.id,
        x: p.x,
        z: p.z,
        hx: Math.max(...hull.map(([x]) => Math.abs(x))),
        hz: Math.max(...hull.map(([, z]) => Math.abs(z))),
      };
    });
  }

  // Every directed hop drawn: idle connectors plus this session's hops.
  directedKeys() {
    const directed = new Set(this.edges.map((edge) => `${edge.from}→${edge.to}`));
    for (const route of [...this.persistentRoutes, this.route]) {
      if (route && !route.self && route.from && route.to) directed.add(`${route.from.id}→${route.to.id}`);
    }
    return directed;
  }

  // Every pair of nodes a line runs between: idle connectors plus this
  // session's hops, one entry per unordered pair.
  routePairs() {
    const pairs = new Map();
    const add = (from, to) => {
      if (!from || !to || from.id === to.id) return;
      const key = `${from.id}→${to.id}`;
      if (!pairs.has(key) && !pairs.has(`${to.id}→${from.id}`)) pairs.set(key, { key, from, to });
    };
    for (const edge of this.edges) add(this.nodes.get(edge.from), this.nodes.get(edge.to));
    for (const route of this.persistentRoutes) if (!route.self) add(route.from, route.to);
    if (this.route) add(this.route.from, this.route.to);
    return [...pairs.values()];
  }

  // Routes every line in view together (Iteration 25): this turn's hops and
  // the idle connectors, one entry per unordered pair, most constrained
  // first (active, touching the User, orchestrator or LLM, longest). The
  // layout is cached by topology, so replays draw identically. A pair used in
  // both directions is routed once as a two-lane corridor PAIR_GAP wide and
  // each lane keeps right of its own direction of travel (Iteration 22).
  computeLanes() {
    const directed = this.directedKeys();
    const pairs = this.routePairs();
    this.laneCache ||= new Map();
    let layout = this.laneCache.get(this.edgeKey);
    if (!layout) {
      const active = new Set();
      // Promo (Iteration 15): the layout must not depend on which hops happen
      // to be lit when it is first computed (the chapter the page opens on),
      // so the promo routes from fixed inputs: every hop of the scripted turn
      // counts as active.
      for (const route of this.promoMode && this.frozenHops ? this.frozenHops : [...this.persistentRoutes, this.route]) {
        if (!route || route.self || !route.from || !route.to) continue;
        active.add(`${route.from.id}→${route.to.id}`).add(`${route.to.id}→${route.from.id}`);
      }
      const span = ({ from, to }) => Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
      // Shortest first: on the demo turns this leaves far fewer crossings
      // than longest first or this turn's lines first.
      const routes = [...pairs]
        .sort((p, q) => span(p) - span(q) || (p.key < q.key ? -1 : 1))
        .map((pair) => ({
          key: pair.key,
          from: pair.from.id,
          to: pair.to.id,
          wide: directed.has(pair.key) && directed.has(`${pair.to.id}→${pair.from.id}`),
          active: active.has(pair.key),
        }));
      layout = routeOnGrid(this.routeNodes(), this.zoneBoundsList(), routes);
      layout.wide = new Set(routes.filter((route) => route.wide).map((route) => route.key));
      this.laneCache.set(this.edgeKey, layout);
      if (this.laneCache.size > 40) this.laneCache.delete(this.laneCache.keys().next().value);
    }
    this.lanes = new Map();
    // Which way is "right" of a leg along the axis its shift moves it.
    const rightOf = (a, b) => (Math.abs(b[1] - a[1]) < 0.05 ? Math.sign(b[0] - a[0]) : -Math.sign(b[1] - a[1]));
    const half = PAIR_GAP / 2;
    const lane = (points, keep) => ({
      points,
      shifts: points.slice(1).map((_, i) => keep * rightOf(points[i], points[i + 1])),
      keep,
    });
    for (const { key, from, to } of pairs) {
      const points = layout.paths.get(key) || [[from.x, from.y], [to.x, from.y], [to.x, to.y]];
      const wide = layout.wide.has(key);
      this.lanes.set(key, lane(points, wide ? half : 0));
      if (wide) this.lanes.set(`${to.id}→${from.id}`, lane([...points].reverse(), half));
    }
    this.lanesVersion = (this.lanesVersion || 0) + 1;
    this.logRoutes(layout.stats);
  }

  // One line per new layout; ?recdebug adds the drawn crossings and the
  // smallest gap between unrelated lines (Iteration 25, check 8).
  logRoutes(stats) {
    this.routeStats = stats;
    const line = `[grid] ${stats.routes} routes: ${stats.crossings} crossing(s), ${stats.violations} spacing violation(s), ${stats.rounds} round(s), ${stats.ms}ms`;
    if (line === this.lastCrossingLog) return;
    this.lastCrossingLog = line;
    console.info(line);
    if (new URLSearchParams(location.search).has("recdebug")) this.listCrossings();
  }

  // ?recdebug (Iteration 24): every crossing between the drawn lanes, both
  // directions of two-way pairs included, as they are finally drawn (shifted,
  // curved). Iteration 25 adds the smallest gap between two unrelated lines
  // (not the two lanes of one pair, and not inside a node both lines end at)
  // and warns when it is under the spacing. Kept on `routeCrossingList` and
  // `routeMinGap`, logged on change.
  listCrossings() {
    const lanes = [];
    for (const key of this.lanes.keys()) {
      const [a, b] = key.split("→");
      const from = this.nodes.get(a);
      const to = this.nodes.get(b);
      if (!from || !to) continue;
      lanes.push({ key, ends: [a, b], pts: this.routePath(from, to).points.map((p) => [p.x, p.z]) });
    }
    const hit = (p, q, r, s) => {
      const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
      if (Math.abs(d) < 1e-9) return null;
      const u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
      const v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
      return u > 0 && u < 1 && v > 0 && v < 1 ? [p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])] : null;
    };
    const list = [];
    for (let i = 0; i < lanes.length; i += 1) {
      for (let j = i + 1; j < lanes.length; j += 1) {
        const A = lanes[i];
        const B = lanes[j];
        for (let m = 1; m < A.pts.length; m += 1) {
          for (let n = 1; n < B.pts.length; n += 1) {
            const at = hit(A.pts[m - 1], A.pts[m], B.pts[n - 1], B.pts[n]);
            if (!at) continue;
            // Lines that share a node meet on its footprint; not a crossing.
            const shared = A.ends.filter((id) => B.ends.includes(id)).map((id) => this.nodes.get(id));
            if (shared.some((node) => Math.hypot(at[0] - node.x, at[1] - node.y) < shapeOf(node).radius * 1.2)) continue;
            list.push({ routes: `${A.key} × ${B.key}`, x: +at[0].toFixed(2), z: +at[1].toFixed(2) });
          }
        }
      }
    }
    this.routeCrossingList = list;
    // Smallest gap: every drawn point (long legs sampled every 0.1) of one
    // lane against every segment of the other.
    const sample = (pts) => {
      const out = [pts[0]];
      for (let k = 1; k < pts.length; k += 1) {
        const steps = Math.max(1, Math.ceil(Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) / 0.1));
        for (let t = 1; t <= steps; t += 1) {
          out.push([pts[k - 1][0] + ((pts[k][0] - pts[k - 1][0]) * t) / steps, pts[k - 1][1] + ((pts[k][1] - pts[k - 1][1]) * t) / steps]);
        }
      }
      return out;
    };
    let gap = { d: Infinity };
    for (let i = 0; i < lanes.length; i += 1) {
      for (let j = i + 1; j < lanes.length; j += 1) {
        const A = lanes[i];
        const B = lanes[j];
        if (A.ends[0] === B.ends[1] && A.ends[1] === B.ends[0]) continue;
        const shared = A.ends.filter((id) => B.ends.includes(id)).map((id) => this.nodes.get(id));
        // Where the two lines cross, the crossing is what gets reported.
        const at = list.filter((c) => c.routes === `${A.key} × ${B.key}`);
        const inside = (p) => shared.some((node) => Math.hypot(p[0] - node.x, p[1] - node.y) < shapeOf(node).radius + 0.2)
          || at.some((c) => Math.hypot(p[0] - c.x, p[1] - c.z) < LINE_SPACING + 0.1);
        A.samples ||= sample(A.pts);
        for (const p of A.samples) {
          if (inside(p)) continue;
          for (let n = 1; n < B.pts.length; n += 1) {
            const d = segmentDistance(p[0], p[1], B.pts[n - 1], B.pts[n]);
            if (d < gap.d) gap = { d, routes: `${A.key} ~ ${B.key}`, x: +p[0].toFixed(2), z: +p[1].toFixed(2) };
          }
        }
      }
    }
    gap.d = +gap.d.toFixed(3);
    this.routeMinGap = gap;
    const spacing = LINE_SPACING - 0.01;
    const line = `[grid] recdebug: ${list.length} crossing(s) across ${lanes.length} lanes, smallest gap ${gap.d} (${gap.routes || "none"})`;
    if (line + JSON.stringify(list) !== this.lastCrossingList) {
      this.lastCrossingList = line + JSON.stringify(list);
      if (list.length || gap.d < spacing) console.warn(`${line} — check failed (spacing ${LINE_SPACING})`, list, gap);
      else console.info(line);
    }
  }

  // The floor route a hop between two nodes takes: on the ground, along the
  // grid axes, from the edge of one footprint to the edge of the other.
  routePath(from, to, y = FLOOR.route) {
    let lane = this.lanes?.get(`${from.id}→${to.id}`);
    let points;
    let keep = 0;
    if (lane) {
      points = shiftLanes(lane.points, lane.shifts);
      keep = lane.keep || 0;
    } else if ((lane = this.lanes?.get(`${to.id}→${from.id}`))) {
      points = shiftLanes(lane.points, lane.shifts).reverse();
      keep = -(lane.keep || 0);
    } else {
      const a = this.routePoint(from);
      const b = this.routePoint(to);
      points = [[a.x, a.z], [b.x, a.z], [b.x, b.z]];
    }
    // Iteration 25: every lane starts and ends inside its footprint, straight
    // through the side the router chose, so the end pads follow the paths.
    const ends = [
      this.footprintEnd(from, points[0], points[1]),
      ...points.slice(1, -1),
      this.footprintEnd(to, points.at(-1), points.at(-2)),
    ];
    this.checkReversal(ends, `${from.id}→${to.id}`);
    return floorPath(ends, y, keep);
  }

  // Rejects (logs under ?recdebug) any route whose direction turns more than
  // 90 degrees in total within the last stretch before either end.
  checkReversal(points, key) {
    const turnsNear = (pts) => {
      let total = 0;
      let run = 0;
      // Corners closer than 1.6 floor units (along the line) to the end.
      for (let i = pts.length - 2; i >= 1; i -= 1) {
        const [ax, az] = pts[i - 1];
        const [bx, bz] = pts[i];
        const [cx, cz] = pts[i + 1];
        run += Math.hypot(cx - bx, cz - bz);
        if (run > 1.6) break;
        const t = Math.atan2((bx - ax) * (cz - bz) - (bz - az) * (cx - bx), (bx - ax) * (cx - bx) + (bz - az) * (cz - bz));
        total += t;
      }
      return Math.abs(total);
    };
    const worst = Math.max(turnsNear(points), turnsNear([...points].reverse()));
    const bad = worst > Math.PI / 2 + 0.05;
    this.reversalLogged ||= new Set();
    if (bad && !this.reversalLogged.has(key) && new URLSearchParams(location.search).has("recdebug")) {
      this.reversalLogged.add(key);
      console.warn(`[grid] route ${key} reverses near an end (${Math.round(THREE.MathUtils.radToDeg(worst))}°)`, points);
    }
    return !bad;
  }

  // Footprint outline of a node kind as [x, z] points around its centre.
  footprintHull(kind) {
    this.hullCache ||= new Map();
    if (!this.hullCache.has(kind)) {
      const outline = this.footprint(kind, 0);
      const hull = [];
      for (let i = 0; i < outline.length; i += 3) hull.push([outline[i], outline[i + 2]]);
      this.hullCache.set(kind, hull);
    }
    return this.hullCache.get(kind);
  }

  // Where a route's lane meets `node`'s footprint (Iteration 18): the lane's
  // first leg runs straight back to the outline, so every route keeps its own
  // lane offset as a separate endpoint on the facing side and never bends to
  // reach it. `end` and `next` are the first two points of the plan.
  footprintEnd(node, end, next) {
    const c = this.routePoint(node);
    let dx = next[0] - end[0];
    let dz = next[1] - end[1];
    const leg = Math.hypot(dx, dz) || 1;
    dx /= leg;
    dz /= leg;
    const ox = end[0] - c.x;
    const oz = end[1] - c.z;
    // Furthest exit of the ray from the lane start along the leg.
    const hull = this.footprintHull(node.kind);
    let best = 0;
    for (let i = 0; i < hull.length; i += 1) {
      const [ax, az] = hull[i];
      const [bx, bz] = hull[(i + 1) % hull.length];
      const ex = bx - ax;
      const ez = bz - az;
      const det = dx * -ez + dz * ex;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((ax - ox) * -ez + (az - oz) * ex) / det;
      const u = (dx * (az - oz) - dz * (ax - ox)) / det;
      if (u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
    }
    best = Math.min(best, leg * 0.5);
    return [end[0] + dx * best, end[1] + dz * best];
  }

  // ------------------------------------------------------------- layout

  // Lays out every zone's grid around its anchor. Skills, patterns and tools
  // pick their own cells (Iteration 13): each new node takes the free cell
  // closest to what it connects to (skills and patterns: the orchestrator;
  // tools: the skills that call them), filling the zone ring by ring from its
  // anchor, and keeps that cell. Later arrivals never reshuffle earlier ones.
  // Memory and MCP keep their fixed rows.
  layoutZones() {
    const members = {};
    for (const node of this.nodes.values()) {
      if (node.zone && ZONES[node.zone]) (members[node.zone] ||= []).push(node);
    }
    this.zoneSlots ||= new Map();
    for (const zoneId of new Set([...SLOTTED_ZONES, ...Object.keys(members)])) {
      const nodes = members[zoneId];
      if (!nodes) continue;
      const zone = ZONES[zoneId];
      if (SLOTTED_ZONES.includes(zoneId)) {
        this.placeInSlots(zoneId, zone, nodes);
        continue;
      }
      const count = nodes.length;
      const cols = zone.fixedCols
        ? zone.cols
        : Math.max(zone.cols, Math.ceil(Math.sqrt(count)));
      const rows = Math.ceil(count / cols);
      nodes.forEach((node, index) => {
        const row = Math.floor(index / cols);
        const col = index % cols;
        const inRow = row === rows - 1 ? count - row * cols : cols;
        node.x = zone.x + (col - (inRow - 1) / 2) * zone.dx;
        node.y = zone.y + (row - (rows - 1) / 2) * zone.dy;
        node.elev = zone.elev;
      });
    }
    for (const node of this.nodes.values()) {
      if (node.elev === undefined) node.elev = 0;
    }
  }

  // Cells sit on a fixed lattice around the zone anchor, half a cell off
  // centre on each axis with an even count, so a cell never moves once taken.
  placeInSlots(zoneId, zone, nodes) {
    if (!this.zoneSlots.has(zoneId)) this.zoneSlots.set(zoneId, new Map());
    const slots = this.zoneSlots.get(zoneId);
    for (const id of [...slots.keys()]) if (!nodes.some((node) => node.id === id)) slots.delete(id);
    const colBase = (zone.cols - 1) / 2;
    const cellAt = ({ c, r }) => ({ x: zone.x + c * zone.dx, y: zone.y + r * zone.dy });
    const taken = new Set([...slots.values()].map(({ c, r }) => `${c},${r}`));
    for (const node of nodes) {
      if (!slots.has(node.id)) {
        // Wider by a column each side once the zone outgrows a square.
        const extra = Math.max(0, Math.ceil((Math.ceil(Math.sqrt(nodes.length)) - zone.cols) / 2));
        const colReach = colBase + extra;
        const rowReach = Math.ceil(nodes.length / zone.cols) + 1;
        const target = this.slotTarget(node);
        let best = null;
        for (let c = -colReach; c <= colReach + 1e-6; c += 1) {
          for (let r = -rowReach + 0.5; r <= rowReach - 0.5 + 1e-6; r += 1) {
            if (taken.has(`${c},${r}`)) continue;
            // Ring from the anchor first (rows before extra columns), then
            // nearest to what the node connects to.
            const ring = Math.abs(r) + Math.max(0, Math.abs(c) - colBase) * 2;
            const p = cellAt({ c, r });
            const reach = Math.hypot(p.x - target.x, p.y - target.y);
            if (!best || ring < best.ring - 1e-6 || (Math.abs(ring - best.ring) < 1e-6 && reach < best.reach - 1e-6)) {
              best = { c, r, ring, reach };
            }
          }
        }
        slots.set(node.id, { c: best.c, r: best.r });
        taken.add(`${best.c},${best.r}`);
      }
      const p = cellAt(slots.get(node.id));
      node.x = p.x;
      node.y = p.y;
      node.elev = zone.elev;
    }
  }

  // The floor point a new zone member wants to sit near.
  slotTarget(node) {
    const engine = this.nodes.get("engine");
    if (node.zone === "tools") {
      const callers = this.edges
        .filter((edge) => edge.to === node.id && edge.from.startsWith("skill:"))
        .map((edge) => this.nodes.get(edge.from))
        .filter((skill) => skill && this.zoneSlots.get("skills")?.has(skill.id));
      if (callers.length) {
        return {
          x: callers.reduce((sum, skill) => sum + skill.x, 0) / callers.length,
          y: callers.reduce((sum, skill) => sum + skill.y, 0) / callers.length,
        };
      }
    }
    return { x: engine.x, y: engine.y };
  }

  zoneBoundsList() {
    const list = [];
    const byZone = {};
    for (const node of this.nodes.values()) {
      if (node.zone && ZONES[node.zone]) (byZone[node.zone] ||= []).push(node);
    }
    for (const [zoneId, nodes] of Object.entries(byZone)) {
      const zone = ZONES[zoneId];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const node of nodes) {
        x0 = Math.min(x0, node.x); x1 = Math.max(x1, node.x);
        y0 = Math.min(y0, node.y); y1 = Math.max(y1, node.y);
      }
      list.push({
        id: zoneId,
        label: zone.label,
        labelCorner: zone.labelCorner,
        tint: Boolean(zone.tint),
        elev: zone.elev,
        x0: x0 - ZONE_PADDING,
        y0: y0 - ZONE_PADDING,
        x1: x1 + ZONE_PADDING,
        y1: y1 + ZONE_PADDING,
      });
    }
    for (const [nodeId, district] of Object.entries(DISTRICTS)) {
      const node = this.nodes.get(nodeId);
      if (!node) continue;
      list.push({
        id: `district:${nodeId}`,
        label: district.label,
        labelCorner: district.labelCorner,
        tint: false,
        accent: nodeId === "external" ? ACCENT.gold : null, // Promo (Iteration 19): gold caption
        elev: node.elev || 0,
        x0: node.x - district.pad,
        y0: node.y - district.pad,
        x1: node.x + district.pad,
        y1: node.y + district.pad,
      });
    }
    return list;
  }

  anchorOf(node, out = new THREE.Vector3()) {
    const view = this.nodeViews.get(node.id);
    const shape = shapeOf(node);
    if (view) {
      out.copy(view.group.position);
      out.y += shape.anchor;
    } else {
      out.set(node.x, (node.elev || 0) + shape.anchor, node.y);
    }
    return out;
  }

  // ---------------------------------------------------------- node views

  geometry(kind) {
    this.geometryCache ||= new Map();
    if (this.geometryCache.has(kind)) return this.geometryCache.get(kind);
    // Each part pairs a rounded body with its outline, as flat line-segment
    // positions traced on the rounded surface itself. Corner radius is about
    // 8 to 10% of each shape's size.
    //
    // Box and faceted bodies are a sharp core grown by `radius` in every
    // direction. Each main edge of the core becomes one line along the middle
    // of its fillet, and at each corner those lines bend over the corner's
    // sphere to meet at its tip, so outlines follow the rounding exactly.
    const filletLines = (core, radius) => {
      const position = (core.index ? core.toNonIndexed() : core).attributes.position;
      const key = (v) => v.toArray().map((x) => x.toFixed(4)).join();
      const corners = new Map();
      const creases = new Map();
      const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < position.count; i += 3) {
        tri.forEach((v, k) => v.fromBufferAttribute(position, i + k));
        const n = new THREE.Vector3().subVectors(tri[2], tri[1]).cross(new THREE.Vector3().subVectors(tri[0], tri[1]));
        if (n.lengthSq() < 1e-12) continue;
        n.normalize();
        tri.forEach((v) => {
          const k = key(v);
          if (!corners.has(k)) corners.set(k, { normals: [] });
          const entry = corners.get(k);
          if (!entry.normals.some((m) => m.dot(n) > 0.999)) entry.normals.push(n);
        });
        for (let k = 0; k < 3; k += 1) {
          const a = tri[k];
          const b = tri[(k + 1) % 3];
          const id = [key(a), key(b)].sort().join("|");
          if (!creases.has(id)) creases.set(id, { a: a.clone(), b: b.clone(), normals: [] });
          creases.get(id).normals.push(n);
        }
      }
      const out = [];
      const tip = (v) => corners.get(key(v)).normals
        .reduce((sum, n) => sum.add(n), new THREE.Vector3()).normalize();
      const at = (v, dir) => dir.clone().multiplyScalar(radius).add(v);
      const arc = (v, from, to) => {
        for (let i = 0; i < 6; i += 1) {
          const p = from.clone().lerp(to, i / 6).normalize();
          const q = from.clone().lerp(to, (i + 1) / 6).normalize();
          out.push(...at(v, p).toArray(), ...at(v, q).toArray());
        }
      };
      const crisp = Math.cos(THREE.MathUtils.degToRad(20));
      for (const { a, b, normals } of creases.values()) {
        if (normals.length < 2 || normals[0].dot(normals[1]) > crisp) continue;
        const mid = normals[0].clone().add(normals[1]).normalize();
        out.push(...at(a, mid).toArray(), ...at(b, mid).toArray());
        arc(a, mid, tip(a));
        arc(b, mid, tip(b));
      }
      return out;
    };
    const box = (w, h, d, y, radius) => {
      const body = new RoundedBoxGeometry(w, h, d, 4, radius);
      body.translate(0, y, 0);
      const core = new THREE.BoxGeometry(w - radius * 2, h - radius * 2, d - radius * 2);
      core.translate(0, y, 0);
      return [body, filletLines(core, radius)];
    };
    // A faceted solid with softened corners: the convex hull of small spheres
    // at each vertex, set back on the floor where the sharp shape sat.
    const soften = (sharp, radius) => {
      sharp.computeBoundingBox();
      const centre = sharp.boundingBox.getCenter(new THREE.Vector3());
      const floor = sharp.boundingBox.min.y;
      const ball = new THREE.IcosahedronGeometry(radius, 2).attributes.position;
      const points = [];
      const seen = new Set();
      const position = sharp.attributes.position;
      for (let i = 0; i < position.count; i += 1) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        const key = v.toArray().map((x) => x.toFixed(4)).join();
        if (seen.has(key)) continue;
        seen.add(key);
        const core = v.clone().sub(centre).multiplyScalar(1 - radius / Math.max(v.distanceTo(centre), 1e-3)).add(centre);
        for (let j = 0; j < ball.count; j += 1) {
          points.push(new THREE.Vector3().fromBufferAttribute(ball, j).add(core));
        }
      }
      const body = new ConvexGeometry(points);
      body.computeBoundingBox();
      const lift = floor - body.boundingBox.min.y;
      body.translate(0, lift, 0);
      const core = sharp.clone();
      const corePosition = core.attributes.position;
      for (let i = 0; i < corePosition.count; i += 1) {
        const v = new THREE.Vector3().fromBufferAttribute(corePosition, i);
        v.sub(centre).multiplyScalar(1 - radius / Math.max(v.length(), 1e-3)).add(centre);
        corePosition.setXYZ(i, v.x, v.y + lift, v.z);
      }
      return [body, filletLines(core, radius)];
    };
    let parts;
    if (kind === "engine") {
      parts = [box(3.4, 1.65, 3.4, 0.825, 0.16)];
    } else if (kind === "skill") {
      // Hexagonal pillar: the skills are the agent's buildings. Rounded
      // corners in plan, a small bevel top and bottom.
      const bevel = 0.07;
      const size = 1.0 - bevel;
      const corner = 0.12;
      const shape = new THREE.Shape();
      const at = (i) => {
        const angle = (i / 6) * Math.PI * 2;
        return new THREE.Vector2(Math.cos(angle) * size, Math.sin(angle) * size);
      };
      for (let i = 0; i < 6; i += 1) {
        const p = at(i);
        const before = p.clone().lerp(at(i + 5), corner / size);
        const after = p.clone().lerp(at(i + 1), corner / size);
        if (i === 0) shape.moveTo(before.x, before.y);
        else shape.lineTo(before.x, before.y);
        shape.quadraticCurveTo(p.x, p.y, after.x, after.y);
      }
      shape.closePath();
      const prism = new THREE.ExtrudeGeometry(shape, {
        depth: 1.55 - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 4,
        curveSegments: 6,
      });
      prism.rotateX(-Math.PI / 2);
      prism.translate(0, bevel, 0);
      prism.computeVertexNormals();
      // Outline: the plan contour pushed out along the bevel's 45 degree
      // line top and bottom, the same points the extrusion samples, plus a
      // line down the middle of each rounded corner.
      const contour = shape.extractPoints(6).shape;
      if (contour[0].distanceTo(contour[contour.length - 1]) < 1e-6) contour.pop();
      const count = contour.length;
      const miter = contour.map((p, i) => {
        const prev = contour[(i + count - 1) % count];
        const next = contour[(i + 1) % count];
        const n1 = new THREE.Vector2(p.y - prev.y, prev.x - p.x).normalize();
        const n2 = new THREE.Vector2(next.y - p.y, p.x - next.x).normalize();
        const m = n1.clone().add(n2).normalize();
        return m.multiplyScalar(1 / Math.max(m.dot(n1), 0.5));
      });
      const top = 1.55 - bevel;
      const point = (i, out, y) => [contour[i].x + miter[i].x * out, y, -(contour[i].y + miter[i].y * out)];
      const lines = [];
      const diagonal = Math.SQRT1_2 * bevel;
      for (let i = 0; i < count; i += 1) {
        const j = (i + 1) % count;
        lines.push(...point(i, diagonal, top + diagonal), ...point(j, diagonal, top + diagonal));
        lines.push(...point(i, diagonal, bevel - diagonal), ...point(j, diagonal, bevel - diagonal));
      }
      // Corner apexes sit at the middle sample of each corner curve.
      const perCorner = count / 6;
      for (let c = 0; c < 6; c += 1) {
        const i = Math.round(c * perCorner + perCorner - 4) % count;
        const rim = [];
        for (let k = 0; k <= 4; k += 1) {
          const angle = (k / 4) * (Math.PI / 4) + Math.PI / 4;
          rim.push([Math.sin(angle) * bevel, Math.cos(angle) * bevel]);
        }
        const path = [
          ...rim.map(([out, up]) => point(i, out, bevel - up)),
          ...rim.reverse().map(([out, up]) => point(i, out, top + up)),
        ];
        path.reverse();
        for (let k = 0; k < path.length - 1; k += 1) lines.push(...path[k], ...path[k + 1]);
      }
      parts = [[prism, lines]];
    } else if (kind === "tool") {
      parts = [box(1.2, 0.92, 1.2, 0.46, 0.09)];
    } else if (kind === "external-tool") {
      const gem = new THREE.IcosahedronGeometry(0.62, 0);
      gem.translate(0, 1.0, 0);
      parts = [soften(gem, 0.06)];
    } else if (kind === "pattern") {
      // A flat washer: reusable flows rather than things. Filleted rims.
      const outer = 1.0;
      const inner = 0.56;
      const height = 0.34;
      const r = 0.05;
      const profile = [];
      const arc = (cx, cy, from) => {
        for (let i = 0; i <= 6; i += 1) {
          const angle = from + (i / 6) * (Math.PI / 2);
          profile.push(new THREE.Vector2(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
        }
      };
      arc(inner + r, r, Math.PI);
      arc(outer - r, r, -Math.PI / 2);
      arc(outer - r, height - r, 0);
      arc(inner + r, height - r, Math.PI / 2);
      profile.push(profile[0].clone());
      const washer = new THREE.LatheGeometry(profile, 64);
      // Outline: just the outer rim and the inner hole, along the top fillets.
      const lines = [];
      const d = Math.SQRT1_2 * r;
      for (const [x, y] of [[outer - r + d, height - r + d], [inner + r - d, height - r + d]]) {
        for (let i = 0; i < 64; i += 1) {
          const a = (i / 64) * Math.PI * 2;
          const b = ((i + 1) / 64) * Math.PI * 2;
          lines.push(x * Math.sin(a), y, x * Math.cos(a), x * Math.sin(b), y, x * Math.cos(b));
        }
      }
      parts = [[washer, lines]];
    } else if (kind === "memory") {
      // Three stacked slabs: stored state.
      parts = [0, 1, 2].map((level) => box(1.5, 0.16, 1.5, 0.08 + level * 0.3, 0.06));
    } else if (kind === "llm") {
      const pyramid = new THREE.ConeGeometry(1.3, 2.1, 4, 1);
      pyramid.rotateY(Math.PI / 4);
      pyramid.translate(0, 1.05, 0);
      parts = [soften(pyramid, 0.1)];
    } else if (kind === "terminal") {
      const diamond = new THREE.OctahedronGeometry(0.95, 0);
      diamond.translate(0, 0.95, 0);
      parts = [soften(diamond, 0.08)];
    } else {
      const gem = new THREE.IcosahedronGeometry(0.95, 0);
      gem.translate(0, 0.95, 0);
      parts = [soften(gem, 0.08)];
    }
    const entry = parts.map(([geometry, lines]) => ({
      geometry,
      edges: new LineSegmentsGeometry().setPositions(lines),
    }));
    this.geometryCache.set(kind, entry);
    return entry;
  }

  createNodeView(node) {
    const group = new THREE.Group();
    group.position.set(node.x, node.elev || 0, node.y);
    const engine = node.kind === "engine";
    const faceted = ["llm", "terminal", "district", "external-tool"].includes(node.kind);
    const parts = this.geometry(node.kind);
    const span = new THREE.Vector2(Infinity, -Infinity);
    for (const part of parts) {
      part.geometry.computeBoundingBox();
      span.x = Math.min(span.x, part.geometry.boundingBox.min.y);
      span.y = Math.max(span.y, part.geometry.boundingBox.max.y);
    }

    // Matte Taupe at rest; styleNode eases the `glass` uniform toward 1.
    const bodyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        span: { value: span },
        body: { value: C.taupe900.clone() },
        top: { value: C.taupe800.clone() },
        ...Object.fromEntries(
          ["lit0", "lit1", "lit2", "lit3", "litRim", "seen0", "seen1", "seen2", "seen3", "seenRim"]
            .map((name) => [name, { value: new THREE.Color() }]),
        ),
        center: { value: new THREE.Vector2() },
        radius: { value: 100 },
        glass: { value: 0 },
        power: { value: 1 },
        opacity: { value: 1 },
        faceted: { value: faceted ? 1 : 0 },
      },
      vertexShader: BODY_VERTEX,
      fragmentShader: BODY_FRAGMENT,
      transparent: true,
      // Push faces back a touch so outlines never z-fight with them up close.
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    // Inactive shapes are wireframes: one faint Taupe line for visible and
    // back edges alike. The back-edge copy fades out as the fill comes in.
    // The front edge stays fully opaque and fades by colour instead, so
    // overlapping segment ends at corners never stack into brighter dots.
    const edgeMaterial = this.lineMaterial({ color: C.taupe600, linewidth: EDGE_WIDTH });
    const hiddenMaterial = this.lineMaterial({ color: C.taupe600, linewidth: EDGE_WIDTH, opacity: INACTIVE_EDGE });
    hiddenMaterial.depthTest = false;
    hiddenMaterial.depthWrite = false;

    const bodies = [];
    const edges = [];
    for (const part of parts) {
      const body = new THREE.Mesh(part.geometry, bodyMaterial);
      body.userData.nodeId = node.id;
      body.renderOrder = 2;
      body.onBeforeRender = (renderer, scene, camera) => this.projectNode(node.id, camera);
      group.add(body);
      bodies.push(body);
      const outline = new LineSegments2(part.edges, edgeMaterial);
      group.add(outline);
      const hidden = new LineSegments2(part.edges, hiddenMaterial);
      hidden.renderOrder = 4;
      group.add(hidden);
      edges.push(outline, hidden);
    }

    const element = document.createElement("div");
    element.className = `grid-label kind-${node.kind}${accentOf(node) === ACCENT.gold ? " is-gold" : ""}${ANCHOR_NODES.has(node.id) ? " is-anchor" : ""}`;
    element.textContent = sentenceCase(node.label);
    const label = new CSS2DObject(element);
    label.position.set(0, shapeOf(node).label, 0);
    label.center.set(0.5, 1);
    group.add(label);

    this.root.add(group);
    this.pickables.push(...bodies);
    return {
      group,
      bodies,
      edges,
      bodyMaterial,
      edgeMaterial,
      hiddenMaterial,
      element,
      label,
      lit: 0,
      power: 1,
      wasArriving: false,
      state: "",
    };
  }

  disposeNodeView(id, view) {
    this.root.remove(view.group);
    view.label.element.remove();
    this.pickables = this.pickables.filter((mesh) => !view.bodies.includes(mesh));
    this.disposeLineMaterial(view.edgeMaterial);
    this.disposeLineMaterial(view.hiddenMaterial);
    view.bodyMaterial.dispose();
    this.nodeViews.delete(id);
  }

  syncNodes(dt) {
    for (const [id, view] of this.nodeViews) {
      if (!this.nodes.has(id)) this.disposeNodeView(id, view);
    }
    let settling = false;
    for (const node of this.nodes.values()) {
      let view = this.nodeViews.get(node.id);
      if (!view) {
        view = this.createNodeView(node);
        this.nodeViews.set(node.id, view);
        view.born = this.time;
        view.spawn = this.reducedMotion ? 1 : 0;
      }
      const goal = new THREE.Vector3(node.x, node.elev || 0, node.y);
      const position = view.group.position;
      if (position.distanceToSquared(goal) > 0.0004) {
        position.lerp(goal, 1 - Math.exp(-dt * 7));
        settling = true;
      } else {
        position.copy(goal);
      }
      if (view.spawn < 1) {
        view.spawn = Math.min(1, (this.time - view.born) / 520);
        view.group.scale.setScalar(easeInOut(view.spawn) * 0.999 + 0.001);
        settling = true;
      }
      // Promo (Iteration 17): the hero assembly raises each node out of the
      // floor as the radius reaches it.
      const rise = this.heroReveal(node.x, node.y);
      if (rise < 1 || view.rise !== 1) {
        view.rise = rise;
        const s = easeInOut(view.spawn) * 0.999 + 0.001;
        view.group.scale.set(s, s * (0.04 + 0.96 * easeInOut(rise)), s);
      }
      this.styleNode(node, view, dt);
    }
    return settling;
  }

  styleNode(node, view, dt) {
    const emphasis = this.nodeEmphasis(node);
    const dimmed = this.isDimmedByControl(node);
    const hovered = this.pointerNodeId === node.id;
    const selected = this.selectedNodeId === node.id;
    const visited = emphasis !== "idle";
    const lit = visited || selected;
    const engine = node.kind === "engine";
    const llm = node.kind === "llm";
    const current = (selected && visited) || emphasis === "focus" ||
      (this.isAnimating && !this.traceHidden && this.route?.to.id === node.id);
    const error = !this.traceHidden && (
      (this.route?.error && this.route.to.id === node.id) ||
      this.persistentRoutes.some((route) => route.error && route.to.id === node.id)
    );

    // About 400ms between matte and glass either way; visited nodes settle
    // to half-intensity glass.
    const ease = 1 - Math.exp(-dt * 7.5);
    view.lit += ((lit ? 1 : 0) - view.lit) * ease;
    if (view.lit < 0.002) view.lit = 0;
    view.power += ((current ? 1 : 0) - view.power) * ease;
    const amount = easeInOut(view.lit);
    // Promo: `nodeDim` fades a node (paused, not eligible, kept dim).
    const fade = (dimmed ? 0.18 : 1) * (this.nodeDim?.get(node.id) ?? 1) * this.heroReveal(node.x, node.y);

    const u = view.bodyMaterial.uniforms;
    u.glass.value = amount;
    u.power.value = view.power;
    // No fill at rest: faces fade in with the glass and stay out of the
    // depth buffer while empty, so they never hide edges or routes.
    u.opacity.value = amount * fade;
    view.bodyMaterial.depthWrite = amount > 0.5;
    const memory = node.kind === "memory";
    // Pink fade, Lavender on memory; selection lifts it one step (an idle
    // selected node shows the dimmer visited fade). Errors show in the outline.
    // Enhanced swaps in brighter stops with more contrast centre to edge.
    const e = this.enhance;
    const accent = accentOf(node);
    const family = accent || "pink";
    const tiers = FADES[family];
    const bright = FADES_ENHANCED[family];
    const tier = selected && visited ? 1 : 0;
    ["0", "1", "2", "3", "Rim"].forEach((key, i) => {
      u[`seen${key}`].value.copy(tiers[tier][i]).lerp(bright[tier][i], e);
      u[`lit${key}`].value.copy(tiers[tier + 1][i]).lerp(bright[tier + 1][i], e);
    });
    if (hovered) u.top.value.copy(C.taupe800).lerp(C.taupe700, 0.5);
    else u.top.value.copy(C.taupe800);

    view.select = (view.select || 0) + ((selected ? 1 : 0) - (view.select || 0)) * ease;

    // Inactive wireframes keep the Default dim level in both views; lit
    // outlines turn Pink 300 (or Lavender) and slightly thicker in Enhanced.
    // Opaque, blended toward the floor.
    const idleEdge = INACTIVE_EDGE;
    const litRim = error ? C.coral : accent ? C[accent] : this._rim.copy(C.pink400).lerp(C.pink300, e);
    const strength = (idleEdge + amount * (0.6 + 0.4 * e + 0.2 * view.select - idleEdge)) * fade;
    view.edgeMaterial.color.copy(C.taupe600).lerp(litRim, amount)
      .multiplyScalar(Math.min(1, strength)).add(this._floor.copy(C.taupe950).multiplyScalar(1 - Math.min(1, strength)));
    // Promo: the hero heartbeat (Iteration 18: toward full Pink 400) and
    // hover light (toward Taupe 300), both only on top of the inactive look.
    const glow = Math.min(1, (this.promoGlow?.get(node.id) || 0) * (1 - amount));
    if (glow > 0.001) view.edgeMaterial.color.lerp(C.pink400, glow);
    const near = this.hoverFactor(node.x, (node.elev || 0) + shapeOf(node).anchor * 0.6, node.y) * (1 - amount);
    if (near > 0.001) view.edgeMaterial.color.lerp(C.taupe300, near * 0.7);
    u.opacity.value = Math.max(u.opacity.value, glow * 0.5 * fade);
    u.glass.value = Math.max(u.glass.value, glow * 0.5);
    view.edgeMaterial.linewidth = EDGE_WIDTH + amount * (0.4 * view.select + 0.6 * e);
    // At rest the opaque outline draws every edge, front and back, without a
    // depth test, so overlaps replace rather than add up and every inactive
    // node reads the same. The translucent back-edge copy only bridges the
    // fade while the fill comes in.
    view.edgeMaterial.depthTest = amount > 0;
    view.hiddenMaterial.opacity = amount > 0 ? idleEdge * (1 - amount) * fade : 0;
    view.hiddenMaterial.visible = view.hiddenMaterial.opacity > 0.002;

    const faded = dimmed || fade < 0.6;
    const state = `${lit ? "lit" : ""} ${selected ? "sel" : ""} ${emphasis === "focus" ? "focus" : ""} ${faded ? "dim" : ""} ${hovered ? "hover" : ""}`;
    if (state !== view.state) {
      view.state = state;
      view.element.classList.toggle("is-lit", (visited && !this.traceHidden) || selected);
      view.element.classList.toggle("is-focus", emphasis === "focus");
      view.element.classList.toggle("is-dim", faded);
      view.element.classList.toggle("is-hover", hovered);
      view.element.classList.toggle("is-selected", selected);
    }

    // A slow breath on the orchestrator and a lazy spin on the LLM.
    if (!this.reducedMotion) {
      if (llm) {
        [...view.bodies, ...view.edges].forEach((mesh) => (mesh.rotation.y += dt * 0.25));
      }
      if (node.kind === "terminal") {
        view.group.children.forEach((child) => {
          if (child !== view.label) child.rotation.y += dt * 0.4;
        });
      }
    }
  }

  // Hands the gradient shader the node's projected centre and radius in
  // drawing-buffer pixels, so the gradient spans the whole silhouette.
  projectNode(id, camera) {
    const view = this.nodeViews.get(id);
    const node = this.nodes.get(id);
    if (!view || !node || view.bodyMaterial.uniforms.glass.value <= 0) return;
    const size = this.gl.getDrawingBufferSize(this._bufferSize || (this._bufferSize = new THREE.Vector2()));
    const shape = shapeOf(node);
    const centre = (this._projected || (this._projected = new THREE.Vector3()))
      .set(0, shape.anchor * 0.7, 0)
      .applyMatrix4(view.group.matrixWorld);
    const distance = centre.distanceTo(camera.position);
    centre.project(camera);
    const u = view.bodyMaterial.uniforms;
    u.center.value.set((centre.x * 0.5 + 0.5) * size.x, (centre.y * 0.5 + 0.5) * size.y);
    const pixelsPerUnit = size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance);
    u.radius.value = Math.max(shape.radius, shape.anchor) * 1.1 * pixelsPerUnit * view.group.scale.x;
  }

  // ------------------------------------------------------- static edges

  syncEdges(force) {
    // Routing only depends on which pairs connect and where nodes settle, so
    // it runs once per topology change, never per frame.
    const placement = [...this.nodes.values()].map((node) => `${node.x.toFixed(2)},${node.y.toFixed(2)}`).join(";");
    const edgeKey = `${[...this.directedKeys()].sort().join("|")}#${placement}`;
    // Lanes are frozen for a whole turn (play and recording) so no line shifts.
    if (!this.layoutFrozen && (edgeKey !== this.edgeKey || !this.lanes)) {
      this.edgeKey = edgeKey;
      this.computeLanes();
      force = true;
      // A re-layout eases in rather than snapping (never while recording).
      if (!this.recording && this.edgeViews.size) this.relayoutAt = performance.now();
    }
    const fade = this.relayoutAt === undefined ? 1 : Math.min(1, (performance.now() - this.relayoutAt) / 320);
    if (fade >= 1) this.relayoutAt = undefined;
    this.relayoutFade = fade;
    const wanted = new Set();
    for (const edge of this.edges) {
      const from = this.nodes.get(edge.from);
      const to = this.nodes.get(edge.to);
      if (!from || !to) continue;
      const key = `${edge.from}→${edge.to}`;
      wanted.add(key);
      let view = this.edgeViews.get(key);
      if (!view) {
        const path = this.routePath(from, to, FLOOR.edge);
        const geometry = new LineGeometry();
        geometry.setPositions(path.positions());
        // Quiet fine Taupe dashes on the floor, fogged so far lines fade back.
        const material = this.lineMaterial({ color: C.taupe800, linewidth: 1, dashed: true, dashSize: 0.16, gapSize: 0.14 });
        material.fog = true;
        const line = new Line2(geometry, material);
        line.computeLineDistances();
        this.root.add(line);
        // The same floor markers as active hops, at the faint style.
        view = { line, from, to, marks: this.endMarks(this.root, { fog: true }) };
        view.marks.forEach((mark) => mark.material.color.copy(C.taupe800));
        this.placeEndMarks(view.marks, path);
        this.edgeViews.set(key, view);
      } else if (force) {
        const path = this.routePath(from, to, FLOOR.edge);
        this.setLinePositions(view.line, path.positions(), true);
        this.placeEndMarks(view.marks, path);
      }
      const dimmed = this.isDimmedByControl(from) || this.isDimmedByControl(to);
      view.line.material.opacity = (dimmed ? 0.25 : 1) * (1 - 0.5 * this.enhance) * fade
        * this.heroReveal((from.x + to.x) / 2, (from.y + to.y) / 2); // Promo: hero assembly
      // Promo (Iteration 15): `promoLines` (mobile) sets finer widths.
      view.line.material.linewidth = this.promoLines?.idle ?? 1;
      // Promo: living Grid glow and hover light on inactive connections.
      const glow = this.promoGlow?.get(key) || 0;
      const near = this.hoverLight ? Math.max(
        this.hoverFactor(from.x, 0, from.y), this.hoverFactor(to.x, 0, to.y),
        this.hoverFactor((from.x + to.x) / 2, 0, (from.y + to.y) / 2)) : 0;
      view.line.material.color.copy(C.taupe800).lerp(C.taupe300, near * 0.8).lerp(C.pink400, Math.min(1, glow));
      if (glow > 0.001 || near > 0.001) view.line.material.opacity = Math.max(view.line.material.opacity, Math.min(1, Math.max(glow * 0.95, near * 0.5)) * this.heroReveal((from.x + to.x) / 2, (from.y + to.y) / 2));
      view.marks.forEach((mark) => {
        mark.material.opacity = view.line.material.opacity;
        mark.visible = view.line.visible;
      });
    }
    for (const [key, view] of this.edgeViews) {
      if (wanted.has(key)) continue;
      this.root.remove(view.line);
      view.line.geometry.dispose();
      this.disposeLineMaterial(view.line.material);
      view.marks.forEach((mark) => {
        this.root.remove(mark);
        mark.material.dispose();
      });
      this.edgeViews.delete(key);
    }
  }

  // --------------------------------------------------------- zone plates

  syncZones() {
    const list = this.zoneBoundsList();
    const wanted = new Set();
    for (const bounds of list) {
      wanted.add(bounds.id);
      const key = [bounds.x0, bounds.y0, bounds.x1, bounds.y1, bounds.elev].map((v) => v.toFixed(2)).join(",");
      let view = this.zoneViews.get(bounds.id);
      if (view) view.outline.material.opacity = view.outline.userData.opacity * (1 - 0.4 * this.enhance)
        * this.heroReveal((bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2); // Promo: hero assembly
      if (view && view.key === key) continue;
      if (!view) {
        const outline = new Line2(new LineGeometry(), this.lineMaterial({
          color: bounds.tint ? C.lavender : C.taupe700,
          linewidth: 1,
          opacity: bounds.tint ? 0.45 : 1,
          dashed: true,
          dashSize: 0.32,
          gapSize: 0.42,
        }));
        outline.material.fog = true;
        outline.userData.opacity = outline.material.opacity;
        const element = document.createElement("div");
        element.className = `zone-label${bounds.tint ? " is-tinted" : ""}${bounds.accent ? ` is-${bounds.accent}` : ""}`;
        element.hidden = !bounds.label;
        element.textContent = bounds.label;
        const label = new CSS2DObject(element);
        this.root.add(outline, label);
        view = { outline, label };
        this.zoneViews.set(bounds.id, view);
      }
      view.key = key;
      const y = bounds.elev + FLOOR.zone;
      this.setLinePositions(view.outline, [
        bounds.x0, y, bounds.y0,
        bounds.x1, y, bounds.y0,
        bounds.x1, y, bounds.y1,
        bounds.x0, y, bounds.y1,
        bounds.x0, y, bounds.y0,
      ], true);
      view.bounds = bounds;
      view.y = y;
      this.placeZoneLabel(view, bounds.labelCorner || "top");
      this.zoneCaptionsDirty = true;
    }
    for (const [id, view] of this.zoneViews) {
      if (wanted.has(id)) continue;
      this.root.remove(view.outline, view.label);
      view.label.element.remove();
      this.disposeLineMaterial(view.outline.material);
      this.zoneViews.delete(id);
    }
  }

  // Corners named by where they land on screen in the default view.
  placeZoneLabel(view, cornerName) {
    const { bounds, y } = view;
    const corner = {
      top: [bounds.x0, bounds.y0, 0.5, 1],
      left: [bounds.x0, bounds.y1, 1, 0.5],
      right: [bounds.x1, bounds.y0, 0, 0.5],
      bottom: [bounds.x1, bounds.y1, 0.5, 0],
      // Midpoints of the two lower plate edges, for when a corner is taken.
      lowerLeft: [(bounds.x0 + bounds.x1) / 2, bounds.y1, 1, 0.5],
      lowerRight: [bounds.x1, (bounds.y0 + bounds.y1) / 2, 0, 0.5],
    }[cornerName];
    view.corner = cornerName;
    view.label.position.set(corner[0], y, corner[1]);
    view.label.center.set(corner[2], corner[3]);
  }

  // Dim labels never sit on a lit shape: an inactive label whose box crosses
  // a lit node's projected silhouette steps behind it (hidden) until clear.
  resolveNodeLabels() {
    const canvas = this.canvas.getBoundingClientRect();
    const size = this.gl.getDrawingBufferSize(this._bufferSize || (this._bufferSize = new THREE.Vector2()));
    const ratio = size.x / Math.max(1, this.width);
    const lit = [];
    for (const view of this.nodeViews.values()) {
      if (view.lit < 0.5) continue;
      const u = view.bodyMaterial.uniforms;
      lit.push({
        view,
        x: canvas.left + u.center.value.x / ratio,
        y: canvas.top + this.height - u.center.value.y / ratio,
        r: (u.radius.value / ratio) * 0.8,
      });
    }
    // Captions use hysteresis: hide when clearly overlapped, show again only
    // when clearly free, so they never flicker at the edge of a shape.
    const zones = [...this.zoneViews.values()].map((view) => view.label?.element).filter(Boolean);
    for (const element of zones) {
      const box = element.getBoundingClientRect();
      const covered = element.classList.contains("is-covered");
      const reach = covered ? 1.25 : 0.85;
      const overlaps = box.width > 0 && lit.some((shape) => {
        const dx = shape.x - clamp(shape.x, box.left, box.right);
        const dy = shape.y - clamp(shape.y, box.top, box.bottom);
        const r = shape.r * reach;
        return dx * dx + dy * dy < r * r;
      });
      // The hidden caption still has its box, so the check stays valid.
      element.classList.toggle("is-covered", overlaps);
    }
    for (const view of this.nodeViews.values()) {
      const quiet = !view.element.classList.contains("is-lit") &&
        !view.element.classList.contains("is-selected") &&
        !view.element.classList.contains("is-focus");
      let covered = false;
      if (quiet && lit.length) {
        const box = view.element.getBoundingClientRect();
        covered = box.width > 0 && lit.some((shape) => {
          if (shape.view === view) return false;
          const dx = shape.x - clamp(shape.x, box.left, box.right);
          const dy = shape.y - clamp(shape.y, box.top, box.bottom);
          return dx * dx + dy * dy < shape.r * shape.r;
        });
      }
      view.element.classList.toggle("is-covered", covered);
    }
  }

  // Zone captions never sit under node labels: when the preferred corner's
  // caption would overlap one, it moves to the first corner that is clear.
  // Runs once per zone layout (not per frame), so a caption's world anchor
  // stays fixed while the camera orbits.
  resolveZoneLabels() {
    const nodeBoxes = [];
    for (const view of this.nodeViews.values()) {
      const box = view.element.getBoundingClientRect();
      if (box.width > 0) nodeBoxes.push(box);
    }
    const canvas = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector3();
    const clashes = (box) => nodeBoxes.some((other) =>
      box.left < other.right + 4 && box.right > other.left - 4 &&
      box.top < other.bottom + 4 && box.bottom > other.top - 4);
    for (const view of this.zoneViews.values()) {
      if (!view.bounds?.label) continue;
      const { width, height } = view.label.element.getBoundingClientRect();
      if (!width) continue;
      const preferred = view.bounds.labelCorner || "top";
      const order = [preferred, ...["lowerLeft", "lowerRight", "bottom", "left", "right", "top"].filter((c) => c !== preferred)];
      let chosen = preferred;
      for (const name of order) {
        this.placeZoneLabel(view, name);
        point.copy(view.label.position).applyMatrix4(this.root.matrixWorld).project(this.camera);
        const x = canvas.left + ((point.x + 1) / 2) * this.width;
        const y = canvas.top + ((1 - point.y) / 2) * this.height;
        const left = x - view.label.center.x * width;
        const top = y - (1 - view.label.center.y) * height;
        if (!clashes({ left, top, right: left + width, bottom: top + height })) {
          chosen = name;
          break;
        }
      }
      if (view.corner !== chosen) this.placeZoneLabel(view, chosen);
    }
  }

  // ------------------------------------------------------------- routes

  // Completed hops run from Pink 600 at their start to this colour at
  // their end, so direction reads without arrowheads.
  routeColor(route) {
    if (route.error) return C.coral;
    if (route.from?.kind === "llm") return C.pink300;
    const accent = accentOf(route.to);
    if (accent) return C[accent];
    return C.pink400;
  }

  // Enhanced two-tone colours: solid edge, bright core, sharp pulse.
  routeTones(route) {
    if (route.error) return { edge: C.coral.clone().multiplyScalar(0.7), core: C.coral, pulse: C.coral };
    const accent = accentOf(route.to) || accentOf(route.from);
    if (accent) {
      return { edge: C[`${accent}500`], core: C[accent], pulse: C.taupe200.clone().lerp(C[accent], 0.4) };
    }
    return { edge: C.pink500.clone().lerp(C.pink400, 0.5), core: C.pink200.clone().lerp(C.pink300, 0.4), pulse: C.pink100 };
  }

  routeStart(route) {
    return route.error ? C.coral.clone().multiplyScalar(0.55) : C.pink600;
  }

  clearRouteViews() {
    for (const view of this.routeViews) {
      this.routeLayer.remove(view.group);
      view.line.geometry.dispose();
      this.disposeLineMaterial(view.line.material);
      view.core.geometry.dispose();
      this.disposeLineMaterial(view.core.material);
      if (view.pulse) {
        view.pulse.geometry.dispose();
        this.disposeLineMaterial(view.pulse.material);
      }
      view.markers.forEach((marker) => marker.material.dispose());
      if (view.arrow) {
        view.arrow.geometry.dispose();
        this.disposeLineMaterial(view.arrow.material);
      }
      view.core.material.dispose?.();
    }
    this.routeViews = [];
  }

  // Route ends (Iteration 18): a small flat floor marker at each end, a
  // unit rounded square lying on the floor. Direction reads from the line's
  // own start-to-end fade. syncEndMarks sizes them per frame.
  endMarkGeometry() {
    if (!this.endMarkGeometries) {
      const pad = new THREE.Shape();
      const r = 0.3;
      pad.moveTo(-1 + r, -1);
      pad.lineTo(1 - r, -1);
      pad.quadraticCurveTo(1, -1, 1, -1 + r);
      pad.lineTo(1, 1 - r);
      pad.quadraticCurveTo(1, 1, 1 - r, 1);
      pad.lineTo(-1 + r, 1);
      pad.quadraticCurveTo(-1, 1, -1, 1 - r);
      pad.lineTo(-1, -1 + r);
      pad.quadraticCurveTo(-1, -1, -1 + r, -1);
      const geometry = new THREE.ShapeGeometry(pad, 4);
      geometry.rotateX(-Math.PI / 2);
      this.endMarkGeometries = { pad: geometry };
    }
    return this.endMarkGeometries;
  }

  // A [start, end] pair of floor markers added to `parent`.
  endMarks(parent, { fog = false } = {}) {
    const { pad } = this.endMarkGeometry();
    return [0, 1].map(() => {
      const mesh = new THREE.Mesh(pad, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog }));
      mesh.userData.endMark = "pad";
      mesh.renderOrder = 3;
      parent.add(mesh);
      return mesh;
    });
  }

  // Puts the markers at the ends of `path`, squared to the line.
  placeEndMarks(marks, path) {
    [0, 1].forEach((t) => {
      marks[t].position.copy(path.at(t));
      const d = path.direction(t);
      marks[t].rotation.y = Math.atan2(-d.z, d.x);
      marks[t].position.y += 0.003;
    });
  }

  // Keeps every route end mark a constant size on screen, matched to its
  // line width (in the line material's own pixels, so recordings match).
  syncEndMarks() {
    const camera = this.camera;
    const tan = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const world = this._markWorld || (this._markWorld = new THREE.Vector3());
    const size = (mesh, line) => {
      if (!mesh.visible) return;
      mesh.getWorldPosition(world);
      const perPixel = (tan * world.distanceTo(camera.position)) / (line.material.resolution.y || 1);
      const width = line.material.linewidth;
      const px = 1.2 + width * 0.8; // Promo: end pads scaled to the thinner lines
      mesh.scale.setScalar(px * perPixel);
    };
    for (const view of this.routeViews) {
      if (view.route.self) continue;
      for (const mark of view.markers) size(mark, view.line);
    }
    for (const view of this.edgeViews.values()) {
      for (const mark of view.marks || []) size(mark, view.line);
    }
  }

  // 1 when a hop arrives at memory (or, Iteration 19, the external agent),
  // 0 when it leaves it, else null.
  memoryEnd(route) {
    if (route.error) return null;
    if (accentOf(route.to)) return 1;
    if (accentOf(route.from)) return 0;
    return null;
  }

  // The accent family at the hop's accent end (lavender or gold).
  routeAccent(route) {
    return accentOf(route.to) || accentOf(route.from) || ACCENT.lavender;
  }

  // Start and end colours of one layer of a hop (`line`, `core` or
  // `pulse`) at enhance `e`. Memory hops fade from Pink at the other node
  // to Lavender at the memory node (Iteration 17).
  routeEnds(view, part, e) {
    const { route } = view;
    const end = this.memoryEnd(route);
    if (end === null) {
      if (part === "line") {
        return [this.routeStart(route).clone().lerp(view.tones.edge, e), view.color.clone().lerp(view.tones.edge, e)];
      }
      const c = part === "core" ? view.tones.core.clone() : view.pulseColor.clone().lerp(view.tones.pulse, e);
      return [c, c];
    }
    const pink = this.routeTones({});
    const a = this.routeAccent(route);
    let p;
    let l;
    if (part === "line") {
      p = C.pink400.clone().lerp(pink.edge, e);
      l = C[a].clone().lerp(C[`${a}500`], e);
    } else if (part === "core") {
      p = pink.core.clone();
      l = C[a].clone();
    } else {
      p = C.pink200.clone().lerp(pink.pulse, e);
      l = C[a].clone().lerp(view.tones.pulse, e);
    }
    return end === 1 ? [p, l] : [l, p];
  }

  // Per-vertex colours for the given path fractions.
  fadeColors(ends, fractions) {
    const c = new THREE.Color();
    const out = [];
    for (const t of fractions) {
      c.copy(ends[0]).lerp(ends[1], t);
      out.push(c.r, c.g, c.b);
    }
    return out;
  }

  // A completed hop: a solid floor line from Pink 600 to Pink 400, with a
  // flat floor marker at each end. Self-hops are a
  // dashed floor ring.
  buildRouteView(route) {
    const group = new THREE.Group();
    const color = this.routeColor(route);
    const proposal = Boolean(route.proposal);
    const line = new Line2(new LineGeometry(), this.lineMaterial({
      linewidth: 1.5,
      opacity: proposal ? 0.5 : 1,
      dashed: proposal || route.self,
      dashSize: 0.25,
      gapSize: 0.35,
    }));
    line.material.depthWrite = false;
    line.material.vertexColors = true;
    line.material.color.set(0xffffff);
    group.add(line);
    // Enhanced: a bright core inside the line, leaving a solid edge each side.
    const core = new Line2(new LineGeometry(), this.lineMaterial({
      color: 0xffffff,
      linewidth: 1,
      dashed: proposal || route.self,
      dashSize: 0.25,
      gapSize: 0.35,
    }));
    core.material.depthWrite = false;
    core.material.vertexColors = true;
    core.position.y = 0.002;
    core.renderOrder = 1;
    core.visible = false;
    group.add(core);

    const view = { route, group, line, core, color, tones: this.routeTones(route), markers: [] };
    // A short, sharp-edged pulse travelling along the hop in its direction.
    if (!route.self && !proposal) {
      view.pulse = new Line2(new LineGeometry(), this.lineMaterial({ color: 0xffffff, linewidth: 1.5 }));
      view.pulse.material.depthWrite = false;
      view.pulse.material.vertexColors = true;
      view.pulse.position.y = FLOOR.live - FLOOR.route;
      view.pulse.renderOrder = 2;
      view.pulse.visible = false;
      const accent = accentOf(route.to) || accentOf(route.from);
      view.pulseColor = route.error ? C.coral : accent ? C[accent] : C.pink200;
      // Staggered per route so the lines never pulse in sync.
      view.pulsePhase = ((route.order || 0) * 0.37 + Math.random() * 0.2) % 1;
      group.add(view.pulse);
    }
    if (!route.self) {
      view.markers = this.endMarks(group);
      view.arrow = this.buildArrow(proposal);
      group.add(view.arrow);
      view.arrowShown = 0;
      view.arrowFlash = 0;
    }
    this.placeRouteView(view);
    this.routeLayer.add(group);
    return view;
  }

  placeRouteView(view) {
    const { route } = view;
    if (route.self) {
      const p = this.floorPoint(route.from);
      const center = new THREE.Vector3(p.x, FLOOR.route, p.z);
      const positions = circlePositions(center, shapeOf(route.from).radius + 0.35, 64);
      const user = route.from.kind === "terminal";
      this.setLinePositions(view.line, positions, false, gradientColors(positions.length / 3, user ? new THREE.Color(1, 1, 1) : view.color, 1));
      this.setLinePositions(view.core, positions, false, gradientColors(positions.length / 3, view.tones.core, 1));
    } else {
      const path = this.routePath(route.from, route.to);
      view.path = path;
      const positions = path.positions();
      const fractions = path.fractions();
      // Enhanced trades the start-to-end gradient for one solid edge colour
      // (memory hops keep their Pink to Lavender fade).
      const e = Math.round(this.enhance * 10) / 10;
      const line = this.routeEnds(view, "line", e);
      this.setLinePositions(view.line, positions, false, this.fadeColors(line, fractions));
      this.setLinePositions(view.core, positions, false, this.fadeColors(this.routeEnds(view, "core", e), fractions));
      view.placedEnhance = e;
      this.placeEndMarks(view.markers, path);
      view.arrowSpot = this.arrowSpot(route.from, route.to, path);
      view.arrowColor = this.fadeColors(line, [view.arrowSpot.t]);
      view.arrowCore = this.fadeColors(this.routeEnds(view, "core", e), [view.arrowSpot.t]);
      view.arrow.position.copy(view.arrowSpot.point);
      view.arrow.position.y += 0.004;
      view.arrow.rotation.y = Math.atan2(-view.arrowSpot.dir.z, view.arrowSpot.dir.x);
      view.markers[0].material.color.copy(line[0]);
      view.markers[1].material.color.copy(line[1]);
    }
    view.line.computeLineDistances();
    view.core.computeLineDistances();
  }

  syncRoutes(layoutMoved) {
    if (
      this.routeSource !== this.persistentRoutes ||
      this.routeSourceLength !== this.persistentRoutes.length
    ) {
      // Routes only ever get appended within a turn; rebuild on a new array.
      if (this.routeSource !== this.persistentRoutes || this.routeSourceLength > this.persistentRoutes.length) {
        this.clearRouteViews();
      }
      for (let i = this.routeViews.length; i < this.persistentRoutes.length; i += 1) {
        this.routeViews.push(this.buildRouteView(this.persistentRoutes[i]));
      }
      this.routeSource = this.persistentRoutes;
      this.routeSourceLength = this.persistentRoutes.length;
    }

    const hidden = this.traceHidden;
    this.routeLayer.visible = !hidden;
    if (hidden) return;
    const relane = this.routeLanesVersion !== this.lanesVersion;
    this.routeLanesVersion = this.lanesVersion;
    for (const view of this.routeViews) {
      if (layoutMoved || relane || (!view.route.self && view.placedEnhance !== Math.round(this.enhance * 10) / 10)) {
        this.placeRouteView(view);
      }
      const focused = this.hoverOrder === view.route.order;
      const dimmed = this.hoverOrder !== null && !focused;
      const proposal = Boolean(view.route.proposal);
      const material = view.line.material;
      material.opacity = (dimmed ? 0.15 : proposal ? 0.45 : 1) * (this.relayoutFade ?? 1);
      const e = this.enhance;
      // Promo (Iteration 10): thinner lines, in screen pixels. Active 1.6px
      // in Default, 2px in Enhanced, +0.3px focused; a 0.8px bright core in
      // Enhanced only.
      // Promo (Iteration 15): `promoLines` (mobile) sets the active width,
      // the core width and how much of the core's glow shows.
      const lines = this.promoLines;
      const width = lines ? lines.active + (focused ? 0.3 : 0) : (focused ? 1.9 : 1.6) + 0.4 * e;
      material.linewidth = width;
      view.core.visible = e > 0.02;
      view.core.material.linewidth = lines?.core ?? 0.8;
      view.core.material.opacity = material.opacity * e * (lines?.glow ?? 1);
      view.markers.forEach((marker) => {
        marker.material.opacity = material.opacity;
      });
      if (view.route.self && view.route.from.kind === "terminal") this.styleUserRing(view, dimmed);
      this.syncArrow(view, focused, dimmed);
      this.syncPulse(view, focused, dimmed);
    }
  }

  // ------------------------------------------------------ direction arrows

  // Iteration 21: one flat chevron per active hop, drawn as a Line2 like the
  // hop itself so it stays crisp at any resolution. Unit size, pointing +x;
  // syncArrows scales it to a few line widths on screen.
  buildArrow(proposal) {
    const geometry = new LineGeometry();
    geometry.setPositions([-0.5, 0, -0.5, 0.5, 0, 0, -0.5, 0, 0.5]);
    const arrow = new Line2(geometry, this.lineMaterial({ color: 0xffffff, linewidth: 1.5, opacity: proposal ? 0.5 : 1 }));
    arrow.material.depthWrite = false;
    arrow.renderOrder = 3;
    arrow.visible = false;
    return arrow;
  }

  // Where the arrow sits on the hop `from` → `to`, frozen with the turn's
  // lanes: { t, point, dir, room } with `room` the straight length free
  // around it. Starts at the middle of the hop, moves onto a straight leg,
  // and slides away from crossings, other arrows and nodes. A two-way pair
  // puts its second arrow beside the first.
  arrowSpot(from, to, path) {
    if (this.arrowVersion !== this.lanesVersion || this.arrowLanes !== this.lanes) {
      this.arrowVersion = this.lanesVersion;
      this.arrowLanes = this.lanes;
      this.arrowSpots = new Map();
    }
    const key = `${from.id}→${to.id}`;
    if (this.arrowSpots.has(key)) return this.arrowSpots.get(key);
    const pts = path.points;
    const len = path.length;
    const mid = len / 2;
    // Straight legs: path segments longer than a fillet step.
    const legs = [];
    for (let i = 1; i < pts.length; i += 1) {
      const span = path.lengths[i] - path.lengths[i - 1];
      if (span > 0.2) legs.push({ s0: path.lengths[i - 1], s1: path.lengths[i] });
    }
    const pad = Math.min(0.6, len * 0.2);
    const partner = this.arrowSpots.get(`${to.id}→${from.id}`);
    let s = mid;
    let room = 0;
    const roomAt = (x) => {
      const leg = legs.find((l) => x >= l.s0 && x <= l.s1);
      return leg ? Math.min(x - leg.s0, leg.s1 - x, x - pad, len - pad - x) * 2 : 0;
    };
    if (partner) {
      // Closest point on this hop to the partner's arrow.
      let best = Infinity;
      const p = new THREE.Vector3();
      for (let k = 0; k <= 200; k += 1) {
        path.at(k / 200, p);
        const d = p.distanceToSquared(partner.point);
        if (d < best) {
          best = d;
          s = (k / 200) * len;
        }
      }
      room = roomAt(s);
    } else if (legs.length) {
      // Everything else this turn's arrows should keep clear of.
      const others = [];
      for (const [k, lane] of this.lanes || []) {
        if (k === key || k === `${to.id}→${from.id}`) continue;
        others.push(shiftLanes(lane.points, lane.shifts));
      }
      const crossings = [];
      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1];
        const b = pts[i];
        for (const other of others) {
          for (let j = 1; j < other.length; j += 1) {
            const [cx, cz] = other[j - 1];
            const [dx, dz] = other[j];
            const den = (b.x - a.x) * (dz - cz) - (b.z - a.z) * (dx - cx);
            if (Math.abs(den) < 1e-9) continue;
            const u = ((cx - a.x) * (dz - cz) - (cz - a.z) * (dx - cx)) / den;
            const v = ((cx - a.x) * (b.z - a.z) - (cz - a.z) * (b.x - a.x)) / den;
            if (u >= 0 && u <= 1 && v >= 0 && v <= 1) crossings.push(path.lengths[i - 1] + u * a.distanceTo(b));
          }
        }
      }
      const placed = [...this.arrowSpots.values()].map((spot) => spot.point);
      const nodes = [...this.nodes.values()].filter((n) => n !== from && n !== to);
      const p = new THREE.Vector3();
      let best = Infinity;
      for (const leg of legs) {
        const steps = Math.max(1, Math.ceil((leg.s1 - leg.s0) / 0.1));
        for (let k = 0; k <= steps; k += 1) {
          const x = leg.s0 + ((leg.s1 - leg.s0) * k) / steps;
          const r = roomAt(x);
          if (r <= 0) continue;
          path.at(x / len, p);
          let cost = Math.abs(x - mid) * 0.5 - Math.min(r, 1.6) * 2;
          for (const c of crossings) cost += Math.max(0, 0.7 - Math.abs(c - x)) * 20;
          for (const q of placed) cost += Math.max(0, 0.9 - Math.hypot(q.x - p.x, q.z - p.z)) * 20;
          for (const n of nodes) {
            const c = this.routePoint(n);
            cost += Math.max(0, shapeOf(n).radius + 0.5 - Math.hypot(c.x - p.x, c.z - p.z)) * 20;
          }
          if (cost < best) {
            best = cost;
            s = x;
            room = r;
          }
        }
      }
    }
    const t = s / len;
    // No straight piece long enough: the exact middle, along the tangent.
    const spot = { t, point: path.at(t), dir: path.direction(t), room };
    this.arrowSpots.set(key, spot);
    return spot;
  }

  // Sizes, colours and fades one hop's arrow: about 4 to 5 line widths on
  // screen (never under 3 on a short straight piece), fading in once the
  // hop is drawn and lifting a little as a pulse passes.
  syncArrow(view, focused, dimmed) {
    const arrow = view.arrow;
    if (!arrow || !view.arrowSpot) return;
    const dt = this.arrowClockDt || 0;
    view.arrowShown = this.reducedMotion ? 1 : Math.min(1, view.arrowShown + dt / 0.25);
    view.arrowFlash = Math.max(0, view.arrowFlash - dt / 0.25);
    const e = this.enhance;
    const width = view.line.material.linewidth;
    const camera = this.camera;
    const world = this._arrowWorld || (this._arrowWorld = new THREE.Vector3());
    arrow.getWorldPosition(world);
    const tan = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const perPixel = (tan * world.distanceTo(camera.position)) / (view.line.material.resolution.y || 1);
    // World units, so it scales with the lines and the scene, clamped on
    // screen: never balloons when zoomed in, stays readable zoomed out.
    // Same size in Default and Enhanced; only the stroke follows the line.
    let size = ARROW_SIZE;
    // Keep it inside its straight piece, clear of the end pads.
    if (view.arrowSpot.room > 0) size = Math.min(size, view.arrowSpot.room * 0.7);
    // Promo: 70%; mobile (promoLines) scales with its finer active line.
    const k = this.promoLines ? this.promoLines.active / 2 : 1;
    size = clamp(size, 3.5 * k * perPixel, 7 * k * perPixel);
    arrow.scale.setScalar(size);
    const lift = 1 + 0.3 * easeInOut(view.arrowFlash);
    const [r, g, b] = view.arrowColor;
    const [cr, cg, cb] = view.arrowCore;
    arrow.material.color.setRGB(r, g, b).lerp(this._arrowCore || (this._arrowCore = new THREE.Color()).setRGB(cr, cg, cb), 0.25 * e)
      .multiplyScalar(lift);
    arrow.material.linewidth = Math.min(width, 2) * 0.8;
    arrow.material.opacity = view.line.material.opacity * (0.8 + 0.2 * e) * view.arrowShown;
    arrow.visible = arrow.material.opacity > 0.002;
  }

  // The User's circle: dim like an inactive outline, easing to Pink 400 while
  // the User is selected. Same dash and width either way.
  styleUserRing(view, dimmed) {
    const f = easeInOut(this.userRingFade || 0);
    const material = view.line.material;
    material.color.copy(C.taupe600).lerp(C.pink400, f);
    material.opacity = (INACTIVE_EDGE + (0.7 + 0.15 * this.enhance - INACTIVE_EDGE) * f) * (dimmed ? 0.5 : 1) * (this.relayoutFade ?? 1);
    material.linewidth = HALO.width + 0.4 * this.enhance;
    view.core.visible = false;
  }

  // About every 3.5 s (1.6 s and brighter on a hovered trace row) a short
  // segment runs the length of the hop, start to end.
  syncPulse(view, focused, dimmed) {
    const pulse = view.pulse;
    if (!pulse) return;
    if (this.reducedMotion || dimmed || !view.path || (this.idlePulse ?? 1) <= 0.002) {
      pulse.visible = false;
      return;
    }
    const period = (focused ? 1.6 : 3.5) * (this.pulseSlow || 1);
    const travel = Math.min(period * 0.8, 0.6 + view.path.length * 0.07);
    const phase = ((this.time / 1000) / period + view.pulsePhase) % 1;
    const t = (phase * period) / travel;
    if (t > 1) {
      pulse.visible = false;
      return;
    }
    const e = this.enhance;
    // One solid, hard-edged segment: no falloff, no trail.
    const half = Math.min(0.2, 0.9 / view.path.length) * (1 + 0.6 * e);
    const head = t * (1 + 2 * half) - half;
    const from = clamp(head - half, 0, 1);
    const to = clamp(head + half, 0, 1);
    if (to - from < 0.004) {
      pulse.visible = false;
      return;
    }
    if (view.arrowSpot && from <= view.arrowSpot.t && to >= view.arrowSpot.t) view.arrowFlash = 1;
    this.setLinePositions(pulse, view.path.positions(to, from), false,
      this.fadeColors(this.routeEnds(view, "pulse", e), view.path.fractions(to, from)));
    pulse.material.opacity = ((focused ? 1 : 0.6) + (focused ? 0 : 0.4) * e) * (this.idlePulse ?? 1);
    pulse.material.linewidth = (focused ? 1.8 : 1.5) * (this.promoLines ? this.promoLines.active / 2 : 1); // Promo: 1.5px pulses
    pulse.visible = true;
  }

  syncLiveRoute() {
    const route = this.route;
    if (!route || route.from.id === route.to.id || route.progress >= 1 || this.traceHidden) {
      this.liveLine.visible = false;
      this.liveCore.visible = false;
      this.liveTrail.visible = false;
      this.liveHead.visible = false;
      return;
    }
    const path = this.routePath(route.from, route.to, FLOOR.live);
    const progress = Math.max(0.02, route.progress);
    const e = this.enhance;
    const tone = this.routeTones(route);
    // Memory hops fade Pink to Lavender along the whole hop, so the drawn
    // part takes the colours of the fractions it covers.
    const live = { route, tones: tone, color: tone.edge, pulseColor: tone.pulse };
    const fade = (part, until, from = 0) => {
      if (this.memoryEnd(route) === null) return null;
      const ends = this.routeEnds(live, part, e);
      return this.fadeColors(ends, path.fractions(until, from));
    };
    const tinted = (line, color, colors) => {
      line.material.vertexColors = Boolean(colors);
      line.material.color.copy(colors ? this._white || (this._white = new THREE.Color(1, 1, 1)) : color);
    };
    const lineColors = fade("line", progress);
    this.setLinePositions(this.liveLine, path.positions(progress), false, lineColors);
    tinted(this.liveLine, tone.edge, lineColors);
    this.liveLine.material.linewidth = this.promoLines?.active ?? 1.6 + 0.4 * e; // Promo: matches completed hops
    this.liveLine.visible = true;

    // Enhanced: bright core, 1px of solid edge left on each side.
    const positions = path.positions(progress);
    this.liveCore.visible = e > 0.02;
    if (this.liveCore.visible) {
      const colors = fade("core", progress);
      this.setLinePositions(this.liveCore, positions, false, colors);
      tinted(this.liveCore, tone.core, colors);
      this.liveCore.material.linewidth = this.promoLines?.core ?? 0.8;
      this.liveCore.material.opacity = e * (this.promoLines?.glow ?? 1);
    }

    // A short, sharp-edged segment behind the head (Enhanced only).
    const trailFrom = Math.max(0, progress - Math.min(0.3, 2.6 / path.length));
    this.liveTrail.visible = e > 0.02;
    if (this.liveTrail.visible) {
      const colors = fade("pulse", progress, trailFrom);
      this.setLinePositions(this.liveTrail, path.positions(progress, trailFrom), false, colors);
      tinted(this.liveTrail, tone.pulse, colors);
      this.liveTrail.material.linewidth = this.promoLines ? this.promoLines.active : 1.5;
      this.liveTrail.material.opacity = e * (this.promoLines?.glow ?? 1);
    }

    this.liveHead.position.copy(path.at(progress));
    const head = this.memoryEnd(route) === null
      ? (route.error ? C.coral : C.pink200)
      : this.fadeColors(this.routeEnds(live, "pulse", 0), [progress]);
    if (Array.isArray(head)) this.liveHeadDot.material.color.setRGB(head[0], head[1], head[2]);
    else this.liveHeadDot.material.color.copy(head);
    this.liveHead.visible = true;
  }

  syncRings() {
    // Each marker is the node's own footprint, `margin` outside the shape.
    const show = (ring, node, margin, opacity) => {
      if (!node) {
        ring.visible = false;
        return;
      }
      const key = `${node.kind}:${margin}`;
      if (ring.userData.key !== key) {
        ring.userData.key = key;
        this.setLinePositions(ring, this.footprint(node.kind, margin), true);
      }
      const view = this.nodeViews.get(node.id);
      const position = view ? view.group.position : new THREE.Vector3(node.x, node.elev || 0, node.y);
      ring.position.set(position.x, FLOOR.route, position.z);
      const scale = view ? view.group.scale.x : 1;
      ring.scale.setScalar(scale);
      // Dashes stay the same world size however the shape is scaled.
      ring.material.dashScale = scale;
      // Follow the LLM / User spin so the outline stays under the shape.
      ring.rotation.y = view ? view.bodies[0].rotation.y : 0;
      ring.material.opacity = opacity;
      ring.visible = true;
    };

    // Iteration 20: one dashed ring, only under the clicked node. Active and
    // controlled skills no longer get floor rings.
    this.controlRing.visible = false;
    this.activeSkillRing.visible = false;
    let selected = this.nodes.get(this.selectedNodeId) || null;
    // About 150ms fade in and out.
    const now = performance.now();
    const dt = Math.min(0.1, (now - (this.ringClock || now)) / 1000);
    this.ringClock = now;
    const step = this.reducedMotion ? 1 : dt / 0.15;
    // Iteration 21: the User keeps its own dashed circle (its self-hop) as its
    // one ring; selection brightens that circle instead (see syncRoutes).
    const user = selected?.kind === "terminal";
    this.userRingFade = clamp((this.userRingFade || 0) + (user ? step : -step), 0, 1);
    if (user) selected = null;
    if (selected) this.ringNode = selected;
    this.ringFade = clamp((this.ringFade || 0) + (selected ? step : -step), 0, 1);
    if (selected && this.ringShown !== selected.id) {
      // Another node: start its ring from nothing.
      this.ringFade = this.ringShown ? Math.min(this.ringFade, step) : this.ringFade;
      this.ringShown = selected.id;
    }
    if (!selected && this.ringFade === 0) this.ringShown = null;
    const node = this.ringFade > 0 ? this.ringNode : null;
    const accent = accentOf(node);
    const e = this.enhance;
    show(this.visitRing, node, 0.3, (0.55 + 0.15 * e) * this.ringFade);
    this.visitRing.material.color.copy(accent ? C[accent] : C.pink400);
    this.visitRing.material.linewidth = HALO.width + 0.4 * e;
  }

  // --------------------------------------------------------------- loop

  loop(now) {
    // recording.js owns `time` while it renders frames on its own timeline.
    if (this.recording) {
      requestAnimationFrame(this.loop);
      return;
    }
    const dt = Math.min(0.05, (now - (this.time || now)) / 1000);
    this.time = now;
    // Promo: the page places the camera and scrubs the turn before each frame.
    if (this.gl) {
      // Promo: onFrame returns false to hold the last frame (nothing moves).
      const hold = this.onFrame?.(now, dt) === false;
      if (!hold) this.renderFrame(now, dt);
    }
    requestAnimationFrame(this.loop);
  }

  // Promo: cap the canvas device pixel ratio (2 on desktop and mobile).
  setMaxPixelRatio(max) {
    if (!this.gl) return;
    const ratio = Math.min(window.devicePixelRatio || 1, max);
    if (Math.abs(ratio - this.gl.getPixelRatio()) < 1e-3) return;
    this.gl.setPixelRatio(ratio);
    this.finalComposer?.setPixelRatio?.(ratio);
    this.resize();
  }

  // Keep the orbit target over the topology (plus a margin) and the camera
  // within the zoom-out cap, so the orchestrator never leaves the view.
  clampView() {
    const target = this.controls.target;
    if (this.panBounds) {
      const shift = new THREE.Vector3(
        clamp(target.x, this.panBounds.min.x, this.panBounds.max.x) - target.x,
        0,
        clamp(target.z, this.panBounds.min.z, this.panBounds.max.z) - target.z,
      );
      if (shift.lengthSq() > 0) {
        target.add(shift);
        this.camera.position.add(shift);
      }
    }
    const offset = this.camera.position.clone().sub(target);
    if (offset.length() > this.controls.maxDistance + 1e-3) {
      this.camera.position.copy(target).addScaledVector(offset.normalize(), this.controls.maxDistance);
    }
  }

  renderFrame(now, dt) {
    const enhanceGoal = this.viewMode === "enhanced" ? 1 : 0;
    this.enhance += (enhanceGoal - this.enhance) * (1 - Math.exp(-dt * VIEW_EASE));
    if (Math.abs(enhanceGoal - this.enhance) < 0.002) this.enhance = enhanceGoal;
    this.floorMaterial.uniforms.opacity.value = 0.9 * (1 - 0.55 * this.enhance);
    this.syncHeroFloor();
    this.updateNodeLayout();

    const settling = this.syncNodes(dt);
    const layoutMoved = settling || this.layoutSettling > 0;
    this.layoutSettling = settling ? 2 : Math.max(0, this.layoutSettling - 1);
    this.syncEdges(false);
    this.syncZones();
    this.arrowClockDt = dt;
    this.syncRoutes(layoutMoved);
    this.syncLiveRoute();
    this.syncRings();
    this.syncEndMarks();

    if (this.recording) {
      // recording.js places the camera and draws labels into the frame itself.
      this.renderScene();
      return;
    }

    if (this.cardDirty && !this.isAnimating) {
      this.cardDirty = false;
      if (!this.viewUserAdjusted) this.needsFit = true;
      else this.updateZoomLimit();
    }
    if (this.needsFit && this.width > 40) {
      this.needsFit = false;
      const pose = this.computeFitPose();
      if (pose) {
        this.updateZoomLimit(pose);
        this.tweenCamera(pose, this.hasFitted ? 1100 : 0);
        this.hasFitted = true;
      }
    }

    this.stepTween(now);
    if (!this.cameraTween) {
      this.controls.update();
      this.clampView();
    }
    // Keep the fog band around whatever distance the camera sits at.
    const viewDistance = this.camera.position.distanceTo(this.controls.target);
    this.scene.fog.near = viewDistance * 1.05;
    this.scene.fog.far = viewDistance * 2.0;

    this.renderScene();
    this.labels.render(this.scene, this.camera);
    // Captions pick their anchor once per zone layout, never during orbit.
    if (this.zoneCaptionsDirty && !this.layoutSettling && !this.cameraTween) {
      this.zoneCaptionsDirty = false;
      this.resolveZoneLabels();
    }
    if ((this.frameCount = (this.frameCount || 0) + 1) % 10 === 0) {
      this.resolveNodeLabels();
    }
  }

  // ------------------------------------------------------------ promo

  // Promo: routes every hop of the scripted turn once and freezes that
  // layout. Hops are [fromId, toId] pairs of existing node ids. The camera
  // is owned by the page from here on.
  prepareScrub(hops) {
    this.scrubbing = true;
    this.viewUserAdjusted = true;
    this.needsFit = false;
    if (this.controls) {
      this.controls.enabled = false;
      this.controls.enableDamping = false;
      this.controls.maxDistance = MAX_DISTANCE;
      this.controls.minDistance = 1;
    }
    const pairs = new Set();
    this.freezeTurnLayout(hops.filter(([a, b]) => !pairs.has(`${a}>${b}`) && pairs.add(`${a}>${b}`)));
    this.scrubRoutes = hops.map(([fromId, toId], index) => ({
      from: this.nodes.get(fromId),
      to: this.nodes.get(toId),
      error: false,
      order: index + 1,
    }));
    this.scrubCount = -1;
    this.scrub(0);
  }

  // Promo: `t` counts hops, so 2.4 means two hops drawn and the third 40%
  // along. Exactly reversible: state depends on `t` alone.
  // `from` is the first hop of the current exchange: earlier hops are
  // cleared back to the inactive look.
  scrub(t, from = 0) {
    const routes = this.scrubRoutes || [];
    const at = clamp(t, 0, routes.length);
    const count = Math.floor(at);
    const fraction = at - count;
    if (count !== this.scrubCount || from !== this.scrubFrom) {
      this.scrubFrom = from;
      // A pair drawn again (a second message, a second check) reuses the
      // line already there; only its live head runs over it again.
      const seen = new Set();
      this.persistentRoutes = routes.slice(from, Math.max(from, count)).filter((route) => {
        const key = `${route.from.id}>${route.to.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      this.scrubCount = count;
    }
    const visited = new Set();
    routes.slice(from, Math.max(from, count)).forEach((route) => {
      visited.add(route.from.id);
      visited.add(route.to.id);
    });
    const live = count >= from && count < routes.length && fraction > 0.001 ? routes[count] : null;
    if (live) {
      visited.add(live.from.id);
      if (fraction > 0.97) visited.add(live.to.id);
      this.route = { from: live.from, to: live.to, progress: fraction, error: false, proposal: false };
    } else {
      this.route = null;
    }
    this.visitedNodes = visited;
    this.activeNode = null;
  }

  // Promo: a pose looking at the given nodes along the isometric angle,
  // turned `yaw` radians about the vertical.
  poseFor(ids, { distance = 18, yaw = 0, offX = 0, offY = 0 } = {}) {
    const target = new THREE.Vector3();
    let count = 0;
    for (const id of ids) {
      const node = this.nodes.get(id);
      if (!node) continue;
      target.add(new THREE.Vector3(node.x, (node.elev || 0) + shapeOf(node).anchor * 0.6, node.y));
      count += 1;
    }
    target.divideScalar(Math.max(1, count));
    const direction = ISO_DIRECTION.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    return { position: target.clone().addScaledVector(direction, distance), target, offX, offY };
  }

  // Promo: fit the given nodes into a screen rectangle at the isometric
  // angle. `fill` is the share of the rectangle's width the nodes take.
  // `avoid` rectangles (screen px) must stay clear of every node: the fit
  // shifts left, then down, then zooms out until they do. `alignTop` puts
  // the top of the nodes at that y instead of centring vertically.
  // `elevation` (radians) tilts the view steeper than the default 30°.
  fitPose(ids, rect, { fill = 0.7, fillY = 0.85, yaw = 0, avoid = [], alignTop = null, anchorX = 0.5, elevation = null, widthPx = null, clampDistance = null, hops = [] } = {}) {
    if (!this.gl || !this.width) return null;
    const points = [];
    for (const id of ids) {
      const node = this.nodes.get(id);
      if (!node) continue;
      const shape = shapeOf(node);
      const elev = node.elev || 0;
      const r = shape.radius;
      points.push(
        new THREE.Vector3(node.x - r, elev, node.y - r),
        new THREE.Vector3(node.x + r, elev, node.y + r),
        new THREE.Vector3(node.x - r, elev, node.y + r),
        new THREE.Vector3(node.x + r, elev, node.y - r),
        new THREE.Vector3(node.x, elev + shape.label + 0.9, node.y),
      );
    }
    // Promo: `hops` ([from, to] pairs) adds their routed floor paths, so a
    // lane that detours around a zone is framed too, not only its ends.
    for (const [a, b] of hops) {
      const from = this.nodes.get(a);
      const to = this.nodes.get(b);
      if (from && to && from.id !== to.id) points.push(...this.routePath(from, to).points.map((p) => p.clone()));
    }
    if (!points.length) return null;
    const target = new THREE.Vector3();
    const lo = points[0].clone();
    const hi = points[0].clone();
    for (const p of points) { lo.min(p); hi.max(p); }
    target.addVectors(lo, hi).multiplyScalar(0.5);
    const direction = (elevation == null
      ? ISO_DIRECTION.clone()
      : new THREE.Vector3(Math.cos(elevation) / Math.SQRT2, Math.sin(elevation), Math.cos(elevation) / Math.SQRT2).normalize()
    ).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const cam = this.camera.clone();
    cam.clearViewOffset();
    const project = (d) => {
      cam.position.copy(target).addScaledVector(direction, d);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, pts: [] };
      const v = new THREE.Vector3();
      for (const p of points) {
        v.copy(p).project(cam);
        const x = ((v.x + 1) / 2) * this.width;
        const y = ((1 - v.y) / 2) * this.height;
        box.pts.push([x, y]);
        box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
        box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
      }
      return box;
    };
    let d = 40;
    for (let i = 0; i < 4; i += 1) {
      const box = project(d);
      // Promo: `widthPx` fits the nodes to a fixed pixel width (hero/CTA).
      const sx = (box.x1 - box.x0) / (widthPx ?? fill * rect.w);
      const sy = (box.y1 - box.y0) / (fillY * rect.h);
      d = THREE.MathUtils.clamp(d * Math.max(sx, sy, 0.05), 6, 400);
    }
    // Promo: hero / CTA keep the camera distance within [min, max].
    if (clampDistance) d = THREE.MathUtils.clamp(d, clampDistance[0], clampDistance[1]);
    let box, shiftX, shiftY;
    const place = () => {
      box = project(d);
      const w = box.x1 - box.x0;
      shiftX = rect.x + rect.w * anchorX - (box.x0 + w / 2);
      shiftY = alignTop != null ? alignTop - box.y0 : rect.y + rect.h / 2 - (box.y0 + box.y1) / 2;
    };
    const hits = (dx, dy) => avoid.some((a) => box.pts.some(([x, y]) => x + dx > a.x0 && x + dx < a.x1 && y + dy > a.y0 && y + dy < a.y1));
    place();
    for (let tries = 0; tries < 12 && hits(shiftX, shiftY); tries += 1) {
      // Shift left within the stage, then down, then zoom out.
      const minLeft = rect.x - box.x0;
      let moved = false;
      for (let dx = shiftX; dx >= minLeft; dx -= 8) if (!hits(dx, shiftY)) { shiftX = dx; moved = true; break; }
      if (moved) break;
      const maxDown = rect.y + rect.h - box.y1;
      for (let dy = shiftY; dy <= maxDown; dy += 8) if (!hits(shiftX, dy)) { shiftY = dy; moved = true; break; }
      if (moved) break;
      d *= 1.08;
      place();
    }
    return {
      position: target.clone().addScaledVector(direction, d),
      target,
      offX: -shiftX,
      offY: -shiftY,
    };
  }

  // Promo: the whole topology fitted into the page's free area.
  overviewPose({ zoom = 1, yaw = 0 } = {}) {
    const pose = this.computeFitPose();
    this.panBounds = null;
    if (!pose) return null;
    const offset = pose.position.clone().sub(pose.target).multiplyScalar(zoom)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    pose.position.copy(pose.target).add(offset);
    return pose;
  }

  // Promo: blends between two poses (t already eased) and holds the camera.
  setPose(from, to, t = 1) {
    if (!this.gl || !to) return;
    this.cameraTween = null;
    const a = from || to;
    const position = a.position.clone().lerp(to.position, t);
    const target = a.target.clone().lerp(to.target, t);
    // Keep the distance blend smooth when the direction turns.
    const da = a.position.distanceTo(a.target);
    const db = to.position.distanceTo(to.target);
    const dir = position.clone().sub(target).normalize();
    position.copy(target).addScaledVector(dir, THREE.MathUtils.lerp(da, db, t));
    this.applyPose({
      position,
      target,
      offX: THREE.MathUtils.lerp(a.offX, to.offX, t),
      offY: THREE.MathUtils.lerp(a.offY, to.offY, t),
    });
  }

  // Promo: a world point in CSS pixels over the canvas, or null behind.
  screenAt(x, y, z) {
    const point = (this._screen || (this._screen = new THREE.Vector3())).set(x, y, z).project(this.camera);
    if (point.z > 1) return null;
    return { x: ((point.x + 1) / 2) * this.width, y: ((1 - point.y) / 2) * this.height };
  }

  // Promo: the frozen floor path of a hop, as screen points.
  screenPath(fromId, toId) {
    const from = this.nodes.get(fromId);
    const to = this.nodes.get(toId);
    if (!from || !to || !this.gl) return [];
    const positions = this.routePath(from, to).positions();
    const points = [];
    for (let i = 0; i < positions.length; i += 3) {
      const p = this.screenAt(positions[i], positions[i + 1], positions[i + 2]);
      if (p) points.push(p);
    }
    return points;
  }

  // Promo (Iteration 17): the hero's floor uniforms, from `promoHero`
  // ({ origin: {x, z}, reveal, soft, ring: {r, w, a} }) and `hoverLight`.
  syncHeroFloor() {
    const u = this.floorMaterial.uniforms;
    const h = this.promoHero;
    if (h) {
      u.origin.value.set(h.origin.x, h.origin.z);
      u.reveal.value.set(h.reveal ?? 1e6, h.soft || 1);
      u.ring.value.set(h.ring?.r || 0, h.ring?.w || 1, h.ring?.a || 0);
    } else {
      u.reveal.value.set(1e6, 1);
      u.ring.value.set(0, 1, 0);
    }
    const light = this.hoverLight;
    const ratio = this.pixelRatio();
    if (light && light.amount > 0.002) u.hover.value.set(light.x * ratio, (this.height - light.y) * ratio, light.r * ratio, light.amount);
    else u.hover.value.w = 0;
  }

  // Promo (Iteration 17): 0..1 for a floor point during the hero assembly:
  // the radius (`promoHero.reveal`, world units) grows out of the
  // Orchestrator; things fade in over `soft` units as it passes them.
  heroReveal(x, z) {
    const h = this.promoHero;
    if (!h || !(h.reveal < 1e5)) return 1;
    const t = (h.reveal - Math.hypot(x - h.origin.x, z - h.origin.z)) / (h.soft || 1);
    return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  }

  // Promo: 0..1 hover light at a world point, from the cursor in screen
  // space (soft falloff over `hoverLight.r` pixels).
  hoverFactor(x, y, z) {
    const h = this.hoverLight;
    if (!h || !h.amount || !this.gl) return 0;
    const p = this._hoverPoint.set(x, y, z).project(this.camera);
    if (p.z > 1) return 0;
    const dx = ((p.x + 1) / 2) * this.width - h.x;
    const dy = ((1 - p.y) / 2) * this.height - h.y;
    const d = Math.hypot(dx, dy) / h.r;
    if (d >= 1) return 0;
    const f = 1 - d;
    return f * f * (3 - 2 * f) * h.amount;
  }

  // Promo: run `fn` with the camera at `pose` (for measuring a framing
  // before the camera gets there), then put the camera back.
  withPose(pose, fn) {
    if (!this.gl || !pose) return fn();
    const saved = {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
      offX: this.viewOffset?.x || 0,
      offY: this.viewOffset?.y || 0,
    };
    this.applyPose({ position: pose.position, target: pose.target, offX: pose.offX || 0, offY: pose.offY || 0 });
    this.camera.updateMatrixWorld();
    try {
      return fn();
    } finally {
      this.applyPose(saved);
      this.camera.updateMatrixWorld();
    }
  }

  // Promo: a node's screen box (footprint plus its label above), CSS px.
  screenBoxOf(id) {
    const node = this.nodes.get(id);
    if (!node || !this.gl) return null;
    const shape = shapeOf(node);
    const elev = node.elev || 0;
    const r = shape.radius;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (x, y) => { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); };
    for (const [dx, dz] of [[-r, -r], [r, r], [-r, r], [r, -r]]) {
      const p = this.screenAt(node.x + dx, elev, node.y + dz);
      if (p) add(p.x, p.y);
    }
    const anchor = this.screenAt(node.x, elev + shape.label, node.y);
    if (anchor) {
      const element = this.nodeViews.get(id)?.element;
      const w = element?.offsetWidth || 80;
      const h = element?.offsetHeight || 18;
      add(anchor.x - w / 2, anchor.y - h - 16);
      add(anchor.x + w / 2, anchor.y);
    }
    return Number.isFinite(box.x0) ? box : null;
  }

  // Promo (Iteration 16): a node's screen box without its label: the
  // footprint corners plus the top of the body, CSS px.
  screenFootprintOf(id) {
    const node = this.nodes.get(id);
    if (!node || !this.gl) return null;
    const shape = shapeOf(node);
    const elev = node.elev || 0;
    const r = shape.radius;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (p) => { if (!p) return; box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x); box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y); };
    for (const [dx, dz] of [[-r, -r], [r, r], [-r, r], [r, -r]]) add(this.screenAt(node.x + dx, elev, node.y + dz));
    add(this.screenAt(node.x, elev + shape.label * 0.85, node.y));
    return Number.isFinite(box.x0) ? box : null;
  }

  // Promo (Iteration 23): a node's top face (its four top corners), CSS px;
  // `front` is its lowest (nearest) corner, where the front faces begin.
  screenTopOf(id) {
    const node = this.nodes.get(id);
    if (!node || !this.gl) return null;
    const shape = shapeOf(node);
    const elev = node.elev || 0;
    const r = node.kind === "engine" ? 1.7 : shape.radius;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, front: null };
    for (const [dx, dz] of [[-r, -r], [r, r], [-r, r], [r, -r]]) {
      const p = this.screenAt(node.x + dx, elev + shape.anchor, node.y + dz);
      if (!p) continue;
      box.x0 = Math.min(box.x0, p.x); box.x1 = Math.max(box.x1, p.x); box.y0 = Math.min(box.y0, p.y); box.y1 = Math.max(box.y1, p.y);
      if (!box.front || p.y > box.front.y) box.front = { x: p.x, y: p.y };
    }
    return Number.isFinite(box.x0) ? box : null;
  }

  // Promo (Iteration 22): a node's body centre (halfway up its height) in
  // CSS px, for centring the hero's Orchestrator on the page.
  screenCentreOf(id) {
    const node = this.nodes.get(id);
    if (!node || !this.gl) return null;
    return this.screenAt(node.x, (node.elev || 0) + shapeOf(node).label * 0.5, node.y);
  }

  // Promo: a node's anchor in CSS pixels over the canvas, or null.
  screenOf(id) {
    const node = this.nodes.get(id);
    if (!node || !this.gl) return null;
    const point = new THREE.Vector3(node.x, (node.elev || 0) + shapeOf(node).label, node.y).project(this.camera);
    if (point.z > 1) return null;
    return { x: ((point.x + 1) / 2) * this.width, y: ((1 - point.y) / 2) * this.height };
  }
}

// Embed: exported for promo.js instead of set on window.
export { OrchestratorGrid3D };
