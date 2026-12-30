// Chapter player for the promo. Scroll, keys, swipe and the progress bar move
// between chapters, one chapter per gesture; each chapter then plays its own
// timed animation (story.js) of Grid hops, bubbles, tags and cards. Every
// visual is a function of (chapter, chapter time), so fast-forward, replay
// and arriving at a chapter's end state are just different chapter times.
import * as THREE from "./vendor/three/three.module.js";
import { OrchestratorGrid3D } from "./visualizer.js";
import { gsap, SplitText, Flip, CustomEase } from "./gsap.js";
import { mount } from "./markup.js";
import { createContactForm } from "./contact-form.js";
import { createVideoPopup } from "./video-popup.js";

const STORY = window.PROMO_STORY;
const { sections, T } = STORY;
const CONFIG = window.ORCHESTRATOR_PAGE_CONFIG || {};

// Embed: everything lives inside one container element (config `mount`,
// default #orchestrator-page). promo.css scopes every rule to
// #orchestrator-page, so the container must carry that id. The only things
// set outside it are listed in HANDOFF.md ("What the page changes outside
// the container"): a scroll lock class on <html>, window listeners for
// chapter navigation, and the URL hash.
const appRoot = document.querySelector(CONFIG.mount || "#orchestrator-page");
if (!appRoot) throw new Error(`[orchestrator-page] mount element ${CONFIG.mount || "#orchestrator-page"} not found`);
if (appRoot.id !== "orchestrator-page") console.warn("[orchestrator-page] the mount element needs id=\"orchestrator-page\"; promo.css is scoped to it.");
mount(appRoot);
appRoot.classList.add("is-booting");
// Full-screen chapter navigation: the host document must not scroll
// underneath (wheel, keys and swipes move chapters instead).
document.documentElement.classList.add("orchestrator-page-lock");
const $ = (selector) => appRoot.querySelector(selector);

// Analytics hook (HANDOFF.md, "Analytics"): config `onEvent(detail)` and a
// bubbling "orchestrator-page:event" CustomEvent on the container.
function trackEvent(name, detail = {}) {
  const payload = { name, ...detail };
  try { CONFIG.onEvent?.(payload); } catch (error) { console.error("[orchestrator-page] onEvent", error); }
  appRoot.dispatchEvent(new CustomEvent("orchestrator-page:event", { detail: payload, bubbles: true }));
}
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

// Motion system: GSAP drives every animation. The three curves are defined
// once as CSS variables in promo.css (:root) and registered here as GSAP
// CustomEases of the same names ("ease-out", "ease-in-out", "ease-in"), so
// GSAP timelines and the CSS hover states move the same way.
gsap.registerPlugin(SplitText, Flip, CustomEase);
gsap.defaults({ overwrite: "auto" });
const rootStyle = getComputedStyle(appRoot);
const cssVar = (name, fallback) => rootStyle.getPropertyValue(name).trim() || fallback;
const ms = (name, fallback) => parseFloat(cssVar(name, `${fallback}ms`)) || fallback;
const EASE_CSS = {
  out: cssVar("--ease-out", "cubic-bezier(0.22, 1, 0.36, 1)"),
  inOut: cssVar("--ease-in-out", "cubic-bezier(0.65, 0, 0.35, 1)"),
  in: cssVar("--ease-in", "cubic-bezier(0.55, 0, 1, 0.45)"),
};
const bezierOf = (css) => css.match(/-?[\d.]+/g).join(",");
CustomEase.create("ease-out", bezierOf(EASE_CSS.out)); // things appearing
CustomEase.create("ease-in-out", bezierOf(EASE_CSS.inOut)); // things moving
CustomEase.create("ease-in", bezierOf(EASE_CSS.in)); // only things leaving
const easeOut = gsap.parseEase("ease-out");
const ease = gsap.parseEase("ease-in-out");
const easeIn = gsap.parseEase("ease-in");
const easeLine = ease;
const DUR = {
  ui: ms("--dur-ui", 200),
  item: ms("--dur-item", 450),
  chapter: ms("--dur-chapter", 700),
  morph: ms("--dur-morph", 900),
  stagger: ms("--stagger", 60),
};
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// The layout switch: below 768px the page uses the mobile layout (its own
// CSS block, `@media (max-width: 767px)`, and the `mobile` branches here);
// 768 to 899px the tablet layout (Iteration 17: `@media (min-width: 768px)
// and (max-width: 899px)`, the mobile structure with tablet values: the
// conversation top right, the Grid between it and the copy, the copy above
// the bottom row, but the full desktop header, desktop labels and the chapter
// popover); 900 and up desktop. Story, timelines, the conversation list,
// routing and copy are shared; the layouts only change positions, sizes,
// framing and which overlays show.
//
// Iteration 21: a short landscape screen (a phone held sideways: landscape
// and at most 500px tall) is never stacked. It takes the desktop structure
// (copy left, conversation right, the bottom row on one line) with compact
// values (dims, `short`), whatever its width; the mobile and tablet queries
// (here and in promo.css) leave it out.
const SHORT_QUERY = "(orientation: landscape) and (max-height: 500px)";
const shortQuery = window.matchMedia(SHORT_QUERY);
const mobileQuery = window.matchMedia("(max-width: 767px) and (orientation: portrait), (max-width: 767px) and (min-height: 501px)");
const tabletQuery = window.matchMedia("(min-width: 768px) and (max-width: 899px) and (orientation: portrait), (min-width: 768px) and (max-width: 899px) and (min-height: 501px)");
const currentLayout = () => (mobileQuery.matches ? "mobile" : tabletQuery.matches ? "tablet" : "desktop");
let layoutMode = currentLayout();
const isMobile = () => layoutMode === "mobile";
const isTablet = () => layoutMode === "tablet";
const isShort = () => layoutMode === "desktop" && shortQuery.matches;
// The mobile structure (stacked: conversation, Grid, copy), mobile or tablet.
const isStacked = () => layoutMode !== "desktop";
const touchQuery = window.matchMedia("(hover: none), (pointer: coarse)");
// Reduced motion (kept current by gsap.matchMedia below): end states only.
// `?motion=reduce` forces it, for testing.
const FORCE_REDUCED = new URLSearchParams(location.search).get("motion") === "reduce";
const motion = { reduced: FORCE_REDUCED || reducedMotion.matches };
// GSAP seconds from a ms duration; 0 under reduced motion.
const sec = (value) => (motion.reduced ? 0 : value / 1000);

// Timings (ms).
const FADE_IN = DUR.item; // tags, chips, cards: fade + rise
const FADE_OUT = DUR.ui;
const RISE = 12;
const FFWD = 300; // fast-forward to the chapter's end state
const STAGE_PAD = 24; // clear stage: padding around occupied UI
const TILT_SLACK = 24; // extra room around the column: mouse tilt (±14px pan) and framing drift (~12px)
const DEBUG_STAGE = new URLSearchParams(location.search).get("debug") === "stage";
const SETTLE = 400; // wheel stays locked this long after a transition
const WHEEL_STEP = 60;
const SWIPE_STEP = 50;

const ineligibleIds = [...new Set(sections.flatMap((s) => s.ineligible || []))];

// ------------------------------------------------------------ layout

// Fluid from 1440 to 2560 through the Figma 1920 values, fixed above 2560;
// scaled down below 1440. Set as CSS variables and used by the camera.
function dims() {
  const w = window.innerWidth;
  if (layoutMode === "desktop" && shortQuery.matches) return shortDims(w, window.innerHeight);
  const f = (a, b, c) => (w <= 1440 ? a : w <= 1920 ? lerp(a, b, (w - 1440) / 480) : lerp(b, c, clamp((w - 1920) / 640, 0, 1)));
  const below = clamp(w / 1440, 0.62, 1);
  const sub = (value, min) => (w < 1440 ? Math.max(min, value * below) : value);
  return {
    margin: w < 1440 ? Math.max(24, 56 * below) : f(56, 80, 96),
    heroSize: sub(f(84, 88, 96), 48),
    heroLh: sub(f(92, 96, 104), 54),
    heroSub: sub(f(17, 18, 20), 16),
    heroSubLh: sub(f(24, 25.5, 28), 22), // body 17/24 at 1440 → 20/28 at 2560
    heroSubW: sub(f(630, 720, 800), 320), // two lines at 1440 (Figma "Hero")
    ctaSubW: sub(f(551, 630, 700), 320), // CTA body, breaks after its second sentence
    hint: f(32, 36, 40), // scroll cue arrow
    h2: sub(f(50, 56, 64), 34),
    h2Lh: sub(f(54, 60, 68), 38),
    body: sub(f(17, 18, 20), 16),
    bodyLh: sub(f(24, 25.5, 28), 22),
    bodyW: sub(f(430, 500, 560), 300),
    copy: sub(f(470, 540, 600), 300),
    ui: f(13, 14, 15),
    uiLh: f(18, 20, 21),
    bubble: f(14, 15, 16),
    bubbleLh: f(21, 22, 24),
    bubbleW: f(290, 310, 334),
    tag: f(12, 12.5, 13),
    nodeLabel: f(11, 11.5, 12),
    progress: f(12, 13, 14),
    progressLh: f(16, 17, 18),
    pill: f(44, 46, 50),
    play: f(28, 29, 32),
    back: f(34, 36, 38),
    conv: w < 1440 ? Math.max(320, 340 * below) : f(340, 400, 440),
    s: f(1, 1.07, 1.15),
    header: w < 1440 ? Math.max(80, 92 * below) : f(92, 100, 106),
    bottom: w < 1440 ? Math.max(32, 48 * below) : f(48, 56, 64),
  };
}
// Short landscape (Iteration 21): compact values from 360 to 500px tall.
// 16px margins plus the side safe areas (notch); headline 40/44 in the hero,
// subtitle 14/20 (at most 560px); chapter copy at about a third of the width.
function shortDims(w, h) {
  const k = clamp((h - 360) / 140, 0, 1);
  const style = getComputedStyle(appRoot);
  const safe = Math.max(parseFloat(style.getPropertyValue("--op-safe-left")) || 0, parseFloat(style.getPropertyValue("--op-safe-right")) || 0);
  const safeBottom = parseFloat(style.getPropertyValue("--op-safe-bottom")) || 0;
  const copy = clamp(w * 0.34, 226, 340);
  const conv = clamp(w * 0.3, 200, 290);
  return {
    margin: 16 + safe,
    heroSize: 40,
    heroLh: 44,
    heroSub: 14,
    heroSubLh: 20,
    heroSubW: Math.min(560, w - 2 * (16 + safe)),
    ctaSubW: Math.min(520, w - 2 * (16 + safe)),
    hint: 24,
    h2: lerp(24, 30, k),
    h2Lh: lerp(28, 34, k),
    body: 14,
    bodyLh: 20,
    bodyW: copy,
    copy,
    ui: 12,
    uiLh: 16,
    bubble: 12.5,
    bubbleLh: 18,
    bubbleW: Math.min(210, conv - 10),
    tag: 11,
    nodeLabel: 10,
    progress: 11,
    progressLh: 14,
    pill: 34,
    play: 22,
    back: 30,
    conv,
    s: 0.75,
    header: 60,
    bottom: 16 + safeBottom,
    short: true,
  };
}
const CSS_VARS = {
  margin: "--margin", heroSize: "--hero-size", heroLh: "--hero-lh", heroSub: "--hero-sub", heroSubLh: "--hero-sub-lh",
  heroSubW: "--hero-sub-w", ctaSubW: "--cta-sub-w", hint: "--hint", h2: "--h2", h2Lh: "--h2-lh", body: "--body", bodyLh: "--body-lh", bodyW: "--body-w",
  copy: "--copy", ui: "--ui", uiLh: "--ui-lh", bubble: "--bubble", bubbleLh: "--bubble-lh", bubbleW: "--bubble-w",
  tag: "--tag", nodeLabel: "--node-label", progress: "--progress", progressLh: "--progress-lh", pill: "--pill",
  play: "--play", back: "--back", conv: "--conv", header: "--header", bottom: "--bottom",
};
let D = dims();
function metrics() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (isMobile()) {
    // Mobile: 20px margins, the conversation from 72px (plus the notch), the
    // bottom row's top as measured.
    const row = $(".bottom-row")?.getBoundingClientRect();
    const safeTop = parseFloat(getComputedStyle(appRoot).getPropertyValue("--op-safe-top")) || 0;
    return {
      ...D, width, height, mobile: true, tablet: false, margin: 20, copy: width - 40, conv: width - 40,
      header: 72 + safeTop, bottom: row && row.height ? height - row.top : 61,
    };
  }
  if (isTablet()) {
    // Tablet ("Tablet · 834 portrait"): 32px margins, the full 92px header,
    // copy 600px above the bottom row, the conversation column 360px.
    const row = $(".bottom-row")?.getBoundingClientRect();
    return {
      ...D, width, height, mobile: false, tablet: true, margin: 32, copy: Math.min(600, width - 64), conv: 360,
      header: 92, bottom: row && row.height ? height - row.top : 74,
    };
  }
  return {
    ...D,
    width,
    height,
    mobile: false,
    tablet: false,
    bottom: D.bottom + 40, // the bottom row's own height
  };
}

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
// A "\n" in body copy is a line break that only applies above 768px wide.
// SplitText treats any <br> as a forced break (even a hidden one), so the
// body is rebuilt for the current width before every split.
const WIDE_BREAK = window.matchMedia("(min-width: 769px)");
function fillBody(node, text) {
  node.textContent = "";
  text.split("\n").forEach((part, i) => {
    if (i) node.append(WIDE_BREAK.matches ? el("br", "br-wide") : document.createTextNode(" "));
    node.append(document.createTextNode(part));
  });
}
// "*word*" marks the one serif italic accent of a headline.
function headline(tag, text) {
  const node = el(tag, "headline");
  text.split(/(\*[^*]+\*)/).forEach((part) => {
    if (part.startsWith("*")) node.append(el("em", "", part.slice(1, -1)));
    else if (part) node.append(document.createTextNode(part));
  });
  return node;
}

$("#op-header-docs").href = STORY.DOCS_URL;
$(".brand").href = STORY.HOME_URL; // Iteration 18: the logo links to rasa.com
$("#op-header-se").href = STORY.SE_URL;
Object.assign($("#op-header-docs").dataset, { cta: "docs", ctaPlacement: "header" });
Object.assign($("#op-header-se").dataset, { cta: "solutions_engineer", ctaPlacement: "header" });

// Analytics: one delegated listener for every CTA link (data-cta), the
// walkthrough pill and link words in replies. See HANDOFF.md.
appRoot.addEventListener("click", (event) => {
  const link = event.target.closest?.("a");
  if (!link || !appRoot.contains(link)) return;
  if (link.dataset.cta) {
    trackEvent("cta_click", { cta: link.dataset.cta, placement: link.dataset.ctaPlacement, href: link.getAttribute("href") });
  } else if (link.id === "op-pill" && link.dataset.mode === "watch") {
    trackEvent("cta_click", { cta: "walkthrough_video", placement: "hero", href: link.getAttribute("href") });
  } else if (link.closest(".conversation")) {
    trackEvent("reply_link_click", { chapter: sections[current]?.id, text: link.textContent, href: link.getAttribute("href") });
  }
}, true);

// ------------------------------------------------------------ chapter copy

const copyLayer = $("#op-copy-layer");
const track = $("#op-progress-track");
const progressLabel = $("#op-progress-label");
const chapterCount = sections.filter((s) => /^\d\d/.test(s.eyebrow || "")).length;

const chapterEls = sections.map((section, index) => {
  const kind = index === 0 ? "is-hero" : section.cta ? "is-cta" : "is-chapter";
  const copy = el("div", `copy ${kind}`);
  const inner = el("div", "copy-inner");
  inner.append(headline(index === 0 ? "h1" : "h2", section.headline));
  const body = el("p", "body");
  fillBody(body, section.body);
  inner.append(body);
  if (section.hint) {
    // Scroll cue: only the arrow (Figma "Scroll hint"); the text is its label.
    const hint = el("button", "hint");
    hint.type = "button";
    hint.setAttribute("aria-label", section.hint);
    hint.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 7v17M9.5 17.5 16 24l6.5-6.5"/></svg>');
    hint.addEventListener("click", () => goTo(1));
    inner.append(hint);
  }
  if (section.cta) {
    const actions = el("div", "actions");
    section.cta.forEach(({ id, label, kind: style, href }) => {
      const link = el("a", `btn btn-${style}${style === "primary" || style === "outline" ? " btn-lg" : ""}${style === "outline" ? " glass" : ""}`,
        label);
      link.href = href;
      if (id) link.dataset.cta = id;
      link.dataset.ctaPlacement = section.id;
      actions.append(link);
    });
    inner.append(actions);
  }
  copy.append(inner);
  copyLayer.append(copy);

  // Chapter label "02/11  UNDERSTANDING".
  const match = /^(\d\d) · (.+)$/.exec(section.eyebrow || "");
  const label = match ? `${match[1]}/${String(chapterCount).padStart(2, "0")}  ${match[2].toUpperCase()}` : "";
  return { copy, inner, bodyText: section.body, parts: [...inner.children], label: label || section.caption || "" };
});

// Chapter progress (Iteration 15): the line shows the current chapter's
// animation progress (empty at its start, full at its end), read from the
// chapter time each frame; the label keeps "NN/11 NAME". A click does
// nothing.
const trackFill = track.querySelector(".fill");
track.setAttribute("aria-valuemin", "0");
track.setAttribute("aria-valuemax", "100");
const fillState = { shown: 0, aria: -1 };

// --------------------------------------------------------------- Grid

const grid = new OrchestratorGrid3D($("#op-grid"), { promo: true });
grid.setViewMode("enhanced", { persist: false, instant: true });
grid.reducedMotion = motion.reduced;
for (const skill of STORY.skills) grid.ensureSkill(skill.id, skill.label);
for (const tool of STORY.tools) grid.nodes.get(grid.ensureTool(tool.id)).label = tool.label;
STORY.memory.forEach((kind) => grid.ensureMemory(kind));

// The free area for whole-Grid framings (09, 11): right of the copy.
let framing = "chapter";
grid.promoPadding = (width, height) => {
  const m = metrics();
  if (m.tablet || m.mobile) return { top: 96, right: 12, bottom: Math.round(height * 0.42), left: 12 };
  if (framing === "front") return { top: m.header, right: m.margin, bottom: m.bottom, left: m.margin + m.copy };
  return { top: m.header, right: m.margin + m.conv + 24, bottom: m.bottom, left: m.margin + m.copy + 16 };
};

// ------------------------------------------------------- the timeline

// All chapters on one ms axis: chapter i spans chapterStart[i] to
// chapterStart[i] + duration. Hops keep one global order for the scrubber.
const hops = [];
const timeline = [];
const chapterStart = [];
const deckStart = [];
const sectionHops = [];
{
  let start = 0;
  let deck = 0;
  sections.forEach((section, index) => {
    chapterStart[index] = start;
    sectionHops[index] = [];
    for (const step of section.steps) {
      const entry = { ...step, section: index, uid: timeline.length, start: start + step.at, end: start + (step.end ?? step.at) };
      if (step.kind === "clear") deck = hops.length;
      if (step.kind === "hop") {
        entry.index = hops.length;
        hops.push(step.hop);
        sectionHops[index].push(entry);
      }
      timeline.push(entry);
    }
    deckStart[index] = deck;
    start += section.duration + 1;
  });
  timeline.sort((a, b) => a.start - b.start || a.uid - b.uid);
}
const hopEntries = timeline.filter((entry) => entry.kind === "hop");
grid.idlePulse = 0.22;
grid.prepareScrub(hops);

const RESET = {
  rail: null, skillMd: false, check: false, traces: 0, ineligible: false,
  folder0: false, folder1: false, shared: false, convos: false,
};
const COLUMN_CARDS = new Set(["rail", "skillMd"]);

// Everything on screen at a timeline position, folded from the steps passed.
// `since` is where a value turned on (its fade-in); `offAt` / `offVal` where
// it turned off and what it was (its fade-out); `gone` is what the last
// clear took out of the conversation column.
function stateAt(position) {
  const state = { bubbles: [], clearAt: -Infinity, since: {}, offAt: {}, offVal: {}, changed: {}, traceAt: [], ...RESET };
  for (const entry of timeline) {
    if (entry.start > position) break;
    if (entry.kind === "clear") {
      let keep = state.bubbles.length;
      if (entry.keepAsk) {
        keep = 0;
        for (let i = state.bubbles.length - 1; i >= 0; i -= 1) if (state.bubbles[i].who === "user") { keep = i; break; }
      }
      state.bubbles = state.bubbles.slice(keep);
      state.clearAt = entry.start;
      for (const key of Object.keys(RESET)) {
        if (state[key] !== RESET[key] && !COLUMN_CARDS.has(key)) {
          state.offAt[key] = entry.start;
          state.offVal[key] = state[key];
        }
      }
      state.since = {};
      Object.assign(state, RESET);
    } else if (entry.bubble) {
      state.bubbles.push({ ...entry.bubble, id: entry.uid, at: entry.start });
    } else if (entry.set) {
      for (const [key, value] of Object.entries(entry.set)) {
        state.changed[key] = entry.start;
        if (value === RESET[key]) {
          if (state[key] !== RESET[key]) {
            state.offAt[key] = entry.start;
            state.offVal[key] = state[key];
          }
          delete state.since[key];
        } else {
          if (state[key] === RESET[key]) state.since[key] = entry.start;
          delete state.offAt[key];
        }
        if (key === "traces" && value) state.traceAt[value - 1] = entry.start;
        state[key] = Array.isArray(value) ? [...value] : value;
      }
    } else if (entry.node && state.rail) {
      const i = STORY.railSteps.indexOf(entry.node[0]);
      if (i >= 0) state.rail = state.rail.map((v, n) => (n === i ? entry.node[1] : v));
    }
  }
  return state;
}
// Cards that live in the conversation column, as column items.
function cardItems(state) {
  const items = [];
  if (state.rail) items.push({ id: "rail", kind: "rail", at: state.since.rail, rail: state.rail });
  if (state.skillMd) items.push({ id: "skillmd", kind: "skillmd", at: state.since.skillMd });
  return items;
}

function hopsAt(position) {
  let drawn = 0;
  for (const entry of hopEntries) {
    if (position >= entry.end) drawn = entry.index + 1;
    else {
      if (position > entry.start) drawn = entry.index + easeLine((position - entry.start) / T.draw);
      break;
    }
  }
  return drawn;
}

const appear = (position, at) => easeOut(clamp((position - at) / FADE_IN, 0, 1));
const vanish = (position, at) => 1 - easeIn(clamp((position - at) / FADE_OUT, 0, 1));

// ------------------------------------------------------------- camera

function clonePose(pose) {
  return pose && { position: pose.position.clone(), target: pose.target.clone(), offX: pose.offX || 0, offY: pose.offY || 0 };
}
// Blend two poses; the distance blends separately so turns stay smooth.
function blendPose(a, b, t) {
  if (!a) return b;
  if (!b) return a;
  if (t <= 0) return a;
  if (t >= 1) return b;
  const target = a.target.clone().lerp(b.target, t);
  const dir = a.position.clone().lerp(b.position, t).sub(target).normalize();
  const distance = lerp(a.position.distanceTo(a.target), b.position.distanceTo(b.target), t);
  return {
    position: target.clone().addScaledVector(dir, distance),
    target,
    offX: lerp(a.offX || 0, b.offX || 0, t),
    offY: lerp(a.offY || 0, b.offY || 0, t),
  };
}

// The stage for a chapter's lit path: an L-shaped area from the copy's
// right edge + 40px to the right page margin, between the header + 24px
// and the bottom row − 24px, minus the box the conversation column actually
// occupies in that chapter (its left edge − 24px, from its top to its
// tallest bottom + 24px). Below the column the stage runs to the right
// margin. `mid` is the copy's middle line: the framing is centred on it
// vertically. `wide` is the box to the right margin, `narrow` the box left
// of the column; `column` is the occupied box (null when there is none).
function stageRect(m, index) {
  const x0 = m.margin + m.copy + 40;
  const xr = m.width - m.margin;
  const top = m.header + 24;
  const bottom = m.height - m.bottom - 24;
  const copy = chapterEls[index]?.inner.getBoundingClientRect();
  const mid = copy && copy.height ? clamp((copy.top + copy.bottom) / 2, top + 40, bottom - 40) : (top + bottom) / 2;
  const half = Math.min(mid - top, bottom - mid);
  const occupied = sections[index]?.bubbles === false ? null : columnBox(index);
  // Slack beyond the 24px pad: the mouse tilt and framing drift move the Grid a little.
  const column = occupied ? { name: "column", x0: occupied.left - STAGE_PAD - TILT_SLACK, y0: -4000, x1: 4000, y1: occupied.bottom + STAGE_PAD + TILT_SLACK } : null;
  const box = (x1) => ({ x: x0, y: mid - half, w: x1 - x0, h: 2 * half, mid, bounds: { x0, x1, y0: top, y1: bottom }, column });
  return { wide: box(xr), narrow: column ? box(column.x0) : null, column };
}

// The box the conversation column occupies in a chapter: its left edge and
// top, and its bottom at its tallest (every step's list, measured in a
// hidden copy of the column). Cached until the framings are rebuilt.
const columnBoxes = new Map();
let measureCol = null;
function columnBox(index) {
  if (columnBoxes.has(index)) return columnBoxes.get(index);
  const section = sections[index];
  const col = column.getBoundingClientRect();
  const padTop = parseFloat(getComputedStyle(column).paddingTop) || 0;
  if (!measureCol) {
    measureCol = el("div", "conversation is-measure");
    measureCol.setAttribute("aria-hidden", "true");
    Object.assign(measureCol.style, { visibility: "hidden", WebkitMaskImage: "none", maskImage: "none" });
    appRoot.append(measureCol);
  }
  const start = chapterStart[index];
  const times = new Set([start + section.duration]);
  for (const entry of timeline) if (entry.section === index) times.add(entry.start);
  let height = 0;
  for (const at of times) {
    const { items } = feedItems(stateAt(at), true);
    measureCol.textContent = "";
    for (const item of items) {
      const node = feedNode(item);
      if (item.kind === "rail") setRail(node, item.rail, false);
      measureCol.append(node);
    }
    const last = measureCol.lastElementChild;
    if (last) height = Math.max(height, last.offsetTop + last.offsetHeight - padTop);
  }
  measureCol.textContent = "";
  const result = height > 0 ? { left: col.left, right: col.right, top: col.top + padTop, bottom: col.top + padTop + height } : null;
  columnBoxes.set(index, result);
  return result;
}
const indexOf = (id) => sections.findIndex((section) => section.id === id);
const HERO_ELEVATION = THREE.MathUtils.degToRad(24);

// Hero and CTA copy: one centred block placed from the top (headline top at
// 14% of the height, at least the header + 48px). The Grid band starts at
// 44% of the height or 32px under the scroll arrow, whichever is lower; on a
// short viewport the headline → subtext gap shrinks first (down to 16px),
// then the band moves down. Never an overlap. Returns the band's top and
// where each block ends (the top fade starts there).
const HERO_GAP_MIN = 16;
const HERO_CLEAR = 32; // the Grid's top edge stays this far under the arrow (20 in short landscape)
const heroLayoutState = { gridTop: 0, fade: { hero: 0, cta: 0 } };
function heroLayout(m) {
  const root = appRoot.style;
  // Mobile ("Mobile · 390"): headline at 128px, 18px to the subtitle.
  // Tablet ("Tablet · 834"): headline (and the CTA's) at 190 of 1194, 22px
  // to the subtitle.
  const top = m.mobile ? Math.max(m.height * 0.15, m.header + 56)
    : m.tablet ? Math.max(m.height * 190 / 1194, m.header + 56)
    : m.short ? m.header + 8
    : Math.max(m.height * 0.14, m.header + 48);
  root.setProperty("--hero-top", `${Math.round(top)}px`);
  root.setProperty("--cta-top", `${Math.round(m.mobile || m.tablet || m.short ? top : Math.max(m.height * 186 / 900, m.header + 48))}px`);
  const gap = m.mobile ? 18 : m.tablet ? 22 : m.short ? 12 : D.heroSub * 27 / 17;
  root.setProperty("--hero-gap", `${gap.toFixed(1)}px`);
  const bottomOf = (index) => chapterEls[index].inner.getBoundingClientRect().bottom;
  const hero = 0;
  const cta = sections.findIndex((section) => section.cta);
  const band = m.height * (m.short ? 0.6 : 0.44);
  let end = bottomOf(hero);
  if (!m.short && end + HERO_CLEAR > band) {
    const cut = Math.min(gap - HERO_GAP_MIN, end + HERO_CLEAR - band);
    root.setProperty("--hero-gap", `${(gap - cut).toFixed(1)}px`);
    end = bottomOf(hero);
  }
  heroLayoutState.gridTop = Math.max(band, end + (m.short ? 20 : HERO_CLEAR));
  heroLayoutState.fade = { hero: end, cta: cta >= 0 ? bottomOf(cta) : end };
  return heroLayoutState;
}

// Hero and CTA: one hand-set camera, tuned at 1440×900 against the Figma
// "Hero" frame (Skills, Orchestrator, User and Language model large in the
// lower half, the Orchestrator a little left of centre; outer tools, memory
// and the external agent run off into the fades). No fitting: the camera
// is perspective with a fixed vertical field of view and a fixed distance,
// so the Grid keeps its size relative to the viewport height at any width
// (wider screens show more floor at the sides). Offsets are in viewport
// heights. Only the vertical placement adapts: the top of the main nodes
// (labels included) sits `top` below the band computed by heroLayout (44%
// of the height, or 32px under the scroll arrow, whichever is lower).
const HERO_CAMERA = {
  target: [-3, 0, -3.5], // floor point between the Orchestrator and the skills
  distance: 48,
  elevation: HERO_ELEVATION, // low and flat
  yaw: 0,
  // Iteration 22: no hand-set horizontal offset; heroPose shifts the lens
  // so the Orchestrator's centre sits on the page's vertical centre line.
  top: 0, // viewport heights below the band's top
};
const HERO_MOBILE_ZOOM = 1.15;
// Short landscape (Iteration 21): the Grid band smaller and lower, in the
// strip between the scroll arrow and the bottom row.
const HERO_SHORT_ZOOM = 2.2;
const HERO_MAIN = ["user", "engine", "llm", "skill:card_activation", "skill:appointments", "skill:insurance_quote", "skill:check_balance"];
function heroPose(m) {
  const { gridTop } = heroLayout(m);
  const c = HERO_CAMERA;
  const target = new THREE.Vector3(...c.target);
  const direction = new THREE.Vector3(Math.cos(c.elevation) / Math.SQRT2, Math.sin(c.elevation), Math.cos(c.elevation) / Math.SQRT2)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), c.yaw);
  // Mobile (Iteration 15): about 15% further out, so more of the topology shows.
  const distance = c.distance * (m.mobile ? HERO_MOBILE_ZOOM : m.short ? HERO_SHORT_ZOOM : 1);
  const pose = { position: target.clone().addScaledVector(direction, distance), target, offX: 0, offY: 0 };
  // Lens shift (view offset, no perspective skew): the Orchestrator's centre
  // exactly on the vertical centre line shared by the headline, subtitle and
  // scroll arrow, at every width. A view offset moves the image by exactly
  // its value, so one pass is exact.
  const centre = grid.withPose(pose, () => grid.screenCentreOf("engine"));
  if (centre) pose.offX = centre.x - grid.width / 2;
  const top = grid.withPose(pose, () => Math.min(...HERO_MAIN.map((id) => grid.screenBoxOf(id)?.y0 ?? Infinity)));
  if (Number.isFinite(top)) pose.offY = top - (gridTop + c.top * m.height);
  return pose;
}

// One framing per chapter: computed once from every node, hop and tag of
// the chapter's exchange (the deck so far, through the chapter's last hop),
// filling about 70% of the stage area and clear of the copy and of the
// conversation column at its tallest in that chapter. The camera reaches
// it during the 700ms chapter transition and then holds still (apart from
// the mouse tilt): the conversation leads, the Grid follows.
let keys = [];
const stageDebug = [];

// What a chapter lights: node ids, routed hops and Grid tags.
function chapterContent(index) {
  const section = sections[index];
  if (section.freeze) {
    const frozen = sectionHops[indexOf(section.freeze)].map((entry) => entry.hop);
    return { ids: [...new Set(frozen.flat())], lit: frozen, tags: [] };
  }
  const list = sectionHops[index];
  const last = list.length ? list[list.length - 1].index : deckStart[index] - 1;
  const lit = hops.slice(deckStart[index], last + 1);
  const ids = [...new Set([...(section.lit || []), ...lit.flat(), ...(section.camera?.focus || [])])];
  const tags = [];
  for (const step of section.steps) {
    if (!step.set) continue;
    if (step.set.check) tags.push({ at: "engine", dx: -70, dy: -64, node: checkEl });
    if (step.set.ineligible) for (const id of section.ineligible || []) tags.push({ at: id, dx: -40, dy: 6, node: ineligibleEls.get(id) });
  }
  return { ids: ids.length ? ids : ["user", "engine"], lit, tags };
}

function buildKeys() {
  const m = metrics();
  columnBoxes.clear();
  const overview = (camera) => {
    framing = "front";
    const pose = grid.overviewPose({ zoom: camera?.zoom || 1, yaw: camera?.yaw || 0 });
    framing = "chapter";
    return pose;
  };
  const hero = heroPose(m);
  stageDebug.length = 0;
  keys = sections.map((section, index) => {
    if (index === 0 || section.cta) return hero;
    if (section.recede) return overview(section.camera);
    const { ids, lit, tags } = chapterContent(index);
    // Standalone circuit view: centre the Understanding scene on the full viewport.
    if (section.id === "understanding") {
      const area = { x: 0, y: 0, w: m.width, h: m.height };
      return grid.fitPose(ids, area, { fill: m.mobile ? 0.86 : 0.7, fillY: 0.8, hops: lit });
    }
    // Mobile and tablet: the stage between the conversation and the copy.
    if (m.mobile || m.tablet) return mobileKey(index, m, ids, lit, tags);
    const stage = stageRect(m, index);
    // Clear stage: lit nodes, lines and tags stay inside the L-shaped stage
    // (outside it: the copy, the header, the bottom row and the box the
    // column occupies). The path is fitted at 70% of the wide box (to the
    // right margin, using the space below the column) and, if that cannot
    // be cleared, of the box left of the column. If something sticks out,
    // shift sideways, then zoom out (max 25%); the vertical centre stays on
    // the copy's middle line.
    const areas = [...fixedAreas(index), ...outsideStage(stage.wide, m)];
    let pose = null;
    let shapes = null;
    let solved = null;
    for (const area of [stage.wide, stage.narrow].filter(Boolean)) {
      const tryPose = grid.fitPose(ids, area, { fill: 0.7, hops: lit });
      if (!tryPose) return null;
      const tryShapes = chapterShapes(tryPose, ids, lit, tags, index);
      const trySolved = solveStage(tryShapes, areas, m);
      if (!solved || trySolved.hits.length < solved.hits.length) { pose = tryPose; shapes = tryShapes; solved = trySolved; }
      if (!solved.hits.length) break;
    }
    // The correction is an approximation under perspective: check the
    // corrected pose's real shapes and correct again (at most twice more).
    let final = correctedPose(pose, solved.fix);
    for (let pass = 0; pass < 2; pass += 1) {
      shapes = chapterShapes(final, ids, lit, tags, index);
      solved = solveStage(shapes, areas, m);
      if (!solved.fix.px && !solved.fix.py && solved.fix.z === 1) break;
      final = correctedPose(final, solved.fix);
    }
    shapes = chapterShapes(final, ids, lit, tags, index);
    ({ pose: final, shapes } = roomForEvents(final, shapes, ids, lit, tags, index, areas));
    const hits = overlaps(shapes, areas);
    stageDebug[index] = { areas, shapes, hits };
    if (DEBUG_STAGE && hits.length) console.warn(`[stage] ${section.eyebrow} still overlaps:`, hits.join(", "));
    return final;
  });
}

// Mobile (and tablet) stage: from just below the conversation (at its
// tallest in the chapter) to just above the copy, between the margins. The Grid fades
// in at its top (from under the conversation) and out at its bottom (into
// the copy); `mobileFades` keeps those two lines per chapter.
const mobileFades = [];
function mobileStage(m, index) {
  const section = sections[index];
  const col = section?.bubbles === false ? null : columnBox(index);
  const top = Math.max(col ? col.bottom + 12 : 0, m.header + 8);
  const copy = chapterEls[index]?.inner.getBoundingClientRect();
  const bottom = (copy && copy.height ? copy.top : m.height - m.bottom - 140) - 16;
  return { x: m.margin, y: top, w: m.width - 2 * m.margin, h: Math.max(80, bottom - top), col: col ? col.bottom : m.header, copy: bottom + 16 };
}
// One framing per chapter for the mobile stage: the lit path fills about
// 80% of its width; if anything lit sticks out, it shifts sideways and
// zooms out (max 25%), checked again on the corrected pose.
function mobileKey(index, m, ids, lit, tags) {
  const area = mobileStage(m, index);
  mobileFades[index] = { top: area.col, bottom: area.copy };
  const stageArea = { ...area, bounds: { x0: area.x, x1: area.x + area.w, y0: area.y, y1: area.y + area.h }, column: null };
  const areas = outsideStage(stageArea, m);
  let pose = grid.fitPose(ids, area, { fill: 0.8, hops: lit });
  if (!pose) return null;
  for (let pass = 0; pass < 3; pass += 1) {
    const solved = solveStage(chapterShapes(pose, ids, lit, tags, index), areas, m);
    if (!solved.fix.px && !solved.fix.py && solved.fix.z === 1) break;
    pose = correctedPose(pose, solved.fix);
  }
  let shapes = chapterShapes(pose, ids, lit, tags, index);
  ({ pose, shapes } = roomForEvents(pose, shapes, ids, lit, tags, index, areas));
  let hits = overlaps(shapes, areas);
  let used = areas;
  // Tablet (Iteration 17): when the path does not fit below the column (a
  // short portrait screen, a tall column), the stage becomes L-shaped as on
  // desktop: from the header + 24px down to the copy, minus the box the
  // column occupies; the Grid then also shows left of the column.
  if (m.tablet && hits.length) {
    const L = tabletStage(m, index, area);
    const areasL = outsideStage(L, m);
    let poseL = grid.fitPose(ids, L, { fill: 0.7, hops: lit });
    for (let pass = 0; poseL && pass < 3; pass += 1) {
      const solved = solveStage(chapterShapes(poseL, ids, lit, tags, index), areasL, m);
      if (!solved.fix.px && !solved.fix.py && solved.fix.z === 1) break;
      poseL = correctedPose(poseL, solved.fix);
    }
    if (poseL) {
      let shapesL = chapterShapes(poseL, ids, lit, tags, index);
      ({ pose: poseL, shapes: shapesL } = roomForEvents(poseL, shapesL, ids, lit, tags, index, areasL));
      const hitsL = overlaps(shapesL, areasL);
      if (hitsL.length < hits.length) {
        pose = poseL; shapes = shapesL; hits = hitsL; used = areasL;
        mobileFades[index] = { top: m.header - 40, bottom: area.copy };
      }
    }
  }
  stageDebug[index] = { areas: used, shapes, hits };
  if (DEBUG_STAGE && hits.length) console.warn(`[stage] ${m.tablet ? "tablet" : "mobile"} ${sections[index].eyebrow} still overlaps:`, hits.join(", "));
  return pose;
}
// Tablet, L-shaped: the header + 24px to the copy (− 16px), between the
// margins, minus the column's box (its left edge − 24px down to its tallest
// bottom + 24px, plus the tilt slack).
function tabletStage(m, index, area) {
  const top = m.header + STAGE_PAD;
  const bottom = area.y + area.h;
  const col = sections[index]?.bubbles === false ? null : columnBox(index);
  const column = col ? { name: "column", x0: col.left - STAGE_PAD - TILT_SLACK, y0: -4000, x1: 4000, y1: col.bottom + STAGE_PAD } : null;
  return { x: m.margin, y: top, w: m.width - 2 * m.margin, h: bottom - top, bounds: { x0: m.margin, x1: m.width - m.margin, y0: top, y1: bottom }, column };
}

// Node labels need room too (Iteration 16): if a chapter's final labels
// cannot all find a spot clear of the UI, the other labels and the lit
// nodes, the framing zooms out a step at a time (up to 25%) while
// everything stays inside the stage; the first clear step wins.
function roomForEvents(pose, shapes, ids, lit, tags, index, areas) {
  const worse = (a, b) => a.bad > b.bad || (a.bad === b.bad && a.score > b.score);
  if (!pose || !shapes.spots.bad) return { pose, shapes };
  let best = { pose, shapes };
  // Short landscape (Iteration 21): the stage is small, the Grid may step
  // further out (to 45%) before a label gives up.
  for (const z of isShort() ? [1.06, 1.12, 1.18, 1.25, 1.35, 1.45] : [1.06, 1.12, 1.18, 1.25]) {
    const tryPose = correctedPose(pose, { px: 0, py: 0, z });
    const tryShapes = chapterShapes(tryPose, ids, lit, tags, index);
    if (overlaps(tryShapes, areas).length) continue;
    if (worse(best.shapes.spots, tryShapes.spots)) best = { pose: tryPose, shapes: tryShapes };
    if (!tryShapes.spots.bad) break;
  }
  return best;
}

// Mobile chapters (Iteration 15) keep the label of every node on the
// chapter's path for the whole chapter, from the moment it first lights (a
// hop's source as its line starts, its destination as the line arrives).
// A frozen chapter (09) keeps the frozen journey's nodes. Others stay
// unlabelled.
function pathNodes(index, position) {
  const section = sections[index];
  const ids = new Set();
  if (section.freeze) {
    for (const entry of sectionHops[indexOf(section.freeze)]) entry.hop.forEach((id) => ids.add(id));
    return ids;
  }
  if (position - chapterStart[index] >= T.lead) for (const id of section.lit || []) ids.add(id);
  for (const entry of sectionHops[index]) {
    if (entry.start > position) break;
    ids.add(entry.hop[0]);
    if (position >= entry.end) ids.add(entry.hop[1]);
  }
  return ids;
}
// How many of a chapter's steps have started at a timeline position.
function stepCount(index, position) {
  const local = position - chapterStart[index];
  let n = 0;
  for (const step of sections[index].steps) if ((step.at ?? 0) <= local) n += 1;
  return n;
}
let pathLabels = new Set();
function setPathLabels(ids) {
  // The visualizer may rebuild a label's class list: check the elements too.
  for (const id of pathLabels) if (!ids.has(id)) grid.nodeViews?.get(id)?.element?.classList.remove("is-path");
  for (const id of ids) {
    const label = grid.nodeViews?.get(id)?.element;
    if (label && !label.classList.contains("is-path")) label.classList.add("is-path");
  }
  pathLabels = ids;
}
// Mobile: a Grid tag shows for its hop only. It fades once the next line
// has drawn (held at least 700ms, so it can be read).
const TAG_HOLD = 700;
function tagGate(at, position) {
  if (!isMobile() || at === undefined) return 1;
  const next = hopEntries.find((entry) => entry.start > at);
  return next ? vanish(position, Math.max(next.end, at + TAG_HOLD)) : 1;
}

// Mouse tilt: turn a pose about its target (yaw, pitch) and pan it.
const yAxis = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
function tilt(pose, yaw, pitch, panX, panY) {
  if (!pose || (!yaw && !pitch && !panX && !panY)) return pose;
  const offset = tmpA.copy(pose.position).sub(pose.target).applyAxisAngle(yAxis, yaw);
  const side = tmpB.copy(offset).cross(yAxis).normalize();
  offset.applyAxisAngle(side, pitch);
  return { ...pose, position: pose.target.clone().add(offset), offX: (pose.offX || 0) + panX, offY: (pose.offY || 0) + panY };
}

// ------------------------------------------------------------- overlays

const stage = $(".stage");
const layer = $("#op-overlays");
const svg = $("#op-overlay-lines");
const column = $("#op-conversation");

function pin(className) {
  const node = el("div", `pin ${className}`);
  layer.append(node);
  return node;
}
// Tags shown this frame (fully on), for the clear-stage check: anchor
// (node id or [from, to] line), offset and size.
let shownTags = [];
// A screen point for a tag: a node's label anchor or a line's midpoint.
function anchorOf(at) {
  if (!Array.isArray(at)) return grid.screenOf(at);
  const path = grid.screenPath(at[0], at[1]);
  if (path.length < 2) return null;
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  let left = total / 2;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1], b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len) return { x: a.x + ((b.x - a.x) * left) / (len || 1), y: a.y + ((b.y - a.y) * left) / (len || 1) };
    left -= len;
  }
  return path[path.length - 1];
}
// A tag beside a node (or centred on a line): fades and rises in with
// `alpha`. `centre` centres it horizontally on the point.
function place(node, at, dx, dy, alpha, { centre = Array.isArray(at), lit = alpha > 0.98 } = {}) {
  const point = alpha > 0.002 ? anchorOf(at) : null;
  node.style.opacity = point ? alpha.toFixed(3) : "0";
  node.style.visibility = point ? "visible" : "hidden";
  if (point) {
    const ox = centre ? -node.offsetWidth / 2 : 0;
    node.style.transform = `translate3d(${(point.x + dx + ox).toFixed(2)}px, ${(point.y + dy + (1 - alpha) * RISE).toFixed(2)}px, 0)`;
    if (lit) shownTags.push({ at, dx: dx + ox, dy, w: node.offsetWidth, h: node.offsetHeight });
  }
  return point;
}

// Conversation column items: bubbles, then cards. Keyed DOM, reused.
const columnNodes = new Map();
function bubbleNode(bubble) {
  const node = el("div", `bubble is-${bubble.who}${bubble.approved ? " is-approved" : ""}`);
  if (bubble.approved) node.append(el("span", "bubble-label", "Approved wording"));
  const text = el("span", "bubble-text", bubble.text);
  // One word of the reply as a link (07: "details here").
  const at = bubble.link ? bubble.text.lastIndexOf(bubble.link.text) : -1;
  if (at >= 0) {
    const link = el("a", "bubble-link", bubble.link.text);
    link.href = bubble.link.href;
    // A placeholder target must not change the hash (that moves chapters).
    if (bubble.link.href === "#") link.addEventListener("click", (event) => event.preventDefault());
    text.textContent = bubble.text.slice(0, at);
    text.append(link, bubble.text.slice(at + bubble.link.text.length));
  }
  node.append(text);
  if (bubble.source) {
    const source = el("span", "bubble-source");
    source.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h4l2.5 2.5v6.5H3z M7 1.5V4h2.5"/></svg>');
    source.append(`Source: ${bubble.source}`);
    node.append(source);
  }
  return node;
}
function railNode() {
  const node = el("div", "card graph");
  node.append(el("p", "graph-title", STORY.railTitle));
  const list = el("ol", "graph-nodes");
  STORY.railSteps.forEach((step) => {
    const item = el("li", "graph-node");
    const state = el("span", "graph-state");
    state.append(el("span", "is-pending", "Pending"), el("span", "is-running", "Running"), el("span", "is-done", "Done"));
    item.dataset.state = "pending";
    item.append(el("span", "graph-ring"), el("span", "graph-icon"), el("span", "graph-id", step), state);
    list.append(item);
  });
  node.append(list);
  // Mobile: the collapsed pill ("ACTIVATE_CARD  3/4" and four step dots).
  const pill = el("div", "graph-pill");
  pill.append(el("span", "graph-pill-name", `${STORY.railSteps[2].toUpperCase()}  `), el("span", "graph-pill-count", `1/${STORY.railSteps.length}`));
  const dots = el("span", "graph-dots");
  STORY.railSteps.forEach(() => {
    const dot = el("span", "graph-dot");
    dot.dataset.state = "pending";
    dots.append(dot);
  });
  pill.append(dots);
  node.append(pill);
  return node;
}
function skillMdNode() {
  const node = el("div", "card skill-md");
  const md = STORY.skillMd;
  node.append(el("p", "file", md.file), el("p", "desc", md.description));
  const list = el("ul", "lines");
  md.instructions.forEach((line) => list.append(el("li", "", line)));
  node.append(list, el("p", "tool", md.tool));
  return node;
}
// ------------------------------------------------- conversation feed
//
// One list, one continuous conversation. For any timeline position the
// column has a target list: every bubble and card of the current exchange
// (since the last clear), in story order, each with a stable id. Cards count
// like bubbles. Depth rule: newest at 1, then 0.75, then 0.5; anything older
// leaves the list. The column only ever renders that list, in one DOM
// container with keyed nodes; any change (next step, jump, skip, replay)
// animates from what is on screen now to the new list:
//   - kept items glide to their new place (FLIP, 450ms ease-in-out),
//   - new items fade and rise in (450ms ease-out),
//   - items aged out by depth move up and fade through the top mask,
//   - items removed by a jump fade out in place (300ms ease-in),
//   - a deck clear takes the whole stack up 40px as one group (450ms), and
//     the new list starts once it has gone.
// An interrupted transition restarts from the current on-screen position and
// opacity of every node, including nodes that were leaving (they rejoin).
const feed = { nodes: new Map(), sig: "", clearAt: -Infinity };
const DEPTH = [1, 0.75, 0.5];
const DEPTH_MOBILE = [1, 0.55]; // mobile: the last two messages
// Tablet: the last three items; a short tablet (under 1150px tall, e.g.
// 768×1024) the last two, so the Grid keeps room below the column.
const DEPTH_TABLET = [1, 0.6, 0.4];
const DEPTH_TABLET_SHORT = [1, 0.6];
const LEAVE_IN_PLACE = 300;

// The whole exchange (since the last clear) and the visible target list.
function feedItems(state, chatOn) {
  if (!chatOn) return { all: [], items: [] };
  const all = [
    ...state.bubbles.map((bubble) => ({ ...bubble, kind: "bubble" })),
    ...cardItems(state).map((card) => ({ ...card, at: card.at ?? 0 })),
  ].sort((a, b) => a.at - b.at || String(a.id).localeCompare(String(b.id)));
  if (isMobile()) {
    // Mobile: the last two messages (older at 0.55), then the cards below them.
    const bubbles = all.filter((item) => item.kind === "bubble").slice(-DEPTH_MOBILE.length);
    const items = [
      ...bubbles.map((item, i) => ({ ...item, opacity: DEPTH_MOBILE[bubbles.length - 1 - i] })),
      ...all.filter((item) => item.kind !== "bubble").map((item) => ({ ...item, opacity: 1 })),
    ];
    return { all, items };
  }
  // Short landscape (Iteration 21): the last two, like a short tablet.
  const depth = isTablet() ? (window.innerHeight < 1150 ? DEPTH_TABLET_SHORT : DEPTH_TABLET) : isShort() ? DEPTH_TABLET_SHORT : DEPTH;
  const shown = all.slice(-depth.length);
  const items = shown.map((item, i) => ({ ...item, opacity: depth[shown.length - 1 - i] }));
  return { all, items };
}

function feedNode(item) {
  return item.kind === "rail" ? railNode() : item.kind === "skillmd" ? skillMdNode() : bubbleNode(item);
}
// A graph step changes state: its border, colour, ring and state label
// morph from the old look to the new one (GSAP, 200ms ease-in-out).
function setRail(node, rail, animate = !motion.reduced) {
  [...node.querySelectorAll(".graph-node")].forEach((li, i) => {
    if (!rail || li.dataset.state === rail[i]) return;
    const parts = [li, li.querySelector(".graph-ring"), li.querySelector(".graph-state"), ...li.querySelectorAll(".graph-state > span")];
    morphStyles(parts, ["opacity", "borderColor", "color"], () => { li.dataset.state = rail[i]; }, animate ? sec(DUR.ui) : 0);
  });
  // The collapsed pill (mobile): the step count and dots follow the steps.
  if (!rail) return;
  [...node.querySelectorAll(".graph-dot")].forEach((dot, i) => {
    if (dot.dataset.state === rail[i]) return;
    morphStyles([dot], ["opacity", "backgroundColor", "boxShadow"], () => { dot.dataset.state = rail[i]; }, animate ? sec(DUR.ui) : 0);
  });
  const running = rail.indexOf("running");
  const step = Math.max(running + 1, rail.filter((state) => state === "done").length);
  const count = node.querySelector(".graph-pill-count");
  if (count) count.textContent = `${step}/${rail.length}`;
}
// Tween elements from their computed look before `apply` (a class or data
// change) to their look after it, then hand the values back to the CSS.
function morphStyles(nodes, props, apply, duration) {
  const clear = props.join(",");
  const read = (node) => {
    const style = getComputedStyle(node);
    return Object.fromEntries(props.map((prop) => [prop, style[prop]]));
  };
  nodes.forEach((node) => gsap.killTweensOf(node, clear));
  if (!duration || !nodes[0].isConnected) {
    gsap.set(nodes, { clearProps: clear });
    apply();
    return;
  }
  const before = nodes.map(read);
  gsap.set(nodes, { clearProps: clear });
  apply();
  nodes.forEach((node, i) => gsap.fromTo(node, before[i], { ...read(node), duration, ease: "ease-in-out", clearProps: clear }));
}
// Where a node is on screen right now (box and opacity, mid-animation
// included); then its tweens stop so it can be re-targeted.
function freeze(node) {
  const box = node.getBoundingClientRect();
  const opacity = Number(gsap.getProperty(node, "opacity"));
  gsap.killTweensOf(node);
  return { box, opacity };
}
function toFlow(node) {
  node.classList.remove("is-leaving");
  for (const key of ["position", "margin", "top", "left", "width"]) node.style.removeProperty(key);
  gsap.set(node, { clearProps: "transform" });
}

// mode: "play" or "instant" (reduced motion). `cleared`: a deck clear
// happened since the last sync. `all`: ids of the whole current exchange.
// Kept items glide with Flip (getState before the change, Flip.from after,
// opacity included); leaving items are taken out of the flow (absolute, at
// their on-screen box) and tweened out; new items fade and rise in. Any
// sync interrupts the last one and starts from what is on screen.
function syncFeed({ all, items }, { mode, cleared }) {
  const sig = items.map((item) => `${item.id}:${item.opacity}:${item.rail ? item.rail.join(",") : ""}`).join("|");
  if (sig === feed.sig) return;
  feed.sig = sig;
  const wanted = new Map(items.map((item) => [String(item.id), item]));
  const exchange = new Set(all.map((item) => String(item.id)));
  const instant = mode === "instant";
  const col = column.getBoundingClientRect();

  // First: where every node is now, leaving ones included.
  const flipState = instant || !feed.nodes.size ? null : Flip.getState([...feed.nodes.values()].map(({ node }) => node), { props: "opacity" });
  feed.flip?.kill();
  feed.flip = null;
  const first = new Map();
  for (const [id, entry] of feed.nodes) first.set(id, freeze(entry.node));

  // Nodes not in the new list leave; a clear takes everything as one group.
  const group = cleared || !items.length;
  let groupGone = false;
  for (const [id, entry] of feed.nodes) {
    if (wanted.has(id)) continue;
    const { node } = entry;
    const { box, opacity } = first.get(id);
    if (instant || opacity < 0.01) { node.remove(); feed.nodes.delete(id); continue; }
    entry.leaving = true;
    entry.token = (entry.token || 0) + 1;
    const token = entry.token;
    gsap.set(node, { clearProps: "transform" });
    Object.assign(node.style, {
      position: "absolute", margin: "0", top: `${box.top - col.top}px`, left: `${box.left - col.left}px`, width: `${box.width}px`,
    });
    node.classList.add("is-leaving");
    let to;
    if (group) {
      // Deck clear: the whole stack drifts up 40px together.
      to = { opacity: 0, y: -40, duration: DUR.item / 1000, ease: "ease-in-out" };
      groupGone = true;
    } else if (exchange.has(id)) {
      // Aged out by depth: up through the top mask, by its own height.
      to = { opacity: 0, y: -(box.height + 12), duration: DUR.item / 1000, ease: "ease-in-out" };
    } else {
      // Removed by a jump: fades out where it is.
      to = { opacity: 0, duration: LEAVE_IN_PLACE / 1000, ease: "ease-in" };
    }
    gsap.fromTo(node, { opacity, y: 0 }, {
      ...to,
      onComplete: () => {
        if (entry.token !== token || !entry.leaving) return;
        node.remove();
        if (feed.nodes.get(id) === entry) feed.nodes.delete(id);
      },
    });
  }

  // The new list, in order, in the flow. A node that was leaving rejoins.
  let previous = null;
  for (const item of items) {
    const id = String(item.id);
    let entry = feed.nodes.get(id);
    if (!entry) {
      entry = { node: feedNode(item), fresh: true };
      feed.nodes.set(id, entry);
    } else if (entry.leaving) {
      entry.leaving = false;
      entry.token = (entry.token || 0) + 1;
      toFlow(entry.node);
    }
    const after = previous ? previous.nextSibling : column.firstChild;
    if (entry.node !== after) column.insertBefore(entry.node, after);
    if (item.kind === "rail") setRail(entry.node, item.rail, !instant && !entry.fresh);
    previous = entry.node;
    entry.opacity = item.opacity;
  }

  // Last: new items fade and rise in; kept items glide from where they were.
  // After a deck clear the new list waits until the old group has gone.
  const delay = groupGone ? DUR.item / 1000 : 0;
  const kept = [];
  for (const item of items) {
    const entry = feed.nodes.get(String(item.id));
    const { node } = entry;
    gsap.set(node, { clearProps: "transform", opacity: entry.opacity });
    if (instant) { entry.fresh = false; continue; }
    if (entry.fresh) {
      entry.fresh = false;
      gsap.fromTo(node, { opacity: 0, y: 16 }, { opacity: entry.opacity, y: 0, duration: DUR.item / 1000, delay, ease: "ease-out" });
      continue;
    }
    kept.push(node);
  }
  if (flipState && kept.length) feed.flip = Flip.from(flipState, { targets: kept, duration: DUR.item / 1000, ease: "ease-in-out" });
}
// The feed's settled box (listed items only), for the clear-stage check.
function feedBox() {
  let box = null;
  for (const { node, leaving } of feed.nodes.values()) {
    if (leaving) continue;
    const top = node.offsetTop;
    const bottom = top + node.offsetHeight;
    const left = node.offsetLeft;
    const right = left + node.offsetWidth;
    box = box ? { top: Math.min(box.top, top), bottom: Math.max(box.bottom, bottom), left: Math.min(box.left, left), right: Math.max(box.right, right) } : { top, bottom, left, right };
  }
  if (!box) return null;
  const col = column.getBoundingClientRect();
  return { left: col.left + box.left, right: col.left + box.right, top: col.top + box.top, bottom: col.top + box.bottom };
}

const checkEl = pin("tag check-tag");
checkEl.textContent = "Rule check passed";

// Chapter 07: knowledge snippets travel back as document chips (Iteration
// 22). As K→O starts, both chips appear at Knowledge (fade + rise, 300ms),
// one above the other, and hold still about 1.5s so they can be read; then
// each travels the K→O lane (14px off the line, the second on the other
// side or one step further out, never touching the first, see
// `snippetTrack`; 1.8s ease-in-out), the second 400ms after
// the first, and dissolves at the Orchestrator (300ms).
// The story holds O→U until the second chip arrives (`wait` in story.js).
const SNIPPET = STORY.SNIPPET;
const SNIPPET_OFFSET = 14;
const SNIPPET_STACK = 6; // px between the two chips while they wait
const snippetHop = hopEntries.find((entry) => entry.hop[0] === "rag" && entry.hop[1] === "engine");
const snippetEls = STORY.snippets.map((source) => {
  const node = pin("doc-chip");
  node.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h4l2.5 2.5v6.5H3z M7 1.5V4h2.5"/></svg>');
  node.append(source);
  return node;
});
// A point `t` (0..1) along a screen polyline, and the line's normal there.
function alongPath(path, t) {
  const lens = [];
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const len = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(len);
    total += len;
  }
  let left = clamp(t, 0, 1) * total;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1], b = path[i], len = lens[i - 1] || 1;
    if (left <= len || i === path.length - 1) {
      const f = clamp(left / len, 0, 1);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len };
    }
    left -= len;
  }
  return null;
}
// A chip's centre on the lane at chapter-local time `local` (ms from the
// K→O start), on side `sgn` of the line (1: the side that points up on
// screen); null while it is not shown.
function snippetCentre(path, i, local, sgn = 1) {
  const leave = SNIPPET.hold + i * SNIPPET.gap;
  const t = (local - leave) / SNIPPET.travel;
  if (local < 0 || local > leave + SNIPPET.travel + SNIPPET.dissolve) return null;
  const p = alongPath(path, ease(clamp(t, 0, 1)));
  if (!p) return null;
  const side = (p.ny > 0 ? -1 : 1) * sgn;
  return { x: p.x + p.nx * SNIPPET_OFFSET * side, y: p.y + p.ny * SNIPPET_OFFSET * side };
}
// A chip's centre on its track: while it waits at Knowledge, on its side of
// the line plus the track's stacking shift; once it travels, it eases over
// the first 30% of its travel to its travel side (`ride`), 14px off the line,
// so it follows its path closely (`ride` null: it keeps its waiting spot).
function chipPos(path, i, local, track) {
  const wait = snippetCentre(path, i, local, track.sides[i]);
  if (!wait) return null;
  const shift = track.base - i * track.lift;
  if (!track.ride) return { x: wait.x, y: wait.y + shift, shift };
  const go = snippetCentre(path, i, local, track.ride[i]);
  const t = (local - SNIPPET.hold - i * SNIPPET.gap) / SNIPPET.travel;
  const e = ease(clamp(t / 0.3, 0, 1));
  const x = wait.x + (go.x - wait.x) * e;
  const y = wait.y + shift + (go.y - wait.y - shift) * e;
  return { x, y, shift: Math.hypot(x - go.x, y - go.y) };
}
// Where the chips ride: which side of the line, a vertical shift for both
// and the later chip's vertical offset from the earlier one (a parallel
// track along the lane, waiting and travelling). The routed lane can be
// short and bend, so the choice is made by playing both chips along the
// screen path: they must never touch each other, and should stay clear of
// the visible node labels and inside the 16px screen edges; small shifts
// are preferred. Chosen once as the chips appear, so they never jump.
function snippetTrack(path, w, h) {
  const step = h + SNIPPET_STACK;
  const pad = 4;
  // Obstacles: the visible labels as drawn, and the label solver's scene
  // (the UI areas with their padding, the lit nodes, the screen edges).
  const scene = current >= 0 && keys[current] ? sceneNow(current) : { hard: [], nodes: [] };
  const labels = [...labelViews.values()].filter((v) => v.on && v.a > 0.5 && Number.isFinite(v.x))
    .map((v) => ({ x0: v.x - pad, y0: v.y - pad, x1: v.x + v.w + pad, y1: v.y + v.h + pad }))
    .concat(scene.hard.filter((b) => b.name !== "edge"), scene.nodes.map((b) => grow(b, pad)));
  const W = window.innerWidth, H = window.innerHeight;
  const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const end = SNIPPET.hold + SNIPPET.gap + SNIPPET.travel; // the second chip arrives
  // Iteration 23 follow-up: the chips hug the K→O line. Tracks: one chip on
  // each side of the line (both 14px off it), or both on one side stacked,
  // the nearer 14px off the line and the other one step further; a small
  // shift (half a step) only if that clears a label. Distance from the line
  // costs, so a chip never drifts far from its path.
  const tracks = [];
  for (const sgn of [1, -1]) {
    tracks.push({ sides: [sgn, -sgn], base: 0, lift: 0 });
    for (const k of [1, -1]) tracks.push({ sides: [sgn, sgn], base: 0, lift: k });
  }
  for (const t of [...tracks]) for (const base of [-0.5, 0.5]) tracks.push({ ...t, base });
  for (const t of [...tracks]) if (t.base || t.lift) {
    tracks.push({ ...t, ride: [t.sides[0], t.sides[0]] });
    tracks.push({ ...t, ride: [t.sides[0], -t.sides[0]] });
    tracks.push({ ...t, ride: [-t.sides[0], t.sides[0]] });
  }
  for (const t of tracks) { t.base *= step; t.lift *= step; }
  let best = null;
  for (const track of tracks) {
    let clash = 0, cover = 0, away = 0;
    for (let n = 0; n <= 40; n += 1) {
      const local = SNIPPET.appear + ((end - SNIPPET.appear) * n) / 40;
      const boxes = [0, 1].map((i) => {
        const c = chipPos(path, i, local, track);
        if (!c) return null;
        away += Math.abs(c.shift);
        return { x0: c.x - w / 2, y0: c.y - h / 2, x1: c.x + w / 2, y1: c.y + h / 2 };
      });
      // The hold (both chips still, being read) counts more.
      const weight = local < SNIPPET.hold ? 3 : 1;
      if (boxes[0] && boxes[1]) clash += area(grow(boxes[0], SNIPPET_STACK / 2), grow(boxes[1], SNIPPET_STACK / 2));
      for (const box of boxes) {
        if (!box) continue;
        for (const label of labels) cover += weight * area(box, label);
        cover += weight * (w * h - area(box, { x0: LABEL_EDGE, y0: LABEL_EDGE, x1: W - LABEL_EDGE, y1: H - LABEL_EDGE }));
      }
    }
    const cost = clash * 100 + cover + away * 150 + (track.sides[0] < 0 ? 50 : 0);
    if (!best || cost < best.cost) best = { ...track, cost };
  }
  return best;
}
const snippetRun = { track: null };
function placeSnippets(position, alpha, reduced) {
  const start = snippetHop ? snippetHop.start : Infinity;
  const local = position - start;
  if (!(local > 0)) snippetRun.track = null; // chosen afresh each run
  let path = null;
  snippetEls.forEach((node, i) => {
    const leave = SNIPPET.hold + i * SNIPPET.gap; // this chip starts to travel
    const gone = (local - leave - SNIPPET.travel) / SNIPPET.dissolve; // 0..1 dissolving
    const on = !reduced && alpha > 0.002 && local > 0 && gone < 1;
    if (!on) {
      node.style.opacity = "0";
      node.style.visibility = "hidden";
      return;
    }
    if (!path) {
      path = grid.screenPath("rag", "engine");
      if (path.length < 2) path = null;
      else snippetRun.track ||= snippetTrack(path, Math.max(...snippetEls.map((n) => n.offsetWidth)), node.offsetHeight);
    }
    const track = snippetRun.track;
    const c = path && track && chipPos(path, i, local, track);
    if (!c) return;
    const appear = easeOut(clamp(local / SNIPPET.appear, 0, 1));
    const a = Math.min(appear, 1 - easeIn(clamp(gone, 0, 1))) * alpha;
    const x = c.x - node.offsetWidth / 2;
    const y = c.y - node.offsetHeight / 2 + (1 - appear) * RISE;
    node.style.visibility = "visible";
    node.style.opacity = a.toFixed(3);
    node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(0.96 + 0.04 * a).toFixed(3)})`;
  });
}

const ineligibleEls = new Map(ineligibleIds.map((id) => {
  const node = pin("tag ineligible-tag");
  node.textContent = "Not eligible";
  return [id, node];
}));

// Where each shown chip sits, as an offset from its anchor.
const chipSpots = new Map();
// Chapter 09: a chip's spot from the label solver (Iteration 16), under the
// chapter's framing: clear of the lit nodes (with their labels), the lit
// lines, the other chips and the UI; a leader line if it had to step out.
function chipSpot(i, node, trace, index) {
  return grid.withPose(keys[index], () => {
    const point = anchorOf(trace.at);
    if (!point) return null;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    const onLine = Array.isArray(trace.at);
    const nb = onLine
      ? { x0: point.x - 2, x1: point.x + 2, y0: point.y - 2, y1: point.y + 2 }
      : grid.screenFootprintOf(trace.at) || { x0: point.x, x1: point.x, y0: point.y, y1: point.y };
    const { lit } = chapterContent(index);
    const own = onLine ? `${trace.at[0]}>${trace.at[1]}` : "";
    const scene = labelScene(index, finalLabelIds(index), lit.filter(([from, to]) => `${from}>${to}` !== own));
    // The node labels (solved under the same framing) count as placed.
    const placed = [...labelViews.values()].filter((v) => v.on && v.solved).map((v) => ({ box: v.solved }));
    for (const [j, other] of chipSpots) {
      const p = anchorOf(STORY.TRACES[j].at);
      const other2 = traceEls[j].node;
      if (p) placed.push({ box: { x0: p.x + other.dx, y0: p.y + other.dy, x1: p.x + other.dx + other2.offsetWidth, y1: p.y + other.dy + other2.offsetHeight } });
    }
    const spot = placeOne(nb, w, h, scene, placed, onLine ? null : trace.at);
    return { dx: spot.box.x0 - point.x, dy: spot.box.y0 - point.y, leader: spot.leader };
  });
}

// Chapter 09: one trace chip per span, along the frozen journey.
const traceEls = STORY.TRACES.map((trace) => {
  const node = pin("trace-chip");
  node.append(el("span", `trace-dot${trace.accent ? ` is-${trace.accent}` : ""}`), el("span", "trace-name", trace.name));
  if (trace.ms) node.append(el("span", "trace-ms", `· ${trace.ms}`));
  const leader = document.createElementNS("http://www.w3.org/2000/svg", "path");
  leader.setAttribute("class", "nl-leader");
  svg.append(leader);
  return { node, trace, leader };
});

// ----------------------------------------- node labels (Iteration 16)
//
// One label per lit node: its name (Pink 400 dot, Lavender for memory) and,
// indented below, the events that happened there (Mono 10/13, newest last;
// up to 3 on desktop, the newest plus a count of earlier ones on mobile). A
// new event grows the label (Flip) and fades its line in; the label never
// re-renders. 09 keeps its trace chips (no merged labels), placed by the
// same solver.
//
// Placement solver: whenever the labels change (a node lights, an event
// arrives) or the framing is rebuilt, every label tries spots around its
// node (above, upper-right, right, lower-right, below, lower-left, left,
// upper-left; 10 to 16px from the node's screen box, Iteration 23), in
// priority order (the Orchestrator first, then the node lit most recently,
// then by distance to the stage centre), and takes the first spot clear of
// the other labels, the lit lines (6px padding), the lit nodes, the copy,
// the column, the header, the bottom row and the 16px screen edges. Its own
// node is never an obstacle: no spot beside it, the label overlaps its node;
// then a leader line of at most 24px; else the cheapest spot on or beside
// the node (placeLabel). The Orchestrator's label sits on its cube
// (orchestratorSpots). 09's trace chips keep the older stepping-out solver
// (placeOne). Mobile, last resort: the older of
// two conflicting labels collapses to its dot (the name on tap) until the
// next step. Labels ease to new spots (300ms ease-in-out). The chapter's
// final labels count as lit content for the framing check.
const DEBUG_LABELS = /^labels/.test(new URLSearchParams(location.search).get("debug") || "");
const DEBUG_LABELS_DRAW = new URLSearchParams(location.search).get("debug") === "labels"; // labels-quiet: log only
const SVG_NS = "http://www.w3.org/2000/svg";
const LABEL_IN = 300;
const LABEL_MOVE = 300;
const LABEL_GAP = 10; // a spot's distance from the node box
const LABEL_LINE_PAD = 6; // lit lines keep this far from a label
const LABEL_SPACE = 4; // between two labels
const LABEL_EDGE = 16; // screen edges
const LABEL_STEP = 12;
const LABEL_REACH = 80;
// Iteration 22: every visible label is attached to its node. A label drawn
// further than LABEL_ATTACH from its node's box (stepped out, or easing to
// a new spot) shows its leader line; one further than LABEL_FAR (beyond any
// spot the solver can give) is a stray: hidden (200ms) and logged under
// ?debug=labels.
// Iteration 23: a node label stays on or right next to its own node: at
// most LABEL_MAX_GAP from its node's screen outline (its own node is never an
// obstacle, so overlapping it beats drifting away), a leader line only as a
// last resort and at most LABEL_LEADER long. The Orchestrator's label sits on
// the cube (ORCH_OVER into its top face) and never leaves its outline by
// more than ORCH_OVER.
const LABEL_MAX_GAP = 16;
const LABEL_LEADER = 24;
const ORCH_OVER = 8;
const LABEL_ATTACH = LABEL_MAX_GAP + 2;
const LABEL_FAR = LABEL_LEADER + 16;
const EVENT_MAX = 3;
const COST = { hard: 1000, label: 500, node: 200, line: 50 };
const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]; // above → upper-left, clockwise

// A node's screen box measured with its Grid label lit, without the label's
// CSS transition (so it never depends on what is lit right now); 09 only.
function litBox(id) {
  const label = grid.nodeViews?.get(id)?.element;
  if (!label) return grid.screenBoxOf(id);
  const wasLit = label.classList.contains("is-lit");
  const transition = label.style.transition;
  label.style.transition = "none";
  if (!wasLit) label.classList.add("is-lit");
  const box = grid.screenBoxOf(id);
  if (!wasLit) {
    label.classList.remove("is-lit");
    void label.offsetWidth;
  }
  label.style.transition = transition;
  return box;
}
// Iteration 23: a node's screen outline for its label: its footprint, plus
// the Orchestrator's whole top face (the footprint stops at the face's
// centre, so a label sitting on the cube would read as away from it).
function nodeOutline(id) {
  const b = grid.screenFootprintOf(id);
  if (!b || id !== "engine") return b;
  const t = grid.screenTopOf(id);
  return t ? { x0: Math.min(b.x0, t.x0), y0: Math.min(b.y0, t.y0), x1: Math.max(b.x1, t.x1), y1: Math.max(b.y1, t.y1) } : b;
}
const nodeName = (id) => grid.nodeViews?.get(id)?.element?.textContent || id;
const isMemory = (id) => grid.nodes?.get(id)?.kind === "memory" || /memory/i.test(id);
// Iteration 19: the external agent (MCP) is gold, its label dot too.
const isExternal = (id) => id === "external" || grid.nodes?.get(id)?.kind === "external-tool";
const labelClass = (id) => `${isMemory(id) ? " is-memory" : ""}${isExternal(id) ? " is-external" : ""}`;
// Events per chapter and node, from story.js (`event` on a hop).
const labelEvents = sections.map(() => new Map());
for (const entry of hopEntries) {
  if (!entry.event) continue;
  const { type, name, at } = entry.event;
  const id = at || entry.hop[1];
  const map = labelEvents[entry.section];
  if (!map.has(id)) map.set(id, []);
  map.get(id).push({ type, name, end: entry.end, key: `${entry.index}` });
}
// `type · name`, or just the type when the name repeats the node's name
// ("Travel insurance agent" at "Travel insurance agent (MCP)").
function eventText(id, ev) {
  const name = (ev.name || "").toLowerCase();
  const node = nodeName(id).toLowerCase();
  return name && !node.startsWith(name) && !name.startsWith(node) ? `${ev.type} · ${ev.name}` : ev.type;
}
// Chapters 01 to 09 label their lit nodes; 09 (frozen journey) shows names
// only (no events) and its trace chips go around them.
const mergedChapter = (index) => index > 0 && !sections[index].cta && !sections[index].recede;

// The nodes labelled at a timeline position: the chapter's path (a hop's
// source as its line starts, its destination as it arrives); on desktop also
// the rest of the lit deck.
function labelIds(index, position) {
  const ids = pathNodes(index, position);
  if (!isMobile()) for (const id of grid.visitedNodes || []) ids.add(id);
  return ids;
}
function finalLabelIds(index) {
  const ids = pathNodes(index, Infinity);
  if (!isMobile()) for (const id of chapterContent(index).lit.flat()) ids.add(id);
  return ids;
}
// When a node last changed (lit, or an event arrived), up to `position`.
function lastChange(index, id, position) {
  let t = -Infinity;
  for (const e of sectionHops[index]) {
    if (e.hop[0] === id && e.start <= position) t = Math.max(t, e.start);
    if (e.hop[1] === id && e.end <= position) t = Math.max(t, e.end);
  }
  return t;
}
// What a label shows: the events reached so far (desktop: last 3; mobile:
// the newest plus the count of earlier ones).
function labelItems(index, id, position) {
  const list = (labelEvents[index].get(id) || []).filter((ev) => ev.end <= position);
  // Short landscape (Iteration 21) uses the compact form too.
  const mobile = isMobile() || isShort();
  const items = list.slice(mobile ? -1 : -EVENT_MAX);
  return { items, more: mobile ? Math.max(0, list.length - 1) : 0, sig: `${mobile ? "m" : "d"}|${items.map((ev) => ev.key).join(",")}|${list.length}` };
}

function eventLine(id, ev, newest, more) {
  const line = el("div", `nl-ev${newest ? "" : " is-old"}`, eventText(id, ev));
  // Iteration 19: an MCP event carries a gold dot.
  if (ev.type === (CONFIG.events?.mcpToolExecuted ?? "mcp_tool_executed")) line.prepend(el("span", "nl-ev-dot is-gold"));
  line.dataset.key = ev.key;
  if (more) line.append(el("span", "nl-more", `+${more}`));
  return line;
}
function labelShell(id) {
  const node = pin(`node-label${labelClass(id)}`);
  const head = el("div", "nl-head");
  head.append(el("span", "nl-dot"), el("span", "nl-name", nodeName(id)));
  const events = el("div", "nl-events");
  node.append(head, events);
  return { node, events };
}
// A label's size for given contents (framing: before it is ever shown).
const sizeCache = new Map();
let measureLabel = null;
function labelSize(id, { items, more }) {
  const key = `${layoutMode}|${id}|${items.map((ev) => ev.key).join(",")}|${more}`;
  if (sizeCache.has(key)) return sizeCache.get(key);
  if (!measureLabel) {
    measureLabel = labelShell("__measure");
    measureLabel.node.classList.add("is-measure");
  }
  const { node, events } = measureLabel;
  node.classList.toggle("is-memory", isMemory(id));
  node.classList.toggle("is-external", isExternal(id));
  node.querySelector(".nl-name").textContent = nodeName(id);
  events.textContent = "";
  items.forEach((ev, k) => events.append(eventLine(id, ev, k === items.length - 1, k === items.length - 1 ? more : 0)));
  const size = { w: node.offsetWidth, h: node.offsetHeight };
  sizeCache.set(key, size);
  return size;
}

// --- the solver (pure: boxes in screen px under the current camera)
const boxHit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const grow = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });
// The part of segment p→q inside box b as [t0, t1] (Liang–Barsky), or null.
function segmentSpan(p, q, b) {
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  const edge = (pp, qq) => {
    if (pp === 0) return qq >= 0;
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return edge(-dx, p.x - b.x0) && edge(dx, b.x1 - p.x) && edge(-dy, p.y - b.y0) && edge(dy, b.y1 - p.y) && t0 <= t1 ? [t0, t1] : null;
}
// Does segment p→q cross box b (Liang–Barsky)?
function segmentHits(p, q, b) {
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  const edge = (pp, qq) => {
    if (pp === 0) return qq >= 0;
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return edge(-dx, p.x - b.x0) && edge(dx, b.x1 - p.x) && edge(-dy, p.y - b.y0) && edge(dy, b.y1 - p.y) && t0 <= t1;
}
// The cost of a box: hard UI 1000, another label 500, a lit node 200, a lit
// line 50 each; 0 is free. `own` is the label's own node (its box is fine).
function spotCost(spot, scene, placed, own) {
  let cost = 0;
  const box = grow(spot, 2); // labels are drawn at whole pixels: keep a 2px margin
  for (const a of scene.hard) if (boxHit(box, a)) cost += COST.hard;
  const spaced = grow(box, LABEL_SPACE);
  for (const p of placed) if (p.box && boxHit(spaced, p.box)) cost += COST.label;
  // The Orchestrator's label sits on the cube: only labels, lit lines and the
  // UI move it; another lit node under it is a light penalty.
  const nodeCost = own === "engine" ? 40 : COST.node;
  for (const n of scene.nodes) if (n.id !== own && boxHit(box, n)) cost += nodeCost;
  const lined = grow(box, LABEL_LINE_PAD);
  const hit = new Set(); // each lit line counts once, however many segments
  // Iteration 23: a label may sit on its own node, so the stretch of a line
  // inside that node's outline (under the node, or its end pad) is free.
  const mine = own ? scene.nodes.find((n) => n.id === own) || null : null;
  for (const s of scene.segments) {
    const span = segmentSpan(s[0], s[1], lined);
    if (!span) continue;
    const under = mine && segmentSpan(s[0], s[1], mine);
    if (under && under[0] <= span[0] + 1e-6 && under[1] >= span[1] - 1e-6) continue;
    const key = s.hop || s;
    if (hit.has(key)) continue;
    hit.add(key);
    cost += COST.line;
  }
  return cost;
}
function spotAt(nb, w, h, [ux, uy], extra) {
  const cx = (nb.x0 + nb.x1) / 2;
  const cy = (nb.y0 + nb.y1) / 2;
  const x = ux > 0 ? nb.x1 + LABEL_GAP + extra : ux < 0 ? nb.x0 - LABEL_GAP - extra - w : cx - w / 2;
  const y = uy > 0 ? nb.y1 + LABEL_GAP + extra : uy < 0 ? nb.y0 - LABEL_GAP - extra - h : cy - h / 2;
  return { x0: x, y0: y, x1: x + w, y1: y + h };
}
// One label: the first free spot in candidate order; else the nearest free
// spot stepping outward (with a leader line); else the cheapest spot.
function placeOne(nb, w, h, scene, placed, own) {
  let best = null;
  const tried = [];
  for (const dir of DIRS) {
    const box = spotAt(nb, w, h, dir, 0);
    const cost = spotCost(box, scene, placed, own);
    if (DEBUG_LABELS) tried.push(box);
    if (!cost) return { box, cost, leader: false, tried };
    if (!best || cost < best.cost) best = { box, cost, leader: false, tried };
  }
  // Outward in 12px steps (max 80px); a straight direction may also slide
  // sideways by half the label, so a label can clear a crowded side.
  for (let extra = LABEL_STEP; extra <= LABEL_REACH; extra += LABEL_STEP) {
    for (const slide of [0, -0.5, 0.5]) {
      for (const dir of DIRS) {
        if (slide && dir[0] && dir[1]) continue;
        const box = spotAt(nb, w, h, dir, extra);
        if (slide) {
          const sx = dir[0] ? 0 : slide * w;
          const sy = dir[1] ? 0 : slide * h;
          box.x0 += sx; box.x1 += sx; box.y0 += sy; box.y1 += sy;
        }
        const cost = spotCost(box, scene, placed, own);
        if (DEBUG_LABELS) tried.push(box);
        if (!cost) return { box, cost, leader: true, tried };
        if (cost < best.cost) best = { box, cost, leader: true, tried };
      }
    }
  }
  return best;
}
// Iteration 23: a node label's spot. Candidates, in order: beside the node
// within LABEL_MAX_GAP (the 8 directions at LABEL_GAP, then at LABEL_MAX_GAP with
// the straight sides also sliding a quarter of the label); then overlapping
// its own node (centred, then half over each side); then a short leader (at
// most LABEL_LEADER). Nothing free: the cheapest spot on or beside the node,
// never further. The Orchestrator has its own list (orchestratorSpots).
const shift = (b, x, y) => ({ x0: b.x0 + x, y0: b.y0 + y, x1: b.x1 + x, y1: b.y1 + y });
// A spot `g` px from the node box (a corner spot g/√2 along each axis).
const spotGap = (nb, w, h, dir, g) => spotAt(nb, w, h, dir, (dir[0] && dir[1] ? g / Math.SQRT2 : g) - LABEL_GAP);
function besideSpots(nb, w, h) {
  const near = DIRS.map((dir) => spotGap(nb, w, h, dir, LABEL_GAP));
  for (const g of [LABEL_GAP, LABEL_MAX_GAP]) {
    if (g !== LABEL_GAP) for (const dir of DIRS) near.push(spotGap(nb, w, h, dir, g));
    for (const slide of [-0.25, 0.25, -0.5, 0.5]) for (const dir of DIRS) {
      if (!(dir[0] && dir[1])) near.push(shift(spotGap(nb, w, h, dir, g), dir[0] ? 0 : slide * w, dir[1] ? 0 : slide * h));
    }
  }
  const cx = (nb.x0 + nb.x1) / 2, cy = (nb.y0 + nb.y1) / 2;
  const centred = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 };
  // Half over each side of the node (the label straddles its edge).
  const over = [centred];
  for (const k of [0.5, 0.25, 0.75]) for (const dir of DIRS) {
    const b = spotAt(nb, w, h, dir, 0);
    over.push(shift(b, -dir[0] * (LABEL_GAP + w * k), -dir[1] * (LABEL_GAP + h * k)));
  }
  const leader = [];
  for (let g = LABEL_MAX_GAP + 4; g <= LABEL_LEADER; g += 4) for (const dir of DIRS) leader.push(spotGap(nb, w, h, dir, g));
  return { near, over, leader };
}
// The Orchestrator: centred on the cube with its bottom edge ORCH_OVER into
// the top face (home); then centred on the front faces; then upper-left /
// upper-right, touching the cube. Every one stays within ORCH_OVER of the
// cube's outline.
function orchestratorSpots(id, nb, w, h) {
  const top = grid.screenTopOf(id);
  if (!top) return null;
  const cx = (top.x0 + top.x1) / 2;
  const y1 = top.y0 + ORCH_OVER;
  const home = { x0: cx - w / 2, y0: y1 - h, x1: cx + w / 2, y1 };
  const fy = (top.front.y + nb.y1) / 2;
  const front = { x0: top.front.x - w / 2, y0: fy - h / 2, x1: top.front.x + w / 2, y1: fy + h / 2 };
  const ly = (top.y0 + top.y1) / 2 + ORCH_OVER;
  const left = { x0: top.x0 + ORCH_OVER - w, y0: ly - h, x1: top.x0 + ORCH_OVER, y1: ly };
  const right = { x0: top.x1 - ORCH_OVER, y0: ly - h, x1: top.x1 - ORCH_OVER + w, y1: ly };
  // The two front faces, then home slid either way (a label wider than the
  // cube keeps sitting on it).
  const faces = [(top.x0 + top.front.x) / 2, (top.x1 + top.front.x) / 2].map((x) => ({ x0: x - w / 2, y0: fy - h / 2, x1: x + w / 2, y1: fy + h / 2 }));
  const half = (top.x1 - top.x0) / 2;
  const slides = [-0.5, 0.5, -1, 1].map((k) => shift(home, k * half, 0));
  return { near: [home, front, left, right, ...faces, ...slides], over: [], leader: [] };
}
function placeLabel(id, nb, w, h, scene, placed) {
  const sets = (id === "engine" && orchestratorSpots(id, nb, w, h)) || besideSpots(nb, w, h);
  const tried = [];
  let best = null;
  const take = (list, leader) => {
    for (const box of list) {
      const cost = spotCost(box, scene, placed, id);
      if (DEBUG_LABELS) tried.push(box);
      if (!cost) return { box, cost, leader, tried };
      if (!leader && (!best || cost < best.cost)) best = { box, cost, leader: false, tried };
    }
    return null;
  };
  return take(sets.near, false) || take(sets.over, false) || take(sets.leader, true) || best;
}
// How far a box is from a node's outline (0 when they touch or overlap).
const boxGap = (a, b) => Math.hypot(Math.max(b.x0 - a.x1, a.x0 - b.x1, 0), Math.max(b.y0 - a.y1, a.y0 - b.y1, 0));

// The fixed scene of a chapter under the current camera: the hard areas
// (copy, column, header, bottom row, outside the stage, screen edges), the
// chapter's lit nodes and lines at its end, and its Grid tags.
function labelScene(index, ids, lit, tagBoxes = []) {
  const m = metrics();
  // The spec's obstacles: the copy block, the header, the bottom row (each
  // padded 16px), the conversation column (at its tallest in the chapter,
  // so a later bubble never lands on a label; padded 16px for the mouse
  // tilt, 8px on mobile) and the 16px screen edges.
  const ui = (node, name) => {
    const r = node?.getBoundingClientRect();
    return r && r.width ? { name, x0: r.left - LABEL_EDGE, y0: r.top - LABEL_EDGE, x1: r.right + LABEL_EDGE, y1: r.bottom + LABEL_EDGE } : null;
  };
  const hard = [
    ui(chapterEls[index].inner, "copy"), ui($(".brand"), "header"), ui($(".header-actions"), "header"),
    ui(progressNav, "bottom row"), ui(replayButton, "bottom row"), ui(pill, "bottom row"),
  ].filter(Boolean);
  const far = 4000;
  const W = window.innerWidth, H = window.innerHeight;
  hard.push(
    { name: "edge", x0: -far, y0: -far, x1: LABEL_EDGE, y1: far },
    { name: "edge", x0: W - LABEL_EDGE, y0: -far, x1: far, y1: far },
    { name: "edge", x0: -far, y0: -far, x1: far, y1: LABEL_EDGE },
    { name: "edge", x0: -far, y0: H - LABEL_EDGE, x1: far, y1: far },
  );
  if (sections[index].bubbles !== false) {
    const now = feedBox();
    const tallest = columnBox(index);
    const p = m.mobile ? 8 : 16;
    for (const b of [now, tallest]) if (b && b.right > b.left) hard.push({ name: "conversation", x0: b.left - p, y0: b.top - p, x1: b.right + p, y1: b.bottom + p });
  }
  const nodes = [];
  for (const id of ids) {
    const b = nodeOutline(id);
    if (b) nodes.push({ ...b, id });
  }
  for (const t of tagBoxes) nodes.push({ ...t, id: "tag" });
  const segments = [];
  for (const [from, to] of lit) {
    const path = grid.screenPath(from, to);
    for (let i = 1; i < path.length; i += 1) segments.push(Object.assign([path[i - 1], path[i]], { hop: `${from}>${to}` }));
  }
  let centre;
  if (m.mobile || m.tablet) {
    const a = mobileStage(m, index);
    centre = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  } else {
    const b = stageRect(m, index).wide.bounds;
    centre = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
  }
  return { hard, nodes, segments, centre };
}
// Place a set of labels: items [{ id, w, h, last }]. Returns Map id →
// { box, cost, leader, collapsed }, plus `bad` (labels still overlapping
// something other than a line) and `score`. Labels go in priority order
// (the node lit most recently, then by distance to the stage centre); if
// that order leaves a label without a clear spot, a few other orders are
// tried (by distance only, reversed, each label first) and the clearest
// result wins. Mobile, last resort: collapse to dots.
function solveLabels(scene, items, { collapse = false } = {}) {
  const at = new Map();
  for (const item of items) {
    const anchor = grid.screenOf(item.id);
    const nb = nodeOutline(item.id);
    if (anchor && nb) at.set(item.id, { anchor, nb });
  }
  const live = items.filter((item) => at.has(item.id));
  const newest = live.reduce((a, b) => (!a || b.last > a.last ? b : a), null);
  const dist = (item) => { const { nb } = at.get(item.id); return Math.hypot((nb.x0 + nb.x1) / 2 - scene.centre.x, (nb.y0 + nb.y1) / 2 - scene.centre.y); };
  const byDistance = [...live].sort((a, b) => dist(a) - dist(b));
  let priority = newest && newest.last > -Infinity ? [newest, ...byDistance.filter((item) => item !== newest)] : byDistance;
  // Iteration 23: the Orchestrator's label has the fewest spots (on the
  // cube): it goes first, the others place around it.
  const engine = live.find((item) => item.id === "engine");
  if (engine) priority = [engine, ...priority.filter((item) => item !== engine)];
  const run = (order, withCollapse) => {
    if (engine) order = [engine, ...order.filter((item) => item !== engine)];
    const placed = [];
    const out = new Map();
    for (const item of order) {
      const { nb } = at.get(item.id);
      const spot = placeLabel(item.id, nb, item.w, item.h, scene, placed);
      let entry = { id: item.id, item, box: spot.box, cost: spot.cost, leader: spot.leader, collapsed: false, tried: spot.tried };
      if (withCollapse && spot.cost >= COST.node) {
        // The older of the conflicting labels collapses to its 8px dot.
        const grown = grow(spot.box, LABEL_SPACE);
        const rivals = placed.filter((p) => !p.collapsed && boxHit(grown, p.box));
        const older = rivals.filter((p) => p.item.last <= item.last);
        if (spot.cost < COST.hard && rivals.length && older.length === rivals.length) {
          for (const p of rivals) {
            const dot = placeLabel(p.id, at.get(p.id).nb, 8, 8, scene, placed.filter((q) => q !== p));
            Object.assign(p, { box: dot.box, cost: dot.cost, leader: false, collapsed: true });
          }
          entry.cost = spotCost(spot.box, scene, placed, item.id);
        }
        if (entry.cost >= COST.node) {
          const dot = placeLabel(item.id, nb, 8, 8, scene, placed);
          entry = { ...entry, box: dot.box, cost: dot.cost, leader: false, collapsed: true };
        }
      }
      placed.push(entry);
      out.set(item.id, entry);
    }
    out.bad = placed.filter((p) => p.cost >= COST.node).length;
    out.score = placed.reduce((sum, p) => sum + p.cost + (p.leader ? 5 : 0) + (p.collapsed ? 300 : 0), 0);
    out.order = order;
    return out;
  };
  let best = run(priority, false);
  if (best.bad) {
    const orders = [byDistance, [...byDistance].reverse(), ...live.map((item) => [item, ...priority.filter((other) => other !== item)])];
    for (const order of orders) {
      const tryOut = run(order, false);
      if (tryOut.bad < best.bad || (tryOut.bad === best.bad && tryOut.score < best.score)) best = tryOut;
      if (!best.bad) break;
    }
  }
  if (best.bad && collapse) best = run(best.order, true);
  return best;
}
// The chapter's final labels under the current camera (framing check).
function finalLabels(index, ids, lit, tagBoxes) {
  const final = finalLabelIds(index);
  const scene = labelScene(index, final, lit, tagBoxes);
  const items = [...final].map((id) => {
    const content = labelItems(index, id, Infinity);
    return { id, ...labelSize(id, content), last: lastChange(index, id, Infinity) };
  });
  return solveLabels(scene, items);
}

// --- runtime: one view per labelled node, eased to its spot
const labelViews = new Map(); // node id → view
const labelRun = { index: -1, keysFor: "", sig: "", tapped: "" };
function labelView(id) {
  let view = labelViews.get(id);
  if (view) return view;
  const { node, events } = labelShell(id);
  const leader = document.createElementNS(SVG_NS, "path");
  leader.setAttribute("class", "nl-leader");
  svg.append(leader);
  node.addEventListener("click", () => {
    if (!view.collapsed) return;
    node.classList.toggle("is-revealed");
  });
  view = { id, node, events, leader, sig: "", a: 0, dx: 0, dy: 0, placed: false, on: false, collapsed: false, leaderOn: false, w: 0, h: 0, flip: null };
  labelViews.set(id, view);
  return view;
}
// Show new contents: kept lines stay, a new line fades in (300ms), the
// label grows to fit (Flip on the events box), never re-rendered.
function setLabelContent(view, content, animate) {
  if (content.sig === view.sig) return false;
  view.sig = content.sig;
  const { events } = view;
  view.flip?.progress(1).kill();
  const state = animate ? Flip.getState(events) : null;
  const keep = new Set(content.items.map((ev) => ev.key));
  for (const line of [...events.children]) if (!keep.has(line.dataset.key)) line.remove();
  const fresh = [];
  content.items.forEach((ev, k) => {
    const newest = k === content.items.length - 1;
    let line = events.querySelector(`[data-key="${ev.key}"]`);
    if (!line) {
      line = eventLine(view.id, ev, newest, newest ? content.more : 0);
      events.append(line);
      fresh.push(line);
    }
    line.classList.toggle("is-old", !newest);
    const more = line.querySelector(".nl-more");
    if (newest && content.more) {
      if (more) more.textContent = `+${content.more}`;
      else line.append(el("span", "nl-more", `+${content.more}`));
    } else more?.remove();
  });
  view.w = view.node.offsetWidth;
  view.h = view.node.offsetHeight;
  if (state) {
    view.flip = Flip.from(state, { duration: sec(LABEL_IN), ease: "ease-in-out", scale: false, simple: true });
    fresh.forEach((line) => gsap.fromTo(line, { opacity: 0 }, { opacity: 1, duration: sec(LABEL_IN), ease: "ease-out" }));
  }
  return true;
}
// The solver's scene under the camera's current pose: the chapter's final
// labelled nodes, its lit lines and Grid tags, and the UI.
function sceneNow(index) {
  const { lit, tags } = chapterContent(index);
  const tagBoxes = tags.map((tag) => {
    const p = grid.screenOf(tag.at);
    return p && tag.node ? { x0: p.x + tag.dx, y0: p.y + tag.dy, x1: p.x + tag.dx + tag.node.offsetWidth, y1: p.y + tag.dy + tag.node.offsetHeight } : null;
  }).filter(Boolean);
  return labelScene(index, finalLabelIds(index), lit, tagBoxes);
}
function solveRun(index, position, views) {
  const pose = keys[index];
  if (!pose) return;
  const result = grid.withPose(pose, () => {
    const scene = sceneNow(index);
    const items = views.map((view) => ({ id: view.id, w: view.w, h: view.h, last: lastChange(index, view.id, position) }));
    const spots = solveLabels(scene, items, { collapse: isMobile() });
    const anchors = new Map(views.map((view) => [view.id, grid.screenOf(view.id)]));
    return { spots, anchors, scene };
  });
  if (!result) return;
  labelRun.checked = -1; // a fresh solve gets its own stillness check
  const { spots, anchors, scene } = result;
  for (const view of views) {
    const spot = spots.get(view.id);
    const anchor = anchors.get(view.id);
    // No slot under this framing (Iteration 22): the label fades out instead
    // of keeping an offset from an earlier solve.
    view.invalid = !spot || !anchor;
    if (view.invalid) continue;
    if (spot.collapsed !== view.collapsed) {
      view.collapsed = spot.collapsed;
      view.node.classList.toggle("is-collapsed", spot.collapsed);
      view.node.classList.remove("is-revealed");
    }
    view.leaderOn = spot.leader;
    view.cost = spot.cost;
    view.solved = { ...spot.box, ax: anchor.x, ay: anchor.y, order: spots.order?.map((item) => item.id).join(">") };
    const dx = spot.box.x0 - anchor.x;
    const dy = spot.box.y0 - anchor.y;
    gsap.killTweensOf(view, "dx,dy");
    if (!view.placed || motion.reduced) {
      view.dx = dx;
      view.dy = dy;
      view.placed = true;
    } else if (Math.abs(view.dx - dx) > 0.5 || Math.abs(view.dy - dy) > 0.5) {
      view.moving = true;
      gsap.to(view, { dx, dy, duration: sec(LABEL_MOVE), ease: "ease-in-out", onComplete: () => { view.moving = false; } });
    } else view.moving = false;
  }
  if (DEBUG_LABELS_DRAW) drawLabelDebug(scene, spots);
}
// Each frame: which labels show, their contents, and where they are drawn.
function renderLabels(index, position, alpha) {
  const on = mergedChapter(index) && Boolean(keys[index]);
  const want = on ? labelIds(index, position) : new Set();
  const animate = !motion.reduced;
  let dirty = labelRun.index !== index || labelRun.keysFor !== keysBuiltFor;
  // Iteration 22: a new step (a hop, a message, a reply: the conversation
  // column changes with it) re-runs the overlap check once the camera is
  // still; never on tilt (Iteration 20).
  const step = on ? stepCount(index, position) : -1;
  if (step !== labelRun.step) { labelRun.step = step; labelRun.checked = -1; }
  for (const id of want) {
    const view = labelView(id);
    if (view.invalid || view.stray) continue; // until the next solve
    if (!view.on) {
      view.on = true;
      view.placed = false;
      dirty = true;
      gsap.killTweensOf(view, "a");
      if (animate) gsap.to(view, { a: 1, duration: sec(LABEL_IN), ease: "ease-out" });
      else view.a = 1;
    }
    if (setLabelContent(view, labelItems(index, id, position), animate && view.a > 0.05)) dirty = true;
  }
  for (const view of labelViews.values()) {
    // Off the current path / deck, or no valid slot (or a stray): fade out.
    if (!view.on || (want.has(view.id) && !view.invalid && !view.stray)) continue;
    view.on = false;
    gsap.killTweensOf(view, "a");
    if (animate) gsap.to(view, { a: 0, duration: sec(FADE_OUT), ease: "ease-in" });
    else view.a = 0;
  }
  const shown = [...labelViews.values()].filter((view) => view.on);
  // Re-solve when the set of labels, a size or the framing changes.
  const sig = shown.map((view) => `${view.id}:${view.w}x${view.h}`).join("|");
  if (sig !== labelRun.sig) dirty = true;
  if (dirty) {
    // A fresh solve gives invalid or stray labels another chance.
    for (const view of labelViews.values()) if (view.invalid || view.stray) {
      view.invalid = view.stray = false;
      if (want.has(view.id) && !view.on) {
        const content = labelItems(index, view.id, position);
        view.on = true;
        view.placed = false;
        setLabelContent(view, content, false);
        gsap.killTweensOf(view, "a");
        if (animate) gsap.to(view, { a: 1, duration: sec(LABEL_IN), ease: "ease-out" });
        else view.a = 1;
        shown.push(view);
      }
    }
    if (shown.length) solveRun(index, position, shown);
  }
  labelRun.index = index;
  labelRun.keysFor = keysBuiltFor;
  labelRun.sig = sig;

  for (const view of labelViews.values()) {
    const a = view.a * alpha;
    const point = a > 0.002 ? grid.screenOf(view.id) : null;
    if (!point) {
      if (view.node.style.visibility !== "hidden") {
        view.node.style.visibility = "hidden";
        view.node.style.opacity = "0";
        view.leader.style.opacity = "0";
      }
      if (!view.on && view.a <= 0.002 && view.sig) {
        // Gone: reset, so it comes back fresh.
        view.events.textContent = "";
        view.sig = "";
        view.collapsed = false;
        view.node.classList.remove("is-collapsed", "is-revealed");
      }
      continue;
    }
    // Iteration 20: the node's projected point under this frame's pose plus
    // the label's slot, at sub-pixel precision (no rounding), so the label
    // moves with the Grid in the same frame.
    const x = point.x + view.dx;
    const y = point.y + view.dy + (1 - view.a) * (view.on ? RISE * 0.5 : 0);
    view.node.style.visibility = "visible";
    view.node.style.opacity = a.toFixed(3);
    view.node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    view.x = x; // as drawn (07's snippet chips keep clear of it)
    view.y = y;
    view.node.style.pointerEvents = view.collapsed ? "auto" : "";
    // Leader: from the label's nearest edge to the node. Shown whenever the
    // label is drawn away from its node, also while it eases to a new spot.
    const nb = nodeOutline(view.id);
    const w = view.collapsed ? 8 : view.w;
    const h = view.collapsed ? 8 : view.h;
    const gap = nb ? Math.hypot(Math.max(nb.x0 - x - w, x - nb.x1, 0), Math.max(nb.y0 - y - h, y - nb.y1, 0)) : Infinity;
    if (view.on && !view.leaderOn && !view.moving && gap > LABEL_FAR && view.a > 0.98) {
      // Guard: a label at rest, without a leader line, further from its node
      // than any leader would reach, is a stray: hidden, never left behind.
      view.stray = true;
      view.on = false;
      gsap.killTweensOf(view, "a");
      if (animate) gsap.to(view, { a: 0, duration: sec(FADE_OUT), ease: "ease-in" });
      else view.a = 0;
      if (DEBUG_LABELS) console.warn(`[labels] stray ${view.id}: ${Math.round(gap)}px from its node without a leader, hidden (${sections[index].eyebrow}, t=${Math.round(position - chapterStart[index])})`);
    }
    if (view.leaderOn || gap > LABEL_ATTACH) {
      if (nb) {
        const tx = clamp((x + x + w) / 2, nb.x0, nb.x1);
        const ty = clamp((y + y + h) / 2, nb.y0, nb.y1);
        const sx = clamp(tx, x, x + w);
        const sy = clamp(ty, y, y + h);
        view.leader.setAttribute("d", `M${sx.toFixed(1)},${sy.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)}`);
      }
      view.leader.style.opacity = a.toFixed(3);
    } else if (view.leader.style.opacity !== "0") view.leader.style.opacity = "0";
  }
  appRoot.classList.toggle("merged-labels", on);
  if (on && shown.length) recheckLabels(index, shown);
  if (DEBUG_LABELS) checkLabels(index);
}

// Iteration 20: placement is solved only when the label set changes (a
// label appears, an event arrives, chapter change, resize), never on camera
// tilt or pan: each label keeps its slot and follows its node. Once the
// camera has been still for RECHECK_MS, the labels are checked once under
// the current pose (hysteresis: once per stillness, never while moving); a
// label moves (300ms ease) only if it really overlaps another label, a lit
// node, a tag, the UI itself (not its 16px padding) or the 16px screen
// edges, and the solver has a clearer spot for it; a clear label never moves.
const RECHECK_MS = 400;
const camStill = () => performance.now() - still.since >= RECHECK_MS;
function recheckLabels(index, shown) {
  if (!camStill() || labelRun.checked === still.since) return;
  if (cam.k < 1 || exits.size || views.now < 1 || views.old > 0.002 || (trans.fromPose && cam.k < 1)) return;
  const list = shown.filter((view) => !view.collapsed);
  // Labels at rest: fully in, not easing to a spot, not growing (Flip).
  if (list.some((view) => view.a < 1 || view.moving || view.flip?.isActive())) return;
  labelRun.checked = still.since;
  const scene = sceneNow(index);
  const at = new Map();
  for (const view of list) {
    const anchor = grid.screenOf(view.id);
    const nb = nodeOutline(view.id);
    // As drawn this frame (fractional size included), like the debug check.
    const r = view.node.getBoundingClientRect();
    if (anchor && nb) at.set(view.id, { anchor, nb, box: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } });
  }
  const live = list.filter((view) => at.has(view.id));
  const real = (view, others) => {
    const { box } = at.get(view.id);
    // The UI areas carry the solver's 16px padding; a real overlap is with
    // the element itself (the 16px screen edges stay as they are).
    return scene.hard.some((b) => boxHit(box, b.name === "edge" ? b : grow(b, -LABEL_EDGE)))
      || scene.nodes.some((n) => n.id !== view.id && boxHit(box, n))
      || others.some((other) => other !== view && boxHit(box, at.get(other.id).box));
  };
  const bad = live.filter((view) => real(view, live));
  if (!bad.length) return;
  // The clear labels stay where they are; the overlapping ones are placed
  // around them, the most recently lit first.
  const placed = live.filter((view) => !bad.includes(view)).map((view) => ({ box: at.get(view.id).box }));
  const position = chapterStart[index] + chapterTime();
  bad.sort((p, q) => lastChange(index, q.id, position) - lastChange(index, p.id, position));
  for (const view of bad) {
    const { anchor, nb, box } = at.get(view.id);
    const spot = placeLabel(view.id, nb, view.w, view.h, scene, placed);
    if (spot.cost < spotCost(box, scene, placed, view.id)) {
      view.leaderOn = spot.leader;
      view.cost = spot.cost;
      view.moving = true;
      gsap.killTweensOf(view, "dx,dy");
      const dx = spot.box.x0 - anchor.x, dy = spot.box.y0 - anchor.y;
      if (motion.reduced) { view.dx = dx; view.dy = dy; view.moving = false; }
      else gsap.to(view, { dx, dy, duration: sec(LABEL_MOVE), ease: "ease-in-out", onComplete: () => { view.moving = false; } });
      placed.push({ box: spot.box });
    } else placed.push({ box });
  }
}

// ?debug=labels: candidate boxes, obstacles and leaders; any overlap is
// logged once (`[labels]`), and `window.__labels.overlaps()` lists them.
let labelDebugLayer = null;
function drawLabelDebug(scene, spots) {
  if (!labelDebugLayer) {
    labelDebugLayer = el("div", "stage-debug label-debug");
    appRoot.append(labelDebugLayer);
  }
  labelDebugLayer.textContent = "";
  const rect = (b, cls) => {
    const node = el("div", cls);
    Object.assign(node.style, { left: `${b.x0}px`, top: `${b.y0}px`, width: `${Math.max(1, b.x1 - b.x0)}px`, height: `${Math.max(1, b.y1 - b.y0)}px` });
    labelDebugLayer.append(node);
  };
  for (const a of scene.hard) if (a.x1 - a.x0 < 3000 && a.y1 - a.y0 < 3000) rect(a, "debug-area");
  for (const n of scene.nodes) rect(n, "debug-lit");
  // Iteration 23: each label's own node outline.
  for (const id of spots.keys()) {
    const nb = nodeOutline(id);
    if (nb) rect(nb, "debug-own");
  }
  for (const s of spots.values()) {
    for (const b of s.tried || []) rect(b, "debug-try");
    rect(s.box, s.leader ? "debug-leader" : "debug-spot");
  }
  const lines = document.createElementNS(SVG_NS, "svg");
  lines.setAttribute("class", "debug-svg");
  for (const [p, q] of scene.segments) {
    const l = document.createElementNS(SVG_NS, "line");
    Object.entries({ x1: p.x, y1: p.y, x2: q.x, y2: q.y }).forEach(([k, v]) => l.setAttribute(k, v));
    lines.append(l);
  }
  labelDebugLayer.append(lines);
}
const labelLog = new Set();
const labelCheck = { list: [] };
// Measured on screen: each shown label against the others, the UI (copy,
// column, header, bottom row, 16px edges) and the lit nodes.
function checkLabels(index) {
  // Only once the camera has settled on the chapter's framing.
  if (cam.k < 1 || exits.size || (trans.fromPose && views.now < 1)) return;
  // Not while the camera tilts or pans (Iteration 20: re-checked once still).
  if (!camStill()) return;
  // Labels at rest only (fully in, not easing to a new spot).
  const shown = [...labelViews.values()].filter((v) => v.on && v.a > 0.98 && !v.moving);
  const chips = traceEls.filter(({ node }) => node.style.visibility === "visible" && Number(node.style.opacity) > 0.98).map(({ node, trace }) => ({ id: `chip ${trace.name}`, node }));
  const boxes = [...shown.map((v) => ({ id: v.id, node: v.node })), ...chips].map(({ id, node }) => {
    const r = node.getBoundingClientRect();
    return { id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  });
  const ui = [];
  const add = (node, name) => { const r = node?.getBoundingClientRect(); if (r && r.width) ui.push({ id: name, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); };
  add(chapterEls[index].inner, "copy");
  if (sections[index].bubbles !== false) { const f = feedBox(); if (f) ui.push({ id: "conversation", x0: f.left, y0: f.top, x1: f.right, y1: f.bottom }); }
  add($(".brand"), "header");
  add($(".header-actions"), "header");
  add($("#op-progress"), "bottom row");
  if (getComputedStyle(replayButton).visibility !== "hidden") add(replayButton, "bottom row");
  add(pill, "bottom row");
  const W = window.innerWidth, H = window.innerHeight;
  const lit = [...labelIds(index, chapterStart[index] + chapterTime())].map((id) => ({ id: `node ${id}`, ...(nodeOutline(id) || {}) })).filter((b) => Number.isFinite(b.x0));
  const list = [];
  boxes.forEach((a, i) => {
    boxes.slice(i + 1).forEach((b) => { if (boxHit(a, b)) list.push(`${a.id} × ${b.id}`); });
    ui.forEach((b) => { if (boxHit(a, b)) list.push(`${a.id} × ${b.id}`); });
    if (a.x0 < LABEL_EDGE - 0.5 || a.y0 < LABEL_EDGE - 0.5 || a.x1 > W - LABEL_EDGE + 0.5 || a.y1 > H - LABEL_EDGE + 0.5) list.push(`${a.id} × edge`);
    lit.forEach((b) => { if (b.id !== `node ${a.id}` && boxHit(a, b)) list.push(`${a.id} × ${b.id}`); });
  });
  // Iteration 23: no label covers a lit line of the current hop (the latest
  // hop drawn; its own node's stretch of a line excepted), and none sits further than
  // LABEL_MAX_GAP from its node's outline (LABEL_LEADER with a leader line;
  // the Orchestrator ORCH_OVER).
  const position = chapterStart[index] + chapterTime();
  const started = sectionHops[index].filter((entry) => entry.start <= position);
  const segs = [];
  for (const entry of started.slice(-1)) {
    const path = grid.screenPath(entry.hop[0], entry.hop[1]);
    for (let i = 1; i < path.length; i += 1) segs.push([path[i - 1], path[i]]);
  }
  const inside = (p, b) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;
  for (const v of shown) {
    const r = v.node.getBoundingClientRect();
    const box = { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
    const nb = nodeOutline(v.id);
    if (!nb) continue;
    const covers = segs.some(([p, q]) => {
      const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 2));
      for (let k = 0; k <= n; k += 1) {
        const pt = { x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n };
        if (inside(pt, box) && !inside(pt, nb)) return true;
      }
      return false;
    });
    if (covers) list.push(`${v.id} × lit line`);
    const gap = boxGap(box, nb);
    const max = v.id === "engine" ? ORCH_OVER : v.leaderOn ? LABEL_LEADER : LABEL_MAX_GAP;
    if (gap > max + 1) list.push(`${v.id} far: ${Math.round(gap)}px from its node`);
  }
  labelCheck.list = list;
  for (const hit of list) {
    const key = `${sections[index].id}|${W}|${hit}`;
    if (labelLog.has(key)) continue;
    labelLog.add(key);
    console.warn(`[labels] ${sections[index].eyebrow} at ${W}px: ${hit} (t ${Math.round(chapterTime())}ms)`);
  }
}

// Chapter 09: two folder cards and the shared tool.
const foldersView = el("div", "front-view folders-view");
const folderRow = el("div", "folder-row");
const folderCards = STORY.folders.map((folder) => {
  const card = el("div", "card folder");
  const head = el("p", "folder-path");
  head.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 14 12" aria-hidden="true"><path d="M1 2.5h4l1.2 1.3H13V10.5H1z"/></svg>');
  head.append(folder.path);
  const list = el("ul", "lines");
  folder.items.forEach((item) => list.append(el("li", "", item)));
  card.append(head, list, el("p", "owner", `Owner · ${folder.owner}`));
  folderRow.append(card);
  return { card, folder };
});
const toolCard = el("div", "card shared-tool");
toolCard.append(el("span", "folder-name", STORY.sharedTool.name), el("span", "note", STORY.sharedTool.note),
  el("span", "note-short", STORY.sharedTool.noteShort)); // mobile: "Verify customer · shared tool"
foldersView.append(folderRow, toolCard);
layer.append(foldersView);
const OWNER_GAP = 6 + 0.75; // 6px gap at each end, plus the 1.5px line's round cap
const ownerLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
ownerLine.setAttribute("class", "owner-line");
svg.append(ownerLine);

// Chapter 11: one centred column of conversations scrolling up endlessly,
// simulate → live → next version. Cards are recycled, never duplicated:
// enough cards to cover the column plus two below it sit in one wrapper
// that moves up at 22px/s (translate3d from the GSAP ticker, time-based;
// the ticker stops in a hidden tab). Each card has its own offset in the
// wrapper; once a card has fully passed the top it is filled with the next
// item of the cycle and moved below the last card (offset + stack height,
// no reflow of the others). Only off-screen cards are ever changed. A focus
// band in the middle brightens the card passing it (0.45 → 1, scale 0.98 →
// 1) and pops its result mark in (200ms); the caption above the column
// follows the card in focus: "SIMULATED · v1.4", "LIVE · v1.4",
// "LIVE · v1.4 → v1.5" (a flagged card), "SIMULATED · v1.5".
const convosView = el("div", "front-view convos-view");
const convoCaption = el("p", "convo-caption");
const capPhase = el("span", "cap-box cap-phase");
const capVer = el("span", "cap-box cap-ver");
const capNext = el("span", "cap-box cap-next");
convoCaption.append(capPhase, el("span", "cap-sep", " · v"), capVer, capNext);
const convoColumn = el("div", "convo-col");
const convoTrack = el("div", "convo-track");
convoColumn.append(convoTrack);
convosView.append(convoCaption, convoColumn);
layer.append(convosView);
const CONVO_SPEED = 22; // px/s, upwards
const CONVO_GAP = 14;
const { CYCLE } = STORY;
const CYCLE_LEN = CYCLE.simulated + CYCLE.live;
// Each phase draws from its own pairs (story `phase`), in order, so a pair
// always shows in a phase that fits it, whatever the pool's length.
const POOLS = {
  simulated: STORY.convos.filter((convo) => convo.phase === "simulated"),
  live: STORY.convos.filter((convo) => convo.phase === "live"),
};
// Cycles until every pair of both phases has shown (the probe for the pitch).
const POOL_CYCLES = Math.ceil(Math.max(POOLS.simulated.length / CYCLE.simulated, POOLS.live.length / CYCLE.live));
// Version of cycle n (n = 0 is CYCLE.start): 1.4, 1.5, … 1.9, 2.0.
function versionText(n) {
  const tenths = Math.round(CYCLE.start * 10) + n;
  return `${Math.floor(tenths / 10)}.${((tenths % 10) + 10) % 10}`;
}
// Item `seq` of the endless sequence (negative: the cycle before v1.4).
function cycleItem(seq) {
  const n = Math.floor(seq / CYCLE_LEN);
  const pos = seq - n * CYCLE_LEN;
  const phase = pos < CYCLE.simulated ? "simulated" : "live";
  const list = POOLS[phase];
  const k = phase === "simulated" ? n * CYCLE.simulated + pos : n * CYCLE.live + pos - CYCLE.simulated;
  const convo = list[((k % list.length) + list.length) % list.length];
  const flagged = phase === "live" && convo.result === "review";
  return { ...convo, seq, phase, version: versionText(n), next: flagged ? versionText(n + 1) : "" };
}
const RESULT_LABEL = { pass: "Passed", fail: "Failed", review: "Flagged for review" };
function convoCard() {
  const card = el("div", "card convo");
  const text = el("div", "convo-text");
  const tags = el("div", "convo-tags");
  const phase = el("span", "convo-phase");
  const next = el("span", "convo-next");
  tags.append(phase, next);
  const user = el("p", "convo-user");
  const reply = el("p", "convo-reply");
  text.append(tags, user, reply);
  const mark = el("span", "convo-mark");
  card.append(text, mark);
  convoTrack.append(card);
  return { card, phase, next, user, reply, mark, item: null, y: 0, h: 0, f: -1, focus: undefined, painted: NaN };
}
// Fill a card (off screen only) with an item; the still column measures it.
function fillCard(c, item, measure = true) {
  c.item = item;
  c.phase.textContent = item.phase === "simulated" ? "SIMULATED" : "LIVE";
  c.next.textContent = item.next ? `→ v${item.next}` : "";
  c.next.hidden = !item.next;
  c.user.textContent = `“${item.user}”`;
  // The part that points to something (story pool `link`) as a link.
  const at = item.link ? item.reply.indexOf(item.link) : -1;
  if (at >= 0) c.reply.replaceChildren(item.reply.slice(0, at), el("span", "convo-link", item.link), item.reply.slice(at + item.link.length));
  else c.reply.textContent = item.reply;
  c.card.classList.toggle("is-reviewed", item.result === "review");
  c.mark.className = `convo-mark is-${item.result}`;
  c.mark.setAttribute("aria-label", RESULT_LABEL[item.result]);
  gsap.killTweensOf(c.mark);
  gsap.set(c.mark, { opacity: 0, scale: 0.4 });
  c.f = -1;
  c.focus = undefined;
  if (measure) c.h = c.card.offsetHeight;
}
const wall = { on: false, mode: "", ready: false, cards: [], y: 0, h: 0, seq: 0, caption: "", gap: CONVO_GAP, fit: null, pitch: 0, cardH: 0, count: 0, offset: 0 };
const stackBottom = () => {
  const last = wall.cards[wall.cards.length - 1];
  return last ? last.y + last.h + wall.gap : 0;
};
function addCard() {
  const c = convoCard();
  const y = stackBottom();
  fillCard(c, cycleItem(wall.seq++));
  c.y = y;
  wall.cards.push(c);
}
function clearWall() {
  for (const c of wall.cards) { gsap.killTweensOf(c.mark); c.card.remove(); }
  wall.cards = [];
  wall.ready = false;
  wall.caption = "";
  wall.pitch = 0; // the next layout starts at Simulated v1.4 again
  convoTrack.style.transform = "";
}
// The running loop: every card has the same height (the tallest item of the
// pool), so one value places them all. With pitch p, n cards and the loop
// offset o (growing 22px/s): y_i = ((i·p − o) mod n·p) − p, and card i shows
// item i − lap·n of the endless sequence, where lap = floor((i·p − o) / n·p).
// A card's lap changes only when its y wraps, from just above the column's
// top (fully past the mask) to below its bottom, and it is refilled in that
// same tick, before the frame is painted. n covers the column plus two
// cards, so a wrapping card is never visible. Laid out again on the first
// run, a resize or late fonts (the item in the focus band keeps its place);
// the first run starts with Simulated v1.4 in the focus band.
function layoutWall() {
  const h = convoColumn.clientHeight;
  if (!h) return false;
  const resumeAt = wall.pitch ? (wall.h / 2 - wall.cardH / 2 + wall.pitch + wall.offset) / wall.pitch : 0;
  clearWall();
  wall.h = h;
  // The tallest card of the pool (both phases, flagged or not) sets the pitch.
  const probe = convoCard();
  let cardH = 0;
  for (let seq = 0; seq < POOL_CYCLES * CYCLE_LEN; seq += 1) {
    fillCard(probe, cycleItem(seq));
    cardH = Math.max(cardH, probe.h);
  }
  probe.card.remove();
  wall.cardH = Math.ceil(cardH);
  wall.pitch = wall.cardH + wall.gap;
  wall.count = Math.ceil(h / wall.pitch) + 2;
  wall.offset = resumeAt * wall.pitch - (h / 2 - wall.cardH / 2 + wall.pitch);
  for (let i = 0; i < wall.count; i += 1) {
    const c = convoCard();
    c.card.style.height = `${wall.cardH}px`;
    c.lap = NaN;
    wall.cards.push(c);
  }
  wall.ready = true;
  return true;
}
// Reduced motion: a still column with one full cycle (v1.4), every mark
// shown; caption "LIVE · v1.4 → v1.5". Tighter cards, no mask, and the
// stack scales down (if needed) to fit the column, centred.
function layoutStill() {
  const h = convoColumn.clientHeight;
  if (!h) return false;
  clearWall();
  wall.h = h;
  wall.seq = 0;
  while (wall.seq < CYCLE_LEN) addCard();
  const height = stackBottom() - wall.gap;
  const scale = Math.min(1, h / height);
  wall.fit = { scale, top: Math.round((h - height * scale) / 2) };
  wall.y = 0;
  wall.ready = true;
  return true;
}
function setCaption(item, animate) {
  const key = `${item.phase}|${item.version}|${item.next}`;
  if (key === wall.caption) return;
  const first = !wall.caption;
  wall.caption = key;
  const d = (value) => (animate && !first ? sec(value) : 0);
  swapBox(capPhase, item.phase === "simulated" ? "SIMULATED" : "LIVE",
    [{ opacity: 0 }, { opacity: 1, duration: d(DUR.item), delay: d(DUR.stagger), ease: "ease-out" }],
    { opacity: 0, duration: d(DUR.ui), ease: "ease-in" }, d(DUR.item));
  // The version rolls like the chapter number.
  swapBox(capVer, item.version,
    [{ yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: d(400), ease: "ease-in-out" }],
    { yPercent: -100, opacity: 0, duration: d(400), ease: "ease-in-out" }, d(400));
  swapBox(capNext, item.next ? ` → v${item.next}` : "",
    [{ opacity: 0 }, { opacity: 1, duration: d(DUR.item), delay: d(DUR.stagger), ease: "ease-out" }],
    { opacity: 0, duration: d(DUR.ui), ease: "ease-in" }, d(DUR.item));
}
// A caption box swaps its text (old leaves, new enters) while its width
// eases to the new text's, so the words after it slide instead of jumping.
function swapBox(box, text, enter, leave, duration) {
  box.querySelectorAll(".is-leaving").forEach((node) => { gsap.killTweensOf(node); node.remove(); });
  const old = box.lastElementChild;
  if ((old?.textContent ?? "") === text && old) return;
  const from = box.getBoundingClientRect().width;
  const next = el("span", "", text);
  box.append(next);
  if (old) {
    old.classList.add("is-leaving");
    gsap.to(old, { ...leave, onComplete: () => old.remove() });
  }
  gsap.fromTo(next, enter[0], enter[1]);
  const to = next.getBoundingClientRect().width;
  gsap.fromTo(box, { width: from }, { width: to, duration, ease: "ease-in-out", clearProps: "width" });
}
// The still column (reduced motion): scaled to fit, every card in focus.
function paintWall() {
  convoTrack.style.transform = wall.fit ? `translate3d(0, ${wall.fit.top}px, 0) scale(${wall.fit.scale.toFixed(4)})` : "";
  for (const c of wall.cards) {
    c.card.style.opacity = "1";
    c.card.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0)`;
    gsap.set(c.mark, { opacity: 1, scale: 1 });
  }
  setCaption(wall.cards.find((c) => c.item.next)?.item || wall.cards[0].item, false);
}
// One ticker callback per frame: offset, wrap, refill and every card's
// transform and opacity, with no layout reads or writes. dt is capped so a
// returning tab does not skip ahead.
function wallTick(time, deltaTime) {
  if (wall.hold) return; // paused while the contact form is open
  if (!wall.ready && !layoutWall()) return;
  wall.offset += (Math.min(deltaTime, 250) / 1000) * CONVO_SPEED;
  const { pitch, count, h } = wall;
  const span = pitch * count;
  const middle = h / 2;
  const reach = Math.max(70, h * 0.2);
  let best = null;
  let bestF = 0.6;
  wall.cards.forEach((c, i) => {
    const u = i * pitch - wall.offset;
    const lap = Math.floor(u / span);
    const y = u - lap * span - pitch;
    if (lap !== c.lap) {
      // Wrapped (or first run): refill only while fully out of sight.
      c.lap = lap;
      fillCard(c, cycleItem(i - lap * count), false);
      c.painted = NaN;
    }
    const f = smooth(1 - Math.abs(y + wall.cardH / 2 - middle) / reach);
    if (f > bestF) { best = c; bestF = f; }
    if (c.painted !== y) {
      c.painted = y;
      c.card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${(0.98 + 0.02 * f).toFixed(4)})`;
    }
    if (Math.abs(f - c.f) >= 0.004) {
      c.f = f;
      c.card.style.opacity = (0.45 + 0.55 * f).toFixed(3);
    }
    const focus = f > 0.6;
    if (focus !== c.focus) {
      c.focus = focus;
      gsap.to(c.mark, { opacity: focus ? 1 : 0, scale: focus ? 1 : 0.4, duration: sec(DUR.ui), ease: focus ? "ease-out" : "ease-in", overwrite: "auto" });
    }
  });
  if (best) setCaption(best.item, true);
  if (DEBUG_STAGE) wallLog(time);
}
// ?debug=stage: a per-frame check that no visible card changes text or
// jumps (window.__promo.wallLog).
const wallTrace = { frames: 0, bad: [], last: new Map() };
function wallLog(time) {
  wallTrace.frames += 1;
  const top = 0, bottom = wall.h;
  wall.cards.forEach((c, i) => {
    const y = c.painted;
    const visible = y + wall.cardH > top && y < bottom;
    const text = c.user.textContent;
    const prev = wallTrace.last.get(i);
    if (prev && visible) {
      if (prev.text !== text) wallTrace.bad.push({ time, i, kind: "text changed while visible", y });
      else if (Math.abs(prev.y - y) > 10) wallTrace.bad.push({ time, i, kind: "jump", from: prev.y, to: y });
    }
    wallTrace.last.set(i, { y, text });
  });
}
// Runs only while chapter 11 is shown; reduced motion shows a still column.
function setWall(on) {
  const mode = motion.reduced ? "still" : "run";
  if (on && mode !== wall.mode) {
    clearWall();
    wall.mode = mode;
    wall.gap = mode === "still" ? 8 : CONVO_GAP;
    wall.fit = null;
    convosView.classList.toggle("is-still", mode === "still");
  }
  if (on && mode === "still" && !wall.ready && layoutStill()) paintWall();
  const run = on && mode === "run";
  if (run === wall.on) return;
  wall.on = run;
  // No lag smoothing while the loop runs: time stays real, so a slow frame
  // is not followed by a catch-up jump (restored to GSAP's default after).
  if (run) { gsap.ticker.lagSmoothing(0); gsap.ticker.add(wallTick); }
  else { gsap.ticker.remove(wallTick); gsap.ticker.lagSmoothing(500, 33); }
}
// Replay: the loop starts again from Simulated v1.4 (the column is hidden
// at that moment, it fades in with the story).
function resetWall() {
  clearWall();
  if (wall.mode === "still" && layoutStill()) paintWall();
}
const remeasureWall = () => {
  if (wall.mode === "still") { if (wall.cards.length) resetWall(); return; }
  wall.ready = false;
};
window.addEventListener("resize", remeasureWall);
document.fonts?.ready.then(remeasureWall);

// Chapter 11: the column, centred in the stage area (right of the copy),
// 420px wide at 1440 and scaling with the overlay scale.
function placeConvos(view) {
  const m = metrics();
  if (m.mobile || m.tablet) {
    // Mobile: the column at full width (cards 330px), between the header
    // and the copy, the phase caption above it.
    // Iteration 16: the caption and column as one block, midway between
    // the header and the copy (at most 460px tall, 24px clear of both).
    // Tablet (Iteration 17): the same, cards 420px, at most 560px tall.
    const width = Math.min(m.tablet ? 420 : 330, m.width - 2 * m.margin);
    const copy = chapterEls[current]?.inner.getBoundingClientRect();
    const copyTop = copy && copy.height ? copy.top : m.height * 0.7;
    const room = copyTop - m.header;
    const height = Math.min(room - 48, m.tablet ? 560 : 460);
    const top = m.header + (room - height) / 2;
    view.style.left = `${Math.round((m.width - width) / 2)}px`;
    view.style.width = `${Math.round(width)}px`;
    view.style.top = view.style.bottom = ""; // desktop's inline values
    view.style.setProperty("--m-top", `${Math.round(top)}px`);
    view.style.setProperty("--m-bottom", `${Math.round(m.height - top - height)}px`);
    return;
  }
  const x0 = m.margin + m.copy + 40;
  const x1 = m.width - m.margin;
  const width = Math.min(420 * m.s, x1 - x0);
  const left = `${Math.round(x0 + (x1 - x0 - width) / 2)}px`;
  if (view.style.left !== left) view.style.left = left;
  view.style.width = `${Math.round(width)}px`;
  // Iteration 16: the caption and column fill the stage's height (header
  // + 24px to the bottom row − 24px), so the block sits on its centre.
  const top = `${Math.round($(".site-header").getBoundingClientRect().bottom + STAGE_PAD)}px`;
  const bottom = `${Math.round(window.innerHeight - progressNav.getBoundingClientRect().top + STAGE_PAD)}px`;
  if (view.style.top !== top) view.style.top = top;
  if (view.style.bottom !== bottom) view.style.bottom = bottom;
}
// Chapter 10: the folder cards, the dotted link and the shared tool are one
// group, centred in the stage area (copy column + 40px to the right margin)
// on the same vertical middle line as the copy.
const FOLDERS_W = 620; // tablet: the group's natural width before scaling
// Mobile (Iteration 18, Figma "10 Ownership · 390"): the cards stacked at
// 82% (287px wide at 390), full width minus margins below 360px.
const FOLDER_CARD_W = 350;
const FOLDERS_MOBILE_K = 0.82;
function placeFolders(view, index) {
  const m = metrics();
  if (m.mobile || m.tablet) {
    // Mobile: card_activation, the straight connector, the shared tool
    // pill, then appointments, stacked and centred (promo.css). Tablet: the
    // desktop layout at full size (or what fits). Both centred between the
    // header and the copy.
    const natural = m.mobile ? FOLDER_CARD_W : FOLDERS_W;
    const fit = (m.width - 2 * m.margin) / natural;
    const k = m.mobile ? (m.width < 360 ? fit : Math.min(FOLDERS_MOBILE_K, fit)) : Math.min(1, fit);
    const copy = chapterEls[index].copy.getBoundingClientRect();
    const inner = chapterEls[index].inner.getBoundingClientRect();
    const bottom = inner.height ? inner.top : copy.bottom;
    view.style.width = `${natural}px`;
    view.style.transformOrigin = "0 0";
    view.style.transform = `scale(${k.toFixed(4)})`;
    view.style.left = `${Math.round((m.width - natural * k) / 2)}px`;
    view.style.top = `${Math.round((m.header + bottom) / 2 - (view.offsetHeight * k) / 2)}px`;
    return;
  }
  if (view.style.transform) { view.style.transform = ""; view.style.transformOrigin = ""; }
  const x0 = m.margin + m.copy + 40;
  const x1 = m.width - m.margin;
  const width = Math.min(720 * m.s, x1 - x0);
  view.style.left = `${Math.round(x0 + (x1 - x0 - width) / 2)}px`;
  view.style.width = `${Math.round(width)}px`;
  const copy = chapterEls[index].copy.getBoundingClientRect();
  const mid = (copy.top + copy.bottom) / 2;
  view.style.top = `${Math.round(mid - view.offsetHeight / 2)}px`;
}
const setFade = (node, alpha, rise = true) => {
  node.style.opacity = alpha.toFixed(3);
  if (rise) node.style.setProperty("--rise", `${((1 - alpha) * RISE).toFixed(1)}px`);
};

// Everything that reads the story state: the conversation column, Grid tags,
// summary numbers and the front views (09, 11). `alpha` fades the whole view
// (the outgoing chapter's view fades out on a non-sequential jump).
function renderView(index, position, alpha, reduced, pins = true) {
  const state = stateAt(position);
  // A value's look and alpha, including its fade-out once switched off.
  const view = (key) => {
    if (state[key] !== RESET[key]) return { value: state[key], alpha: state.since[key] === undefined ? 1 : appear(position, state.since[key]) };
    if (state.offAt[key] !== undefined) return { value: state.offVal[key], alpha: vanish(position, state.offAt[key]) };
    return { value: RESET[key], alpha: 0 };
  };

  // Grid tags (hidden over the CTA).
  if (!pins) alpha = 0;
  place(checkEl, "engine", -70, -64, view("check").alpha * alpha * tagGate(state.changed.check, position));
  placeSnippets(position, alpha, reduced);
  const inel = view("ineligible").alpha * tagGate(state.changed.ineligible, position);
  for (const [id, node] of ineligibleEls) place(node, id, -40, 6, inel * alpha);
  // Trace chips: one at a time in path order, each fading and rising in
  // beside its node or line, on a side that is clear (picked once).
  const traces = view("traces");
  if (!traces.value) chipSpots.clear();
  traceEls.forEach(({ node, trace, leader }, i) => {
    const on = i < traces.value;
    const a = on ? traces.alpha * (state.traces && state.traceAt[i] !== undefined ? appear(position, state.traceAt[i]) : 1) : 0;
    let spot = chipSpots.get(i);
    if (!spot && a > 0.002) {
      spot = chipSpot(i, node, trace, index);
      if (spot) chipSpots.set(i, spot);
    }
    const point = place(node, trace.at, spot?.dx || 0, spot?.dy || 0, spot ? a * alpha : 0, { centre: false });
    // A leader line when the solver had to step the chip out.
    if (point && spot?.leader) {
      const x = point.x + spot.dx, y = point.y + spot.dy, w = node.offsetWidth, h = node.offsetHeight;
      const sx = clamp(point.x, x, x + w), sy = clamp(point.y, y, y + h);
      leader.setAttribute("d", `M${sx.toFixed(1)},${sy.toFixed(1)} L${point.x.toFixed(1)},${point.y.toFixed(1)}`);
      leader.style.opacity = (a * alpha).toFixed(3);
    } else leader.style.opacity = "0";
  });

  // Chapter 09: folder cards one after another, then the shared tool.
  const folderAlphas = [view("folder0").alpha, view("folder1").alpha].map((a) => a * alpha);
  const sharedAlpha = view("shared").alpha * alpha;
  const foldersOn = Math.max(...folderAlphas, sharedAlpha) > 0.002;
  foldersView.style.visibility = foldersOn ? "visible" : "hidden";
  foldersView.style.opacity = foldersOn ? "1" : "0";
  if (foldersOn) {
    placeFolders(foldersView, index);
    folderCards.forEach(({ card }, i) => setFade(card, folderAlphas[i] ?? 0));
    setFade(toolCard, sharedAlpha);
    const box = layer.getBoundingClientRect();
    const owner = folderCards.find(({ folder }) => folder.usesShared).card.getBoundingClientRect();
    const tool = toolCard.getBoundingClientRect();
    // Iteration 18: 6px clear of the card and the pill (plus the round
    // cap, so the visible gap is 6px); mobile: straight down from the card's
    // centre, the pill centred under it.
    const x1 = owner.left + owner.width / 2 - box.left;
    const y1 = owner.bottom - box.top + OWNER_GAP;
    const x2 = metrics().mobile ? x1 : tool.left + tool.width / 2 - box.left;
    const y2 = tool.top - box.top - OWNER_GAP;
    ownerLine.setAttribute("d", x1 === x2
      ? `M${x1.toFixed(1)},${y1.toFixed(1)} V${y2.toFixed(1)}`
      : `M${x1.toFixed(1)},${y1.toFixed(1)} V${((y1 + y2) / 2).toFixed(1)} H${x2.toFixed(1)} V${y2.toFixed(1)}`);
  }
  ownerLine.style.opacity = foldersOn ? sharedAlpha.toFixed(3) : "0";

  // Chapter 11: the column fades in and loops.
  const convos = view("convos");
  const convosOn = convos.alpha * alpha > 0.002;
  convosView.style.visibility = convosOn ? "visible" : "hidden";
  convosView.style.opacity = convosOn ? "1" : "0";
  if (convosOn) {
    placeConvos(convosView);
    setFade(convoColumn, convos.alpha * alpha);
    setFade(convoCaption, convos.alpha * alpha, false);
  }
  setWall(convosOn && index === current);

  return state;
}

// ------------------------------------------------------------ life

const pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false };
window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.nx = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.ny = (event.clientY / window.innerHeight) * 2 - 1;
  pointer.inside = true;
});
document.documentElement.addEventListener("pointerleave", () => { pointer.inside = false; });
window.addEventListener("blur", () => { pointer.inside = false; });

const life = { tiltX: 0, tiltY: 0, hover: 0, hero: 1 };
// Mobile hero / CTA (Iteration 15): touch to explore. `tx`/`ty` (−1..1) tilt
// and pan the Grid, `light` (0..1) is the hover light at the finger (x, y).
const touchGrid = { tx: 0, ty: 0, light: 0, x: 0, y: 0, x0: 0, y0: 0, armed: false, mode: "", timer: 0 };
const lively = () => !motion.reduced && !touchQuery.matches && !isMobile();

// Hero motion (Iteration 17), hero only; replaces the Iteration 5 random
// light-ups.
//   Assemble on load (first load on the hero only, about 2s, with the copy
//   reveal): the floor grid draws outward from the Orchestrator (a radius
//   that grows, lines fading in over its soft edge), each node rises and
//   its outline fades in as the radius reaches it, the labels fade in last.
//   Skipped (end state) on a chapter hash or under reduced motion.
//   Orchestrator heartbeat (while the hero is in view): the Orchestrator
//   glows on a 3.6s cycle (full intensity on the beat); on each beat a full
//   Pink 400 ring (line plus soft glow) runs out across the floor, brightening the floor lines, connectors and outlines it
//   passes, fading with distance. Off under reduced motion; the frame loop
//   (and so the beat) stops in a hidden tab.
//   Cursor light: hoverLight (visualizer) brightens floor and nodes around
//   the pointer (170px); nodes within 150px show their label (200ms).
const HERO_BEAT = 3600; // ms per heartbeat
// Iteration 18: full Pink 400 (#E85A91) at full strength, fading with distance.
const RING = { reach: 26, width: 1.8, floor: 1, nodes: 1 }; // world units / strengths
const ASSEMBLE = { ms: 2000, soft: 5 };
const LABEL_NEAR = 150;
// `from` / `soft0`: the radius and soft edge the assembly starts from (the
// intro loader's floor on a hand-over, Iteration 21).
const heroFx = { assemble: 1, reach: 30, beat0: 0, labels: null, from: 0, soft0: ASSEMBLE.soft, handover: false };
function startAssembly({ from = 0, soft = ASSEMBLE.soft, ms = ASSEMBLE.ms } = {}) {
  const engine = grid.nodes.get("engine");
  let far = 0;
  for (const node of grid.nodes.values()) far = Math.max(far, Math.hypot(node.x - (engine?.x || 0), node.y - (engine?.y || 0)));
  // Far enough for every node and the floor's own fade (20.5 units out).
  heroFx.reach = Math.max(far, 20.5 + Math.hypot(engine?.x || 0, engine?.y || 0)) + ASSEMBLE.soft + 1;
  Object.assign(heroFx, { from, soft0: soft });
  gsap.fromTo(heroFx, { assemble: 0 }, { assemble: 1, duration: ms / 1000, ease: "ease-in-out", overwrite: true, onComplete: () => { heroFx.handover = false; } });
  // Labels (node and zone captions) fade in last.
  const labels = $(".grid-labels");
  if (labels) gsap.fromTo(labels, { opacity: 0 }, { opacity: 1, duration: DUR.item / 1000, delay: (ms - 300) / 1000, ease: "ease-out" });
}
function finishAssembly() {
  heroFx.handover = false;
  if (heroFx.assemble >= 1) return;
  gsap.killTweensOf(heroFx);
  heroFx.assemble = 1;
}
// Iteration 21: the intro loader hands over to the hero. The Grid starts from
// the loader's exact view (the Orchestrator centred, same camera, same
// look) while the loader's canvas fades out (300ms); then the camera eases
// out to the hero framing as the rest of the Grid assembles outward from the
// Orchestrator's floor (1.2s). The Orchestrator holds the heartbeat's peak
// (the loader's look) and the heartbeat starts on a beat once the
// assembly is done.
const HANDOVER = { fade: 300, ms: 1200, copy: 0.9 };
function startHandover(view) {
  const target = new THREE.Vector3(...view.target);
  const direction = new THREE.Vector3(Math.cos(view.elevation) / Math.SQRT2, Math.sin(view.elevation), Math.cos(view.elevation) / Math.SQRT2);
  trans.fromPose = { position: target.clone().addScaledVector(direction, view.distance), target, offX: 0, offY: 0 };
  // The loader shows the Orchestrator as the hero does on a heartbeat's
  // peak: it holds that glow (heroMotion) until the heartbeat starts.
  Object.assign(heroFx, { handover: true, assemble: 0, from: view.reveal, soft0: view.soft });
  // The camera holds the loader's view while its canvas fades (300ms), then
  // eases out as the Grid assembles.
  gsap.fromTo(cam, { k: 0 }, { k: 1, duration: HANDOVER.ms / 1000, delay: HANDOVER.fade / 1000, ease: "ease-in-out", overwrite: true });
  gsap.delayedCall(HANDOVER.fade / 1000, () => { if (heroFx.handover) startAssembly({ from: view.reveal, soft: view.soft, ms: HANDOVER.ms }); });
  const labels = $(".grid-labels");
  if (labels) gsap.set(labels, { opacity: 0 });
  // The hero's top fade (under the copy) would cover the centred
  // Orchestrator: it comes in with the camera move.
  gsap.fromTo(topFade, { opacity: 0 }, { opacity: 1, duration: HANDOVER.ms / 1000, delay: HANDOVER.fade / 1000, ease: "ease-in-out" });
}
function heroMotion(now, amount) {
  const engine = grid.nodes.get("engine");
  const origin = { x: engine?.x || 0, z: engine?.y || 0 };
  const glow = new Map();
  const assembling = heroFx.assemble < 1;
  let ring = null;
  if (amount > 0.002 && !motion.reduced && !assembling) {
    if (!heroFx.beat0) heroFx.beat0 = now;
    const p = ((now - heroFx.beat0) % HERO_BEAT) / HERO_BEAT;
    const r = (1 - (1 - p) ** 2) * RING.reach; // fast out, slowing as it fades
    const fadeOut = (1 - p) ** 1.4 * amount;
    ring = { r, w: RING.width, a: RING.floor * fadeOut };
    const band = (x, z) => Math.max(0, 1 - Math.abs(Math.hypot(x - origin.x, z - origin.z) - r) / (RING.width * 1.4)) * RING.nodes * fadeOut;
    for (const node of grid.nodes.values()) {
      const level = band(node.x, node.y);
      if (level > 0.002) glow.set(node.id, level);
    }
    for (const [key, view] of grid.edgeViews) {
      const level = band((view.from.x + view.to.x) / 2, (view.from.y + view.to.y) / 2);
      if (level > 0.002) glow.set(key, level);
    }
    // The Orchestrator's own glow, peaking at full intensity on the beat.
    const breath = (0.2 + 0.8 * (0.5 + 0.5 * Math.cos(p * Math.PI * 2)) ** 2) * amount;
    glow.set("engine", Math.max(glow.get("engine") || 0, breath));
  } else if (assembling && heroFx.handover) {
    // Hand-over: the Orchestrator holds the beat's peak until the heartbeat
    // starts (on a beat), so the lit cube settles without a step.
    glow.set("engine", amount);
    heroFx.beat0 = 0;
  } else if (amount <= 0.002) heroFx.beat0 = 0; // the next visit starts on a beat
  grid.promoGlow = glow;
  grid.promoHero = assembling || ring
    ? { origin, reveal: assembling ? lerp(heroFx.from, heroFx.reach, heroFx.assemble) : 1e6, soft: assembling ? lerp(heroFx.soft0, ASSEMBLE.soft, heroFx.assemble) : ASSEMBLE.soft, ring }
    : null;
}
// Hero and CTA: the labels of nodes within 150px of the cursor (or a held
// finger) show (CSS .is-near, 200ms fade).
function nearLabels(index) {
  const light = grid.hoverLight;
  const on = (index === 0 || Boolean(sections[index]?.cta)) && light && light.amount > 0.4 && heroFx.assemble >= 1;
  const near = new Set();
  if (on) {
    for (const id of grid.nodes.keys()) {
      const b = grid.screenFootprintOf(id);
      if (!b) continue;
      const dx = light.x - clamp(light.x, b.x0, b.x1);
      const dy = light.y - clamp(light.y, b.y0, b.y1);
      if (Math.hypot(dx, dy) < LABEL_NEAR) near.add(id);
    }
  }
  const sig = [...near].join("|");
  if (sig === heroFx.labels) return;
  heroFx.labels = sig;
  for (const [id, view] of grid.nodeViews || []) view.element?.classList.toggle("is-near", near.has(id));
}

// -------------------------------------------------------- chapter player
//
// Every chapter is one GSAP master timeline (buildMaster): the copy reveal
// (SplitText lines) and one story tween of `play.t`, the chapter time in ms.
// The Grid lines, tags, node lighting, conversation column, cards and the
// progress fill all read play.t each frame, so they stay in sync with the
// timeline (labels mark every story step). Navigation is timeline commands:
// fast-forward tweens the timeline's progress to 1 (300ms), Replay restarts
// it, arriving from below jumps it to progress 1, and leaving plays a short
// exit timeline on the outgoing copy while the camera eases (700ms).
let current = -1;
let booted = false;
const play = { t: 0 };
let master = null;
let ffTween = null;
const exits = new Map(); // chapter index → its running exit timeline
let trans = { from: -1, fromCt: 0, fromPose: null, dip: false, fadeOld: false };
let lastPose = null;
let wheelLock = 0;
// Values GSAP tweens on a chapter change and the frame loop reads.
const cam = { k: 1 }; // camera: trans.fromPose → the new framing (eased)
const views = { old: 0, now: 1 }; // Grid tags of the outgoing / incoming view

const bottomRow = $(".bottom-row");
const progressNav = $("#op-progress");
const progressHead = $(".progress-head");
const replayButton = $("#op-replay");
const pill = $("#op-pill");
const gridCanvas = $("#op-grid");
const shades = [$(".stage-shade:not(.is-centred-shade)"), $(".stage-shade.is-centred-shade")];
const topFade = $(".stage-topfade");
const introEl = $(".stage-intro");
const isChapter = (index) => index > 0 && !sections[index].cta;

function chapterTime() {
  return clamp(play.t, -1, sections[current].duration);
}
const playing = () => !motion.reduced && isChapter(current) && master && master.progress() < 1 && !ffTween?.isActive();

// ------------------------------------------------- copy (SplitText)
//
// Headline: lines in masks, each rising from 100% to 0 (700ms ease-out,
// 80ms stagger); the serif accent settles 120ms after its line (y 8 → 0,
// fade in). Body: lines fade and rise 12px (500ms ease-out, 50ms stagger),
// 200ms after the headline. Exit: headline lines up 40% and out, body and
// the rest fade (350ms ease-in, 30ms stagger). SplitText keeps an
// aria-label with the full text and hides the line wrappers from screen
// readers; the copy is re-split on resize and when late fonts arrive.
function splitCopy(entry) {
  // Transforms left from the last exit go first, so the new lines are
  // measured at rest.
  const moved = [entry.head, entry.body, entry.extras, entry.accents?.map((a) => a.em)].flat().filter(Boolean);
  if (moved.length) gsap.set(moved, { clearProps: "transform,willChange" });
  entry.splits?.forEach((split) => split.revert());
  const head = entry.inner.querySelector(".headline");
  const body = entry.inner.querySelector(".body");
  if (entry.bodyText?.includes("\n")) fillBody(body, entry.bodyText);
  const h = SplitText.create(head, { type: "lines", mask: "lines", linesClass: "line", aria: "auto" });
  const b = SplitText.create(body, { type: "lines", linesClass: "line", aria: "auto" });
  entry.splits = [h, b];
  entry.head = h.lines;
  entry.body = b.lines;
  entry.accents = [...head.querySelectorAll("em")].map((em) => ({ em, line: Math.max(0, h.lines.findIndex((line) => line.contains(em))) }));
  entry.extras = [...entry.inner.children].filter((node) => node !== head && node !== body);
}
// The text settles without a twitch: only GSAP moves it (no CSS
// transitions), always on its own GPU layer (force3D: true, so the
// transform never flips from 3D to 2D at the end and re-rasterises), in
// yPercent on the line wrappers, with no overshoot: the end values are
// exactly 0. will-change is on during the reveal only; the split is kept
// until the copy has left, and transforms are cleared after the exit.
const REVEAL = { head: 0, body: 0.2, extras: 0.4 };
const ENTRANCE = { head: 0.2, body: 0.5, extras: 0.75 }; // hero on first load
const TEXT = { force3D: true, ease: "ease-out" };
function revealTargets(entry) {
  return [...entry.head, ...entry.body, ...entry.extras, ...entry.accents.map((a) => a.em)];
}
function addReveal(tl, entry, at) {
  const targets = revealTargets(entry);
  tl.set(entry.copy, { autoAlpha: 1 }, 0);
  tl.set(targets, { willChange: "transform" }, 0);
  tl.fromTo(entry.head, { yPercent: 100, opacity: 1, force3D: true }, { yPercent: 0, duration: 0.7, stagger: 0.08, ...TEXT }, at.head);
  for (const { em, line } of entry.accents) {
    tl.fromTo(em, { yPercent: 15, opacity: 0, force3D: true }, { yPercent: 0, opacity: 1, duration: 0.5, ...TEXT }, at.head + line * 0.08 + 0.12);
  }
  tl.fromTo(entry.body, { yPercent: 50, opacity: 0, force3D: true }, { yPercent: 0, opacity: 1, duration: 0.5, stagger: 0.05, ...TEXT }, at.body);
  if (entry.extras.length) {
    tl.fromTo(entry.extras, { yPercent: 25, opacity: 0, force3D: true }, { yPercent: 0, opacity: 1, duration: 0.5, stagger: 0.06, ...TEXT }, at.extras);
  }
  tl.set(targets, { willChange: "auto" });
  tl.addLabel("revealed");
}
// A chapter's master timeline: copy reveal + the story (play.t, 0 → the
// chapter's duration, linear: story.js already holds every step's time).
// `storyOnly` (Replay): the story runs again, the copy stays as it is.
function buildMaster(index, { delay = 0, entrance = false, paused = false, storyOnly = false } = {}) {
  const section = sections[index];
  const tl = gsap.timeline({ delay, paused, data: { index, entrance, storyOnly } });
  if (!storyOnly) {
    exits.get(index)?.kill();
    exits.delete(index);
    gsap.killTweensOf(chapterEls[index].copy);
    addReveal(tl, chapterEls[index], entrance ? ENTRANCE : REVEAL);
    tl.call(() => setTimeout(flushSplit), null, "revealed");
  }
  tl.fromTo(play, { t: 0 }, { t: section.duration, duration: section.duration / 1000, ease: "none", immediateRender: false }, 0);
  section.steps.forEach((step, i) => tl.addLabel(`${i}-${step.kind}`, step.at / 1000));
  if (motion.reduced) tl.progress(1);
  return tl;
}
// The outgoing copy leaves; returns how long that takes (s).
function exitCopy(index) {
  const entry = chapterEls[index];
  exits.get(index)?.kill();
  const shown = entry.copy.style.visibility && entry.copy.style.visibility !== "hidden" && Number(gsap.getProperty(entry.copy, "opacity")) > 0.01;
  gsap.killTweensOf(entry.copy);
  if (!shown || motion.reduced) {
    gsap.set(entry.copy, { autoAlpha: 0 });
    gsap.set(revealTargets(entry), { clearProps: "transform,willChange" });
    return 0;
  }
  const tl = gsap.timeline({ onComplete: () => { exits.delete(index); flushSplit(); } });
  tl.to(entry.head, { yPercent: -40, opacity: 0, duration: 0.35, ease: "ease-in", stagger: 0.03, force3D: true }, 0);
  tl.to([...entry.body, ...entry.extras], { opacity: 0, duration: 0.35, ease: "ease-in", stagger: 0.03 }, 0);
  tl.set(entry.copy, { autoAlpha: 0 });
  // Gone: round the resting state (the next reveal sets its own start).
  tl.set(revealTargets(entry), { clearProps: "transform,willChange" });
  exits.set(index, tl);
  return tl.duration();
}

// ------------------------------------------------- stage and bottom row

// Chapters 10 and 11 step away from the Grid (dim, blur, recede); the hero
// and CTA swap the copy shade for the centred shade and the top fade.
function stageLook(index, animate) {
  const section = sections[index];
  const centred = index === 0 || Boolean(section.cta);
  const recede = Boolean(section.recede);
  appRoot.classList.toggle("is-centred", centred);
  const look = { duration: animate ? sec(DUR.chapter) : 0, ease: "ease-in-out" };
  gsap.to([gridCanvas, $(".grid-labels")].filter(Boolean), {
    filter: recede ? "blur(3px)" : "blur(0px)", opacity: recede ? (isMobile() ? 0.22 : 0.3) : 1, scale: recede ? 0.94 : 1, ...look,
  });
  gsap.to(topFade, { opacity: centred ? 1 : 0, ...look });
  gsap.to(shades[0], { opacity: centred ? 0 : 1, ...look });
  gsap.to(shades[1], { opacity: centred ? 1 : 0, ...look });
}

// The two bottom corners are shared by the hero and the chapters. Hero ↔ 01
// is one Flip (900ms ease-in-out, reversible): the caption row settles onto
// the track as the track draws in, and the walkthrough pill resizes into
// Back to start while its icon turns into the arrow and its label
// crossfades. Between chapters the number rolls and the name crossfades.
const PILL = {
  watch: { play: { opacity: 1, rotate: 0, scale: 1 }, arrow: { opacity: 0, rotate: 90, scale: 0.7 }, watch: 1, back: 0 },
  back: { play: { opacity: 0, rotate: -90, scale: 0.55 }, arrow: { opacity: 1, rotate: 0, scale: 1 }, watch: 0, back: 1 },
};
const pillParts = { play: pill.querySelector(".play"), arrow: pill.querySelector(".arrow"), watch: pill.querySelector(".is-watch"), back: pill.querySelector(".is-back") };
function setPill(mode, animate) {
  const look = PILL[mode];
  pill.dataset.mode = mode;
  pill.setAttribute("aria-label", mode === "back" ? "Back to start" : "Watch the 2-minute walkthrough");
  pill.href = mode === "back" ? "#" : STORY.VIDEO_URL;
  const turn = { duration: animate ? sec(DUR.morph) : 0, ease: "ease-in-out" };
  const fade = { duration: animate ? sec(DUR.item) : 0, ease: "ease-in-out" };
  for (const key of ["play", "arrow"]) {
    const { opacity, ...transform } = look[key];
    gsap.to(pillParts[key], { ...transform, ...turn });
    gsap.to(pillParts[key], { opacity, ...fade });
  }
  gsap.to(pillParts.watch, { opacity: look.watch, ...fade });
  gsap.to(pillParts.back, { opacity: look.back, ...fade });
}
function setBottom(index, animate) {
  const section = sections[index];
  const mode = index === 0 ? "hero" : section.cta ? "cta" : "chapter";
  if (index === 0 || isChapter(index)) swapLabel(index, animate);
  if (mode === bottomRow.dataset.mode) return;
  const morph = animate ? sec(DUR.morph) : 0;
  const fade = { duration: animate ? sec(DUR.item) : 0, ease: "ease-in-out" };
  const pillMode = mode === "hero" ? "watch" : "back";
  const resize = pill.dataset.mode !== pillMode;
  const spacing = () => {
    const style = getComputedStyle(pill);
    return { paddingLeft: style.paddingLeft, paddingRight: style.paddingRight, columnGap: style.columnGap };
  };
  const spacingBefore = spacing();
  const state = morph ? Flip.getState([progressHead, pill]) : null;
  bottomRow.dataset.mode = mode;
  setPill(pillMode, animate);
  if (state) {
    Flip.from(state, { duration: morph, ease: "ease-in-out" });
    if (resize) gsap.fromTo(pill, spacingBefore, { ...spacing(), duration: morph, ease: "ease-in-out", clearProps: "paddingLeft,paddingRight,columnGap" });
  }
  gsap.to(track, { scaleX: mode === "hero" ? 0 : 1, duration: morph, ease: "ease-in-out" });
  // Replay sits beside the progress row: shown in the chapters only.
  gsap.to(replayButton, { autoAlpha: mode === "chapter" ? 1 : 0, ...fade });
  gsap.to(progressNav, { autoAlpha: mode === "cta" ? 0 : 1, ...fade });
}

// Progress label: "02/11  UNDERSTANDING" (number, count, name) in the
// chapters, the caption in the hero.
function labelParts(index) {
  const match = /^(\d\d) · (.+)$/.exec(sections[index].eyebrow || "");
  if (!match) return { full: sections[index].caption || "" };
  const of = `/${String(chapterCount).padStart(2, "0")}  `;
  const name = match[2].toUpperCase();
  return { num: match[1], of, name, full: `${match[1]}${of}${name}` };
}
function stacked(className, text) {
  const box = el("span", className);
  box.append(el("span", "", text));
  return box;
}
function labelNode(parts) {
  const node = el("span", "label-text");
  node.dataset.full = parts.full;
  if (!parts.num) {
    node.textContent = parts.full;
    return node;
  }
  node.dataset.chapter = "true";
  node.append(stacked("label-num", parts.num), el("span", "label-of", parts.of), stacked("label-name", parts.name));
  return node;
}
// Replace the text in a stacked box: the old span leaves, the new one enters.
function swapIn(box, text, enter, leave) {
  box.querySelectorAll(".is-leaving").forEach((node) => { gsap.killTweensOf(node); node.remove(); });
  const old = box.lastElementChild;
  if (old?.textContent === text) return;
  const next = el("span", "", text);
  box.append(next);
  if (old) {
    old.classList.add("is-leaving");
    gsap.to(old, { ...leave, onComplete: () => old.remove() });
  }
  gsap.fromTo(next, enter[0], enter[1]);
}
function swapLabel(index, animate) {
  const parts = labelParts(index);
  progressLabel.querySelectorAll(":scope > .is-leaving").forEach((node) => { gsap.killTweensOf(node); node.remove(); });
  const cur = progressLabel.lastElementChild;
  if (cur?.dataset.full === parts.full) return;
  const d = (value) => (animate ? sec(value) : 0);
  if (cur?.dataset.chapter && parts.num) {
    // Chapter → chapter: old digits slide up and out, new ones in from
    // below (400ms); the name crossfades. Replay stays put.
    swapIn(cur.querySelector(".label-num"), parts.num,
      [{ yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: d(400), ease: "ease-in-out" }],
      { yPercent: -100, opacity: 0, duration: d(400), ease: "ease-in-out" });
    swapIn(cur.querySelector(".label-name"), parts.name,
      [{ opacity: 0 }, { opacity: 1, duration: d(DUR.item), delay: d(DUR.stagger), ease: "ease-out" }],
      { opacity: 0, duration: d(DUR.ui), ease: "ease-in" });
    cur.dataset.full = parts.full;
    return;
  }
  // Hero caption ↔ chapter label: crossfade with a 6px slide.
  const next = labelNode(parts);
  if (cur) {
    cur.classList.add("is-leaving");
    gsap.to(cur, { opacity: 0, y: -6, duration: d(DUR.item), ease: "ease-in", onComplete: () => cur.remove() });
  }
  progressLabel.append(next);
  gsap.fromTo(next, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: d(DUR.item), delay: d(DUR.stagger), ease: "ease-out" });
}

// ------------------------------------------------------- navigation

function chapterUrl(index) {
  return index === 0 ? `${location.pathname}${location.search}` : `#${sections[index].id}`;
}
function goTo(next, { push = true, entrance = false, fromStart = false } = {}) {
  if (!booted) return;
  next = clamp(next, 0, sections.length - 1);
  if (next === current) return;
  const prev = current;
  const first = prev < 0;
  const section = sections[next];
  const back = !first && next < prev && !fromStart; // the chapter menu plays its target from the start
  const dip = !first && next !== prev + 1;
  trans = {
    from: prev,
    fromCt: first ? 0 : chapterTime(),
    fromPose: clonePose(lastPose),
    dip,
    // Only the next chapter continues the story; any other jump (and a
    // chapter without the conversation) fades the old Grid tags out first.
    fadeOld: !first && !motion.reduced && (dip || (section.bubbles === false && sections[prev].bubbles !== false)),
  };
  ffTween?.kill();
  master?.kill();
  if (next !== 0) finishAssembly(); // leaving the hero mid-assembly: the end state

  // Leave: the outgoing copy exits while the camera, the fills and the
  // stage ease to the new chapter, all started together.
  const exitLen = first ? 0 : exitCopy(prev);
  current = next;
  trackEvent("chapter_view", { chapter: section.id, index: next, from: first ? null : sections[prev].id });
  wheelLock = performance.now() + DUR.chapter + SETTLE;
  gsap.fromTo(cam, { k: trans.fromPose ? 0 : 1 }, { k: 1, duration: sec(DUR.chapter), ease: "ease-in-out" });
  // Progress: the fill follows this chapter's own timeline (onFrame).
  const n = section.cta ? chapterCount : isChapter(next) ? next : 0;
  track.setAttribute("aria-label", n ? `Chapter ${n} of ${chapterCount}, animation progress` : "Chapter progress");
  // The events of the outgoing chapter fade with its copy exit.
  views.old = trans.fadeOld ? 1 : 0;
  gsap.to(views, { old: 0, duration: sec(FADE_OUT), ease: "ease-in" });
  if (dip && !motion.reduced) gsap.fromTo(views, { now: 0 }, { now: 1, duration: sec(DUR.item), delay: exitLen, ease: "ease-out" });
  else {
    gsap.killTweensOf(views, "now");
    views.now = 1;
  }
  stageLook(next, !first);
  setBottom(next, !first);

  // Arrive: the master timeline starts as the exit ends. From below it
  // jumps to its end state at once, and only the copy fades in.
  if (back) {
    master = buildMaster(next, { paused: true });
    master.progress(1);
    gsap.fromTo(chapterEls[next].copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: sec(300), delay: exitLen, ease: "ease-out" });
  } else {
    play.t = -1; // until the exit ends the story holds where it was
    master = buildMaster(next, { delay: exitLen, entrance });
  }

  if (push && CONFIG.hashNavigation !== false) {
    try {
      history.pushState({ chapter: next }, "", chapterUrl(next));
    } catch {
      /* sandboxed frames may refuse; navigation still works */
    }
  }
}
function replay() {
  if (!isChapter(current) || !master) return;
  ffTween?.kill();
  // The story only (conversation, lines, tags, cards); the headline and body
  // stay on screen at rest and do not re-run their reveal.
  const revealed = master.labels.revealed;
  if (revealed !== undefined && master.time() < revealed) master.seek("revealed", false);
  master.kill();
  master = buildMaster(current, { storyOnly: true });
  if (sections[current].id === "simulated") resetWall();
  if (motion.reduced) master.progress(1);
}
// One gesture: forward fast-forwards a playing chapter first (the master
// timeline to progress 1 in 300ms), then moves on.
function step(direction) {
  if (direction > 0 && playing()) {
    master.pause();
    ffTween = gsap.to(master, { progress: 1, duration: sec(FFWD), ease: "ease-in-out" });
    wheelLock = performance.now() + FFWD + SETTLE;
    return;
  }
  goTo(current + direction);
}

// Wheel / trackpad: accumulate; one chapter per gesture. After a move the
// wheel stays locked until the transition ends plus SETTLE, and then only a
// fresh gesture (a pause, or a clearly stronger push) counts, so trackpad
// inertia never skips a chapter.
const wheel = { acc: 0, last: 0, mag: 0, awaitFresh: false };
function scrollsItself(target, dy) {
  for (let node = target; node && node !== appRoot && node.nodeType === 1; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
      if ((dy > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) || (dy < 0 && node.scrollTop > 0)) return true;
    }
  }
  return false;
}
window.addEventListener("wheel", (event) => {
  if (event.ctrlKey) return; // pinch zoom
  if (popupOpen()) { if (!scrollsItself(event.target, event.deltaY)) event.preventDefault(); return; } // a pop-up holds navigation
  if (menuState.open) { if (!menu.contains(event.target)) event.preventDefault(); return; } // the chapter menu holds navigation
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const dy = event.deltaY * scale;
  if (Math.abs(event.deltaX * scale) > Math.abs(dy)) return;
  if (scrollsItself(event.target, dy)) return;
  event.preventDefault();
  const now = performance.now();
  const mag = Math.abs(dy);
  const gap = now - wheel.last;
  const fresh = gap > 160 || mag > wheel.mag * 1.6 + 4;
  wheel.last = now;
  wheel.mag = mag;
  if (gap > 250) wheel.acc = 0;
  if (now < wheelLock) { wheel.acc = 0; return; }
  if (wheel.awaitFresh) {
    if (!fresh) { wheel.acc = 0; return; }
    wheel.awaitFresh = false;
  }
  wheel.acc += dy;
  if (Math.abs(wheel.acc) >= WHEEL_STEP) {
    const direction = Math.sign(wheel.acc);
    wheel.acc = 0;
    wheel.awaitFresh = true;
    step(direction);
  }
}, { passive: false });

// Touch: one swipe, one chapter (taps and links untouched).
// Mobile hero and CTA also let the finger explore the Grid: a touch held
// about 200ms lights the Grid under the finger (and follows it); a mostly
// horizontal drag, or a hold then drag, tilts and pans it gently, easing
// back to rest on release (600ms). A quick vertical swipe still changes
// chapter; touches on links and buttons are left alone. Reduced motion: the
// held light only, no tilt or pan.
const touch = { x: 0, y: 0, on: false };
const HOLD_MS = 200;
// Mobile, tablet and touch screens in the desktop layout (iPad landscape).
const gridTouchable = (target) => (isStacked() || touchQuery.matches) && (current === 0 || Boolean(sections[current]?.cta))
  && !target?.closest?.("a, button, input, [role='button']");
function releaseGrid() {
  clearTimeout(touchGrid.timer);
  const had = touchGrid.mode;
  touchGrid.armed = false;
  touchGrid.mode = "";
  gsap.to(touchGrid, { tx: 0, ty: 0, duration: sec(600), ease: "ease-in-out", overwrite: "auto" });
  gsap.to(touchGrid, { light: 0, duration: sec(DUR.item), ease: "ease-in" });
  return had;
}
function moveGrid(x, y) {
  touchGrid.x = x;
  touchGrid.y = y;
  if (motion.reduced || !touchGrid.mode) return;
  const tx = clamp((x - touchGrid.x0) / 160, -1, 1);
  const ty = clamp((y - touchGrid.y0) / 240, -1, 1);
  gsap.to(touchGrid, { tx, ty, duration: 0.25, ease: "ease-out", overwrite: "auto" });
}
window.addEventListener("touchstart", (event) => {
  if (event.touches.length !== 1 || popupOpen()) { touch.on = false; releaseGrid(); return; } // a pop-up holds navigation
  touch.on = true;
  touch.menu = menuState.open; // a gesture that began on the open menu never changes chapter
  touch.x = event.touches[0].clientX;
  touch.y = event.touches[0].clientY;
  if (!gridTouchable(event.target)) return;
  Object.assign(touchGrid, { armed: true, mode: "", x0: touch.x, y0: touch.y, x: touch.x, y: touch.y });
  clearTimeout(touchGrid.timer);
  touchGrid.timer = setTimeout(() => {
    if (!touchGrid.armed || touchGrid.mode) return;
    touchGrid.mode = "hold";
    gsap.to(touchGrid, { light: 1, duration: sec(DUR.ui), ease: "ease-out" });
  }, HOLD_MS);
}, { passive: true });
window.addEventListener("touchmove", (event) => {
  if (!touchGrid.armed || event.touches.length !== 1) return;
  const { clientX: x, clientY: y } = event.touches[0];
  const dx = x - touchGrid.x0;
  const dy = y - touchGrid.y0;
  if (!touchGrid.mode && Math.hypot(dx, dy) > 10) {
    if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      touchGrid.mode = "drag"; // mostly horizontal: the Grid
      clearTimeout(touchGrid.timer);
    } else {
      releaseGrid(); // quick vertical: a chapter swipe
      return;
    }
  }
  moveGrid(x, y);
}, { passive: true });
window.addEventListener("touchend", (event) => {
  if (!touch.on) return;
  touch.on = false;
  if (menuState.open || touch.menu) return; // the chapter menu holds navigation
  if (releaseGrid()) return; // the finger was exploring the Grid
  const point = event.changedTouches[0];
  const dy = touch.y - point.clientY;
  const dx = touch.x - point.clientX;
  if (Math.abs(dy) >= SWIPE_STEP && Math.abs(dy) > Math.abs(dx)) step(Math.sign(dy));
}, { passive: true });
window.addEventListener("touchcancel", () => { touch.on = false; releaseGrid(); }, { passive: true });

// Keys: arrows, Page up/down, space / shift+space, Home / End.
window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (popupOpen()) return; // a pop-up handles its own keys
  if (menuState.open) { menuKey(event); return; } // the chapter menu holds navigation
  const target = event.target;
  if (target.closest?.("input, textarea, select, [contenteditable]")) return;
  let direction = 0;
  if (["ArrowDown", "PageDown"].includes(event.key)) direction = 1;
  else if (["ArrowUp", "PageUp"].includes(event.key)) direction = -1;
  else if (event.key === " ") {
    if (target.closest?.("button")) return; // space presses the button
    direction = event.shiftKey ? -1 : 1;
  } else if (event.key === "Home") { event.preventDefault(); goTo(0); return; }
  else if (event.key === "End") { event.preventDefault(); goTo(sections.length - 1); return; }
  if (!direction) return;
  event.preventDefault();
  step(direction);
});

pill.addEventListener("click", (event) => {
  if (pill.dataset.mode === "back") { event.preventDefault(); goTo(0); }
  else if (videoPopup.ready) { event.preventDefault(); if (booted) videoPopup.open(pill); } // the walkthrough pop-up
  else if (STORY.VIDEO_URL === "#") event.preventDefault();
});
replayButton.addEventListener("click", replay);

// ------------------------------------------- contact form (Iteration 17)
//
// "Talk to a solutions engineer" (header, CTA; "Talk to an engineer" in the
// mobile header) opens the contact form pop-up (contact-form.js) instead of
// linking away. While it is open, chapter navigation (wheel, swipe, keys)
// and the chapter menu are held and the chapter's timelines pause; they
// resume on close. Analytics: form_open / form_submit / form_success through
// trackEvent, plus "orchestrator:form_open" / "orchestrator:form_submit" /
// "orchestrator:form_success" CustomEvents on the container (HANDOFF.md).
const FORM = CONFIG.form || {};
const formHold = { paused: [] };
// A pop-up (contact form, walkthrough video) holds the page: chapter
// navigation stops, the chapter's timelines (and the 11 loop) pause; they
// resume on close.
function holdPage() {
  if (menuState.open) closeMenu({ focus: false });
  formHold.paused = [master, ffTween, ...exits.values(), bob].filter((tl) => tl && !tl.paused());
  formHold.paused.forEach((tl) => tl.pause());
  wall.hold = true;
  releaseGrid();
}
function releasePage() {
  formHold.paused.forEach((tl) => { if (!motion.reduced || tl !== bob) tl.resume(); });
  formHold.paused = [];
  wall.hold = false;
  wheelLock = performance.now() + SETTLE; // no stray wheel inertia after closing
}
const popupTrack = (name, detail) => {
  const payload = { chapter: sections[current]?.id, ...detail };
  trackEvent(name, payload);
  appRoot.dispatchEvent(new CustomEvent(`orchestrator:${name}`, { detail: payload, bubbles: true }));
};
const contactForm = createContactForm({
  root: appRoot,
  gsap,
  config: FORM,
  docsUrl: STORY.DOCS_URL,
  privacyUrl: CONFIG.links?.privacy || "#",
  layout: () => layoutMode,
  touch: () => touchQuery.matches,
  sec,
  track: popupTrack,
  onOpen: holdPage,
  onClose: releasePage,
});
// Walkthrough video pop-up: the pill opens the YouTube video (config
// links.walkthroughVideo) in the same shell; "orchestrator:video_open".
const videoPopup = createVideoPopup({
  root: appRoot,
  gsap,
  url: STORY.VIDEO_URL,
  sec,
  track: popupTrack,
  onOpen: holdPage,
  onClose: releasePage,
});
const popupOpen = () => contactForm.isOpen() || videoPopup.isOpen();
appRoot.addEventListener("click", (event) => {
  const link = event.target.closest?.('a[data-cta="solutions_engineer"]');
  if (!link || FORM.enabled === false || !booted) return;
  event.preventDefault();
  contactForm.open(link);
});

// ---------------------------------------------- chapter menu (Iteration 16)
//
// The progress label (and the hero caption in its place) is a button that
// opens the chapter list: a glass popover above the progress row on desktop
// (fade, 8px rise, slight scale, 250ms ease-out), a bottom sheet over a 45%
// backdrop on mobile (slides up, 380ms ease-out; backdrop tap, swipe down
// or Esc closes). Rows: number, name and a mark (finished: Pink 400 check;
// current: highlighted, Medium, Pink 400 dot, aria-current="step";
// upcoming: dimmed). Picking a row closes the menu and plays that chapter
// from the start. Arrow keys move, Enter picks, Esc closes and returns
// focus; while open, wheel, swipe and keys never change chapters.
const menuButton = $("#op-chapter-button");
const menu = $("#op-chapter-menu");
const scrim = $("#op-chapter-scrim");
const menuList = $("#op-menu-list");
const menuState = { open: false, mobile: false, drag: null };
const finished = new Set(); // chapters played to the end (or fast-forwarded)
const CHECK_SVG = '<svg class="menu-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
function renderMenu() {
  menuList.textContent = "";
  sections.forEach((section, index) => {
    if (!isChapter(index)) return;
    const match = /^(\d\d) · (.+)$/.exec(section.eyebrow || "");
    if (!match) return;
    const status = index === current ? "current" : finished.has(index) ? "done" : "up";
    const item = el("li");
    const row = el("button", `menu-item is-${status}`);
    row.type = "button";
    row.dataset.index = String(index);
    if (status === "current") row.setAttribute("aria-current", "step");
    row.setAttribute("aria-label", `${match[1]} ${match[2]}${status === "done" ? ", watched" : ""}`);
    const mark = el("span", "menu-mark");
    if (status === "done") mark.innerHTML = CHECK_SVG;
    if (status === "current") mark.append(el("span", "menu-dot"));
    row.append(el("span", "menu-num", match[1]), el("span", "menu-name", match[2]), mark);
    item.append(row);
    menuList.append(item);
  });
}
// Desktop: 8px left of the progress row, 14px above it.
function placeMenu() {
  if (menuState.mobile) {
    menu.style.left = menu.style.bottom = "";
    return;
  }
  const box = progressNav.getBoundingClientRect();
  const head = menuButton.getBoundingClientRect();
  menu.style.left = `${Math.round(Math.max(8, box.left - 8))}px`;
  menu.style.bottom = `${Math.round(window.innerHeight - head.top + 14)}px`;
}
const menuRows = () => [...menuList.querySelectorAll(".menu-item")];
function openMenu({ focusRow = true } = {}) {
  if (menuState.open || !booted || popupOpen()) return;
  menuState.open = true;
  menuState.mobile = isMobile();
  trackEvent("chapter_menu_open", { chapter: sections[current]?.id, index: current });
  renderMenu();
  placeMenu();
  menuButton.setAttribute("aria-expanded", "true");
  gsap.killTweensOf([menu, scrim]);
  gsap.to(menuButton.querySelector(".chevron"), { rotation: 180, duration: sec(250), ease: "ease-out" });
  if (menuState.mobile) {
    gsap.set(menu, { autoAlpha: 1, scale: 1, y: 0 });
    gsap.fromTo(menu, { yPercent: 102 }, { yPercent: 0, duration: sec(380), ease: "ease-out" });
    gsap.fromTo(scrim, { autoAlpha: 0 }, { autoAlpha: 1, duration: sec(250), ease: "ease-out" });
  } else {
    // Visible at once (so a row can take focus), faded in from 0.
    gsap.set(menu, { yPercent: 0, visibility: "visible" });
    gsap.fromTo(menu, { opacity: 0, y: 8, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: sec(250), ease: "ease-out" });
  }
  // From the keyboard the current row takes focus; from a pointer focus
  // stays put (arrow keys then start from the current row).
  if (focusRow) currentRow()?.focus({ preventScroll: true });
}
const currentRow = () => menuRows().find((row) => row.classList.contains("is-current")) || menuRows()[0];
function closeMenu({ focus = true } = {}) {
  if (!menuState.open) return;
  menuState.open = false;
  trackEvent("chapter_menu_close", { chapter: sections[current]?.id, index: current });
  menuButton.setAttribute("aria-expanded", "false");
  gsap.killTweensOf([menu, scrim]);
  gsap.to(menuButton.querySelector(".chevron"), { rotation: 0, duration: sec(250), ease: "ease-out" });
  if (menuState.mobile) {
    gsap.to(menu, { yPercent: 102, y: 0, duration: sec(300), ease: "ease-in", onComplete: () => gsap.set(menu, { autoAlpha: 0 }) });
    gsap.to(scrim, { autoAlpha: 0, duration: sec(250), ease: "ease-in" });
  } else {
    gsap.to(menu, { autoAlpha: 0, y: 8, scale: 0.98, duration: sec(DUR.ui), ease: "ease-in" });
  }
  if (focus) menuButton.focus({ preventScroll: true });
}
function pickChapter(index) {
  trackEvent("chapter_menu_select", { chapter: sections[index]?.id, index, from: sections[current]?.id });
  closeMenu();
  if (index === current) {
    // The current chapter: from the start, the story replayed.
    if (master && isChapter(current)) replay();
    return;
  }
  goTo(index, { fromStart: true });
}
function menuKey(event) {
  const rows = menuRows();
  let at = rows.indexOf(document.activeElement);
  if (at < 0 && ["ArrowDown", "ArrowUp"].includes(event.key)) {
    // Nothing focused yet: start on the current row.
    event.preventDefault();
    currentRow()?.focus({ preventScroll: true });
    return;
  }
  const move = (i) => { event.preventDefault(); rows[(i + rows.length) % rows.length]?.focus({ preventScroll: true }); };
  if (event.key === "Escape") { event.preventDefault(); closeMenu(); }
  else if (event.key === "ArrowDown") move(at < 0 ? 0 : at + 1);
  else if (event.key === "ArrowUp") move(at < 0 ? rows.length - 1 : at - 1);
  else if (event.key === "Home") move(0);
  else if (event.key === "End") move(rows.length - 1);
  else if (event.key === "Tab") {
    // Keep focus inside the menu while it is open.
    event.preventDefault();
    move(at + (event.shiftKey ? -1 : 1));
  } else if (["PageDown", "PageUp", " "].includes(event.key) && !event.target.closest?.("button")) event.preventDefault();
}
menuButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (menuState.open) closeMenu();
  else openMenu({ focusRow: event.detail === 0 }); // detail 0: Enter / Space
});
menuList.addEventListener("click", (event) => {
  const row = event.target.closest(".menu-item");
  if (row) pickChapter(Number(row.dataset.index));
});
scrim.addEventListener("click", () => closeMenu({ focus: false }));
document.addEventListener("pointerdown", (event) => {
  if (!menuState.open || menuState.mobile) return;
  if (menu.contains(event.target) || menuButton.contains(event.target)) return;
  closeMenu({ focus: false });
});
// Mobile: the sheet follows a downward drag; past 80px (or a quick flick)
// it closes, otherwise it eases back.
menu.addEventListener("touchstart", (event) => {
  if (!menuState.mobile || event.touches.length !== 1) return;
  menuState.drag = { y: event.touches[0].clientY, t: performance.now(), dy: 0 };
}, { passive: true });
menu.addEventListener("touchmove", (event) => {
  const drag = menuState.drag;
  if (!drag) return;
  drag.dy = Math.max(0, event.touches[0].clientY - drag.y);
  gsap.set(menu, { y: drag.dy });
}, { passive: true });
menu.addEventListener("touchend", () => {
  const drag = menuState.drag;
  menuState.drag = null;
  if (!drag || !drag.dy) return;
  const quick = drag.dy > 30 && performance.now() - drag.t < 250;
  if (drag.dy > 80 || quick) closeMenu({ focus: false });
  else gsap.to(menu, { y: 0, duration: sec(DUR.ui), ease: "ease-out" });
});
window.addEventListener("resize", () => {
  if (!menuState.open) return;
  if (isMobile() !== menuState.mobile) { closeMenu({ focus: false }); return; }
  placeMenu();
});

function hashIndex() {
  if (CONFIG.hashNavigation === false) return 0;
  const id = decodeURIComponent(location.hash.slice(1));
  const index = sections.findIndex((section) => section.id === id);
  return index < 0 ? 0 : index;
}
if (CONFIG.hashNavigation !== false) {
  window.addEventListener("popstate", () => goTo(hashIndex(), { push: false }));
  window.addEventListener("hashchange", () => goTo(hashIndex(), { push: false }));
}

// Glass surfaces and the cream primary button: a sheen follows the cursor.
// Buttons never move with the pointer (no magnetic pull).
appRoot.querySelectorAll(".glass, .btn-primary").forEach((node) => {
  node.addEventListener("pointermove", (event) => {
    const box = node.getBoundingClientRect();
    node.style.setProperty("--mx", `${event.clientX - box.left}px`);
    node.style.setProperty("--my", `${event.clientY - box.top}px`);
  });
});

// Text roll: on hover (or keyboard focus) the label slides up out of view
// and its duplicate slides in from below (yPercent −100, 350ms ease-in-out),
// once per hover. Once the pointer has left and the roll has finished, it
// resets to the start without animating back (the two labels are the same,
// so the reset is invisible). Icons stay still.
function rollLabel(node) {
  const text = node.textContent;
  const box = el("span", "roll");
  const a = el("span", "roll-a", text);
  const b = el("span", "roll-b", text);
  b.setAttribute("aria-hidden", "true");
  box.append(a, b);
  return { box, parts: [a, b] };
}
function addRoll(host, labels) {
  const parts = [];
  for (const label of labels) {
    // A label is an element whose text is wrapped, or a bare text node.
    const { box, parts: pair } = rollLabel(label);
    if (label.nodeType === 3) label.replaceWith(box);
    else label.replaceChildren(box);
    parts.push(...pair);
  }
  const st = { hover: false, focus: false, tl: null };
  const settle = () => {
    if (st.hover || st.focus || st.tl?.isActive()) return;
    gsap.set(parts, { yPercent: 0 });
  };
  const roll = () => {
    if (st.tl?.isActive() || Number(gsap.getProperty(parts[0], "yPercent")) <= -100) return;
    st.tl = gsap.fromTo(parts, { yPercent: 0 }, { yPercent: -100, duration: sec(350), ease: "ease-in-out", force3D: true, onComplete: settle });
  };
  host.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    st.hover = true;
    roll();
  });
  host.addEventListener("pointerleave", () => { st.hover = false; settle(); });
  host.addEventListener("focus", () => {
    if (!host.matches(":focus-visible")) return;
    st.focus = true;
    roll();
  });
  host.addEventListener("blur", () => { st.focus = false; settle(); });
}
const textOf = (node) => [...node.childNodes].find((child) => child.nodeType === 3 && child.textContent.trim());
addRoll($("#op-header-docs"), [$("#op-header-docs")]);
addRoll($("#op-header-se"), [$(".se-full"), $(".se-short")]);
appRoot.querySelectorAll(".copy .actions .btn").forEach((link) => addRoll(link, [link]));
addRoll(pill, [pillParts.watch, pillParts.back]);
addRoll(replayButton, [textOf(replayButton)]);

// ------------------------------------------------------- clear stage
//
// Every lit node, lit line and tag of the current step must be fully
// visible: not under the copy, the conversation, the header or the bottom
// row (each padded 24px). The chapter framing is checked against those
// areas; if anything overlaps, the camera pans left / down within the
// stage, then zooms out in small steps (max 25%). The correction eases over
// 700ms and is re-checked as the step or the conversation changes.
const pad = (box, name) => box && box.width !== 0 && { name, x0: box.left - STAGE_PAD, y0: box.top - STAGE_PAD, x1: box.right + STAGE_PAD, y1: box.bottom + STAGE_PAD };

function occupiedAreas(index) {
  const areas = [];
  const visible = (node) => node && getComputedStyle(node).visibility !== "hidden" && Number(getComputedStyle(node).opacity) > 0.01;
  const inner = chapterEls[index].inner;
  areas.push(pad(inner.getBoundingClientRect(), "copy"));
  areas.push(pad($(".brand").getBoundingClientRect(), "header"));
  areas.push(pad($(".header-actions").getBoundingClientRect(), "header"));
  const progress = $("#op-progress");
  if (visible(progress)) areas.push(pad(progress.getBoundingClientRect(), "bottom"));
  if (visible(replayButton)) areas.push(pad(replayButton.getBoundingClientRect(), "bottom"));
  areas.push(pad(pill.getBoundingClientRect(), "bottom"));
  // The column at its tallest in this chapter (not only what is shown now).
  const now = feedBox();
  const tallest = columnBox(index);
  const convo = now && tallest ? { left: Math.min(now.left, tallest.left), right: Math.max(now.right, tallest.right), top: Math.min(now.top, tallest.top), bottom: Math.max(now.bottom, tallest.bottom) } : now || tallest;
  if (convo && sections[index].bubbles !== false) areas.push(pad(convo, "conversation"));
  return areas.filter(Boolean);
}

// The UI that never moves with the chapter: its copy, the header and the
// bottom row (each padded).
function fixedAreas(index) {
  return [
    pad(chapterEls[index].inner.getBoundingClientRect(), "copy"),
    pad($(".brand").getBoundingClientRect(), "header"),
    pad($(".header-actions").getBoundingClientRect(), "header"),
    pad($("#op-progress").getBoundingClientRect(), "bottom"),
    pad(replayButton.getBoundingClientRect(), "bottom"),
    pad(pill.getBoundingClientRect(), "bottom"),
  ].filter(Boolean);
}

// A chapter's lit shapes under a pose: node boxes, routed line polylines
// (sampled every 10px) and tag boxes.
function chapterShapes(pose, ids, lit, tags, index) {
  return grid.withPose(pose, () => {
    const boxes = [];
    const lines = [];
    // Chapters with merged labels (Iteration 16) measure the node without
    // its Grid label (the merged label is placed below); others measure the
    // label as it looks lit, never mid-transition.
    const merged = index !== undefined && mergedChapter(index);
    for (const id of ids) {
      const box = merged ? grid.screenFootprintOf(id) : litBox(id);
      if (box) boxes.push({ ...box, name: id });
    }
    for (const [from, to] of lit) {
      const path = grid.screenPath(from, to);
      if (path.length < 2) continue;
      const points = [];
      for (let i = 1; i < path.length; i += 1) {
        const p = path[i - 1], q = path[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 10));
        for (let k = i === 1 ? 0 : 1; k <= steps; k += 1) points.push({ x: lerp(p.x, q.x, k / steps), y: lerp(p.y, q.y, k / steps) });
      }
      lines.push({ name: `${from}>${to}`, path: points });
    }
    const tagBoxes = [];
    for (const tag of tags) {
      const point = grid.screenOf(tag.at);
      if (!point || !tag.node) continue;
      const x0 = point.x + tag.dx, y0 = point.y + tag.dy;
      tagBoxes.push({ name: "tag", x0, y0, x1: x0 + tag.node.offsetWidth, y1: y0 + tag.node.offsetHeight });
    }
    boxes.push(...tagBoxes);
    // The chapter's final node labels count as lit: placed under this pose
    // by the solver, checked with it.
    const spots = merged ? finalLabels(index, ids, lit, tagBoxes) : Object.assign(new Map(), { bad: 0, score: 0 });
    // (Labels are checked by the solver against the UI; the stage check
    // keeps to nodes, lines and tags, and a label without room zooms out.)
    const t = grid.screenAt(pose.target.x, pose.target.y, pose.target.z) || { x: grid.width / 2, y: grid.height / 2 };
    return { boxes, lines, t, spots };
  });
}

// Shapes after a correction: zoom out by z about the target, then pan.
function moved(shapes, { px, py, z }) {
  const f = (x, y) => [shapes.t.x + (x - shapes.t.x) / z - px, shapes.t.y + (y - shapes.t.y) / z + py];
  return {
    boxes: shapes.boxes.map((b) => {
      const [x0, y0] = f(b.x0, b.y0);
      const [x1, y1] = f(b.x1, b.y1);
      return { ...b, x0, y0, x1, y1 };
    }),
    lines: shapes.lines.map((line) => ({ ...line, path: line.path.map((p) => { const [x, y] = f(p.x, p.y); return { x, y }; }) })),
  };
}
function overlaps(shapes, areas) {
  const hits = [];
  const inside = (a, x, y) => x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1;
  for (const b of shapes.boxes) {
    for (const a of areas) if (b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0) hits.push(`${b.name} × ${a.name}`);
  }
  for (const line of shapes.lines) {
    for (const { x, y } of line.path) {
      const a = areas.find((area) => inside(area, x, y));
      if (a) { hits.push(`${line.name} × ${a.name}`); break; }
    }
  }
  return hits;
}
function bounds(shapes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of shapes.boxes) { x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); }
  for (const l of shapes.lines) for (const p of l.path) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1 };
}

// Everything around the stage, as areas the lit path must stay out of:
// the L-shaped stage's outside, including the box the column occupies.
function outsideStage(stageArea, m) {
  const { x0, x1, y0, y1 } = stageArea.bounds;
  const far = 4000;
  return [
    { name: "left of stage", x0: -far, y0: -far, x1: x0, y1: far },
    { name: "right of stage", x0: x1, y0: -far, x1: far, y1: far },
    { name: "above stage", x0: -far, y0: -far, x1: far, y1: y0 },
    { name: "below stage", x0: -far, y0: y1, x1: far, y1: far },
    ...(stageArea.column ? [stageArea.column] : []),
  ];
}

// The smallest correction that clears the stage: shift sideways (either
// way, nearest first), at each zoom-out step up to 25%. No vertical pan:
// the framing's vertical centre stays on the copy's middle line.
function solveStage(shapes, areas, m) {
  const zero = { px: 0, py: 0, z: 1 };
  if (!shapes.boxes.length && !shapes.lines.length) return { fix: zero, hits: [] };
  let best = null;
  for (const z of isShort() ? [1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.35, 1.45] : [1, 1.05, 1.1, 1.15, 1.2, 1.25]) {
    const tries = [[0, 0]];
    for (let px = 6; px <= 240; px += 6) tries.push([px, 0], [-px, 0]);
    for (const [px, py] of tries) {
      const c = { px, py, z };
      const hits = overlaps(moved(shapes, c), areas);
      if (!hits.length) return { fix: c, hits };
      if (!best || hits.length < best.hits.length) best = { fix: c, hits };
    }
  }
  return best;
}

let debugLayer = null;
function drawDebug(areas, shapes) {
  if (!debugLayer) {
    debugLayer = el("div", "stage-debug");
    appRoot.append(debugLayer);
  }
  debugLayer.textContent = "";
  const rect = (b, cls) => {
    const node = el("div", cls);
    Object.assign(node.style, { left: `${b.x0}px`, top: `${b.y0}px`, width: `${b.x1 - b.x0}px`, height: `${b.y1 - b.y0}px` });
    debugLayer.append(node);
  };
  areas.forEach((a) => rect(a, "debug-area"));
  shapes.boxes.forEach((b) => rect(b, "debug-lit"));
  shapes.lines.forEach((l) => rect(bounds({ boxes: [], lines: [l] }), "debug-line"));
}

function correctedPose(pose, c) {
  if (!pose || (c.z === 1 && !c.px && !c.py)) return pose;
  return {
    position: pose.target.clone().add(pose.position.clone().sub(pose.target).multiplyScalar(c.z)),
    target: pose.target,
    offX: (pose.offX || 0) + c.px,
    offY: (pose.offY || 0) - c.py,
  };
}

// Debug: the current chapter's occupied areas and lit shapes (as solved).
let debugShown = -1;
function showStageDebug(index) {
  if (!DEBUG_STAGE || index === debugShown) return;
  debugShown = index;
  const info = stageDebug[index];
  if (info) drawDebug(info.areas, info.shapes);
  else if (debugLayer) debugLayer.textContent = "";
}

// ---------------------------------------------------------- each frame

// The framings are rebuilt when the canvas or the window changes size (the
// canvas may follow the window a frame later) or the copy reflows.
// Framings come from fixed inputs (node positions, the stage, the column at
// its tallest from the story data, the viewport) and are cached per viewport
// size: recomputed on resize (and once if the fonts arrive late) only.
let keysBuiltFor = "";
const mfade = { top: NaN, bottom: NaN };
const hold = { since: 0, frames: 0 };
// Render on demand (Iteration 19): what the Grid frame depends on besides
// the story (camera pose with tilt and pan, cursor / touch light, touch
// tilt). While it changes the Grid renders every frame; a held frame needs
// it to have been still for STILL_MS.
const STILL_MS = 300;
const still = { sig: "", since: 0 };
function frameSig() {
  const m = grid.camera?.matrixWorld.elements || [];
  const h = grid.hoverLight;
  let sig = "";
  for (const v of m) sig += `${v.toFixed(4)},`;
  sig += h ? `${Math.round(h.x)},${Math.round(h.y)},${h.r},${h.amount.toFixed(3)}` : "-";
  return `${sig}|${touchGrid.tx.toFixed(4)},${touchGrid.ty.toFixed(4)},${touchGrid.light.toFixed(3)}`;
}
grid.onFrame = (now, dt) => {
  const stacked = isStacked(); // (not the stacked() text helper)
  if (current < 0) return true; // until boot the stage-intro covers the Grid
  const keysSize = `${grid.width}x${grid.height}|${window.innerWidth}x${window.innerHeight}`;
  if (!keys.length || keys.some((key) => !key) || keysSize !== keysBuiltFor) {
    buildKeys();
    keysBuiltFor = keysSize;
    debugShown = -1;
  }
  const reduced = motion.reduced;
  const index = current;
  const section = sections[index];
  const ct = chapterTime();
  const position = chapterStart[index] + ct;
  const mobile = isMobile();

  // Mobile: the labels of the chapter's path nodes in the chapters (01 to
  // 09), and the stage's soft fades below the conversation and above the copy.
  // Chapters with merged labels (01 to 08) hide every Grid label on mobile;
  // 09 keeps the frozen journey's labels.
  const pathOnly = mobile && isChapter(index) && !section.recede;
  if (appRoot.classList.contains("m-path-labels") !== pathOnly) appRoot.classList.toggle("m-path-labels", pathOnly);
  setPathLabels(pathOnly && !mergedChapter(index) ? pathNodes(index, position) : new Set());

  // A chapter counts as finished once its animation reached its end.
  if (isChapter(index) && master && master.progress() >= 1 && !finished.has(index)) finished.add(index);
  // Chapter progress: this chapter's timeline, 0 → 1 (a reset eases down).
  const fill = isChapter(index) && master ? clamp(ct / section.duration, 0, 1) : section.cta ? 1 : 0;
  fillState.shown = fill >= fillState.shown || reduced ? fill : fillState.shown + (fill - fillState.shown) * (1 - Math.exp(-dt * 14));
  trackFill.style.transform = `scaleX(${fillState.shown.toFixed(4)})`;
  const percent = Math.round(fill * 10) * 10;
  if (percent !== fillState.aria) {
    fillState.aria = percent;
    track.setAttribute("aria-valuenow", String(percent));
  }
  if (stacked) {
    const inner = chapterEls[index].inner.getBoundingClientRect();
    const target = mobileFades[index] || { top: metrics().header - 18, bottom: inner.height ? inner.top : window.innerHeight * 0.75 };
    const k = Number.isFinite(mfade.top) && !reduced ? 1 - Math.exp(-dt * 6) : 1;
    mfade.top += (target.top - mfade.top) * k;
    mfade.bottom += (target.bottom - mfade.bottom) * k;
    if (!Number.isFinite(mfade.top)) Object.assign(mfade, target);
    stage.style.setProperty("--m-fade-top", `${mfade.top.toFixed(1)}px`);
    stage.style.setProperty("--m-fade-bottom", `${mfade.bottom.toFixed(1)}px`);
  }
  // Hero / CTA top fade starts at the bottom of that view's copy block.
  const fadeTop = `${Math.round(section.cta ? heroLayoutState.fade.cta : heroLayoutState.fade.hero)}px`;
  if (fadeTop !== stage.style.getPropertyValue("--fade-top")) stage.style.setProperty("--fade-top", fadeTop);

  // Mouse tilt, pan and hover light in every chapter; the hero motion
  // (assembly, heartbeat, cursor labels) in the hero only.
  const on = lively() ? 1 : 0;
  const k = 1 - Math.exp(-dt * 4);
  life.tiltX += ((pointer.inside ? pointer.nx : 0) * on - life.tiltX) * k;
  life.tiltY += ((pointer.inside ? pointer.ny : 0) * on - life.tiltY) * k;
  life.hover += ((pointer.inside ? on : 0) - life.hover) * (1 - Math.exp(-dt * 6));
  life.hero += ((index === 0 ? 1 : 0) - life.hero) * (reduced ? 1 : 1 - Math.exp(-dt * 5));
  // Hero and CTA: a 170px cursor light (Iteration 17); chapters keep 180px.
  const open = index === 0 || Boolean(section.cta);
  grid.hoverLight = life.hover > 0.002 ? { x: pointer.x, y: pointer.y, r: open ? 170 : 180, amount: life.hover }
    : touchGrid.light > 0.002 ? { x: touchGrid.x, y: touchGrid.y, r: open ? 170 : 150, amount: touchGrid.light } : null;
  heroMotion(now, life.hero);
  nearLabels(index);

  // Camera first (Iteration 16), so the overlays below are placed under
  // this frame's pose. The chapter's one framing, reached through cam.k (a 700ms GSAP
  // tween started with the copy exit); then it holds still.
  let pose = keys[index];
  showStageDebug(index);
  if (trans.fromPose && cam.k < 1) pose = blendPose(trans.fromPose, pose, cam.k);
  lastPose = pose;
  // Mouse tilt (desktop) plus the touch tilt (mobile hero / CTA: ±6° yaw,
  // ±3° pitch, a small pan).
  const yaw = life.tiltX * THREE.MathUtils.degToRad(3) + touchGrid.tx * THREE.MathUtils.degToRad(6);
  const pitch = life.tiltY * THREE.MathUtils.degToRad(2) + touchGrid.ty * THREE.MathUtils.degToRad(3);
  const shown = tilt(pose, yaw, pitch, -life.tiltX * 14 - touchGrid.tx * 12, -life.tiltY * 8 - touchGrid.ty * 6);
  grid.setPose(shown, shown, 1);
  grid.camera?.updateMatrixWorld(); // screenOf() reads this frame's pose

  // Lines (from play.t): only the current exchange is lit; the CTA shows
  // the traced journey; a frozen chapter keeps the previous journey.
  const linesIndex = section.deckFrom ? indexOf(section.deckFrom) : index;
  const linesAt = section.deckFrom ? chapterStart[linesIndex] + sections[linesIndex].duration : position;
  grid.scrub(hopsAt(linesAt), deckStart[linesIndex]);
  if (ct >= T.lead) for (const id of section.lit || []) grid.visitedNodes.add(id);
  const pulse = sections[linesIndex].freeze ? 0 : 0.22;
  grid.idlePulse += (pulse - grid.idlePulse) * (reduced ? 1 : 1 - Math.exp(-dt * 6));

  // Overlays: on a jump the outgoing view's tags fade out first (views.old),
  // then the new view's fade in (views.now); otherwise the story continues.
  shownTags = [];
  let state;
  if (trans.fadeOld && views.old > 0.002) {
    renderView(trans.from, chapterStart[trans.from] + trans.fromCt, views.old, reduced);
    state = stateAt(linesAt);
  } else {
    state = renderView(linesIndex, linesAt, views.now, reduced, !section.cta);
  }
  renderLabels(index, position, views.now);

  // Conversation feed.
  const cleared = state.clearAt > feed.clearAt && state.clearAt > -Infinity;
  feed.clearAt = state.clearAt;
  syncFeed(feedItems(state, section.bubbles !== false), { mode: reduced ? "instant" : "play", cleared });

  const dim = new Map(Object.entries(section.dim || {}));
  const inel = state.ineligible ? appear(linesAt, state.since.ineligible ?? 0)
    : state.offAt.ineligible !== undefined ? vanish(linesAt, state.offAt.ineligible) : 0;
  if (inel > 0) for (const id of ineligibleIds) dim.set(id, lerp(1, 0.35, inel));
  grid.nodeDim = dim;


  // Anything the Grid frame shows moved this frame (tilt easing back
  // included): render it now, with the overlays placed above under the
  // same pose, and restart the stillness clock.
  const sig = frameSig();
  if (sig !== still.sig) { still.sig = sig; still.since = now; }
  const settled = now - still.since >= STILL_MS;
  // Labels, chips and tags get will-change: transform while the camera moves.
  const camMoving = now - still.since < RECHECK_MS;
  if (appRoot.classList.contains("cam-moving") !== camMoving) appRoot.classList.toggle("cam-moving", camMoving);

  // Mobile and tablet: once a chapter is fully static (story done, camera,
  // tilt, lights and views settled, no hero life), hold the last Grid frame
  // instead of rendering; the next pointer or touch move renders again.
  if (stacked && settled && isChapter(index) && master && master.progress() >= 1 && !ffTween?.isActive() && cam.k >= 1 && !exits.size && views.now >= 1 && views.old <= 0.002 && life.hero < 0.002) {
    // Held only after a full second and 60 rendered frames, so the Grid's
    // own easing (lighting, lines) has settled first.
    if (!hold.since) { hold.since = now; hold.frames = 0; }
    hold.frames += 1;
    if (now - hold.since > 1000 && hold.frames > 60) return false;
  } else {
    hold.since = 0;
  }
  return true;
};

function layout() {
  D = dims();
  const root = appRoot.style;
  for (const [key, name] of Object.entries(CSS_VARS)) root.setProperty(name, `${+D[key].toFixed(2)}px`);
  root.setProperty("--s", D.s.toFixed(3));
  grid.pulseSlow = tabletQuery.matches ? 1.8 : 1;
  keys = [];
}
// Re-split the copy when the layout changes or late fonts arrive, and
// rebuild the current chapter's timeline on the new lines at the same point.
// Never while text is moving: a re-split asked for during a reveal or an
// exit waits until it has finished (flushSplit runs at both ends).
let splitQueued = false;
function textMoving() {
  if (exits.size) return true;
  if (!master || master.data?.storyOnly) return false;
  const revealed = master.labels.revealed ?? 0;
  return master.time() < revealed && (master.isActive() || ffTween?.isActive());
}
function flushSplit() {
  if (!splitQueued || textMoving()) return;
  splitQueued = false;
  resplit();
}
function resplit() {
  if (!booted) return;
  if (textMoving()) { splitQueued = true; return; }
  splitQueued = false;
  chapterEls.forEach(splitCopy);
  if (!master) return;
  const { entrance, storyOnly } = master.data || {};
  const progress = master.progress();
  const ff = ffTween?.isActive();
  const wasPaused = master.paused();
  ffTween?.kill();
  master.kill();
  master = buildMaster(current, { paused: true, entrance, storyOnly });
  master.progress(ff ? 1 : progress);
  if (!wasPaused && !ff && progress < 1) master.play();
}
let resizeTimer = 0;
let lastWidth = window.innerWidth;
window.addEventListener("resize", () => {
  layout();
  hold.since = 0;
  if (isTablet()) feed.sig = ""; // the list depth follows the height
  contactForm.relayout();
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resplit, 150);
});

// The layout switch (resize, rotation): mobile below 768px, tablet 768 to
// 899px, desktop from 900px, without a reload. Both cap the canvas at 2× pixels (Iteration 15: crisp
// lines on phones); mobile draws finer lines (inactive 0.8px, active 1.4px,
// Enhanced core 0.6px with about half the glow). Timelines run at the same
// speed on both.
const MOBILE_LINES = { idle: 0.8, active: 1.4, core: 0.6, glow: 0.5 };
const layoutSig = () => `${currentLayout()}|${shortQuery.matches}`;
let appliedSig = "";
function applyLayout() {
  layoutMode = currentLayout();
  appliedSig = layoutSig();
  appRoot.dataset.layout = layoutMode;
  appRoot.classList.toggle("is-short", isShort());
  grid.setMaxPixelRatio?.(2);
  grid.promoLines = isMobile() ? MOBILE_LINES : null;
  gsap.globalTimeline.timeScale(1);
  if (!isStacked()) {
    // Desktop places these itself; drop what the mobile / tablet layout set.
    convosView.style.removeProperty("--m-top");
    convosView.style.removeProperty("--m-bottom");
    stage.style.removeProperty("--m-fade-top");
    stage.style.removeProperty("--m-fade-bottom");
    mfade.top = mfade.bottom = NaN;
    mobileFades.length = 0;
  }
}
function layoutChanged() {
  if (layoutSig() === appliedSig) return;
  applyLayout();
  feed.sig = ""; // the list depth changes
  hold.since = 0;
  layout();
  contactForm.relayout();
  remeasureWall();
  if (!booted) return;
  stageLook(current, false);
  if (current === 0 || !isChapter(current)) setBottom(current, false);
  resplit();
}
mobileQuery.addEventListener("change", layoutChanged);
tabletQuery.addEventListener("change", layoutChanged);
shortQuery.addEventListener("change", layoutChanged);
applyLayout();

// Phone: no pull-to-refresh or rubber band inside the page (one-finger
// moves only; taps, links and pinch zoom are untouched).
window.addEventListener("touchmove", (event) => {
  if (contactForm.isOpen() && contactForm.contains(event.target)) return; // the form sheet scrolls itself
  if (event.touches.length === 1 && event.cancelable) event.preventDefault();
}, { passive: false });

// Reduced motion: end states only, no movement (gsap.matchMedia).
let bob = null;
gsap.matchMedia().add({ reduce: "(prefers-reduced-motion: reduce)", full: "(prefers-reduced-motion: no-preference)" }, (context) => {
  motion.reduced = FORCE_REDUCED || Boolean(context.conditions.reduce);
  grid.reducedMotion = motion.reduced;
  if (!booted) return;
  if (motion.reduced) {
    finishAssembly();
    gsap.set($(".grid-labels"), { opacity: 1 });
    ffTween?.kill();
    master?.progress(1);
    for (const tl of exits.values()) tl.progress(1);
    bob?.pause(0);
  } else {
    bob?.play();
  }
});
// A hidden tab pauses every timeline (and the ticker stops with it).
document.addEventListener("visibilitychange", () => {
  if (document.hidden) gsap.globalTimeline.pause();
  else gsap.globalTimeline.resume();
});

// ------------------------------------------------------------ first load
//
// Fonts first, so nothing reflows (only the background shows, at most
// 1.2s). Then the hero entrance, about 1.5s: the Grid fades up from black
// (900ms), the headline lines rise in from 200ms, the subtext at 500ms,
// the scroll arrow at 750ms (it then glides 6px and pauses), the header and the
// bottom corners at 900ms.
const FONT_FACES = ['400 1em "Orchestrator STK Bureau Sans"', '500 1em "Orchestrator STK Bureau Sans"', 'italic 400 1em "Orchestrator STK Bureau Serif"', '400 1em "Orchestrator STK Bureau Sans Mono"'];
//
// Iteration 21: on a fresh load the intro loader (orchestrator-page.js,
// `appRoot.opIntro`) covers all of this. Once it has played a full cycle and
// the page is ready, it hands over: on the hero the Grid continues from the
// loader's view (startHandover) and the copy follows; on a chapter link, and
// under reduced motion, the loader simply fades out over the page.
async function boot() {
  let late = false;
  const fonts = Promise.all(FONT_FACES.map((face) => document.fonts?.load(face))).then(() => document.fonts?.ready).catch(() => {});
  await Promise.race([fonts, new Promise((resolve) => setTimeout(() => { late = true; resolve(); }, 1200))]);
  const loader = appRoot.opIntro;
  if (loader) await loader.ready();
  layout();
  chapterEls.forEach(splitCopy);
  const chrome = [$(".site-header"), bottomRow];
  gsap.set(chrome, { autoAlpha: 0 });
  appRoot.classList.remove("is-booting");
  booted = true;
  const start = hashIndex();
  // Iteration 17: the Grid assembles from the Orchestrator on a first load on
  // the hero (not on a chapter hash, not under reduced motion); the black
  // cover then lifts quickly, the assembly does the rest.
  const assemble = start === 0 && !motion.reduced;
  const handover = assemble && Boolean(loader) && !loader.reduced;
  // A chapter link starts without the hero's motion (no heartbeat ring
  // fading out over the chapter).
  if (start !== 0) life.hero = 0;
  goTo(start, { push: false, entrance: start === 0 });
  if (handover) startHandover(loader.view());
  else if (assemble) startAssembly();
  // On a hand-over the copy, the header and the bottom corners wait for the
  // camera to be on its way.
  const wait = handover ? HANDOVER.copy : 0;
  if (wait) master?.delay(wait);
  const intro = gsap.timeline();
  if (handover) intro.set(introEl, { autoAlpha: 0 }, 0);
  else intro.fromTo(introEl, { autoAlpha: 1 }, { autoAlpha: 0, duration: sec(assemble ? 300 : 900), ease: "ease-out" }, 0);
  intro.to(chrome, { autoAlpha: 1, duration: sec(DUR.item), ease: "ease-out", stagger: sec(DUR.stagger) }, sec(900) + wait);
  // The loader's canvas fades once the Grid has drawn its first frame.
  if (loader) requestAnimationFrame(() => requestAnimationFrame(() => loader.leave(300)));
  // Scroll cue: a gentle glide down and back (6px, 0.6 opacity, 700ms each
  // way), then a 1.4s hold; from the end of the entrance. It rests while
  // the pointer is over it and under reduced motion.
  const hint = chapterEls[0].inner.querySelector(".hint");
  const arrow = hint?.querySelector("svg");
  if (arrow) {
    bob = gsap.timeline({ repeat: -1, repeatDelay: 1.4, delay: 1.5 + wait, paused: motion.reduced })
      .to(arrow, { y: 6, opacity: 0.6, duration: 0.7, ease: "ease-in-out", force3D: true })
      .to(arrow, { y: 0, opacity: 1, duration: 0.7, ease: "ease-in-out", force3D: true });
    hint.addEventListener("pointerenter", () => {
      bob.pause();
      gsap.to(arrow, { y: 0, opacity: 1, duration: sec(DUR.ui), ease: "ease-out", overwrite: "auto" });
    });
    hint.addEventListener("pointerleave", () => { if (!motion.reduced) bob.restart(true); });
  }
  if (late) document.fonts?.ready.then(() => { keys = []; resplit(); }); // waits for a running reveal
}
layout();
boot();
if (DEBUG_LABELS) {
  window.__labels = {
    overlaps: () => labelCheck.list,
    outline: (id) => nodeOutline(id),
    views: labelViews,
    // Re-run the scene for the current chapter: each shown label's cost where it is drawn now.
    explain: () => {
      const index = current;
      const { lit, tags } = chapterContent(index);
      const scene = labelScene(index, finalLabelIds(index), lit);
      return [...labelViews.values()].filter((v) => v.on).map((v) => {
        const r = v.node.getBoundingClientRect();
        const box = { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
        const hits = scene.nodes.filter((n) => n.id !== v.id && boxHit(box, n)).map((n) => n.id);
        return { id: v.id, box, solved: v.cost, nodes: hits, anchor: grid.screenOf(v.id), dx: v.dx, dy: v.dy, sceneIds: scene.nodes.map((n) => n.id).join(",") };
      });
    },
  };
}
if (true) {
  window.__promo = { grid, stageDebug, feed, metrics, tagGate, stateAt, chapterStart, current: () => current, mobileFades, isMobile: () => isMobile(), chapterEls, sections, keys: () => keys, pose: () => lastPose, goTo, master: () => master, play, buildMaster, wall, wallTick, setWall, wallTrace, touchGrid, labelViews, labelCheck };
  const frame = grid.onFrame;
  grid.onFrame = (now, dt) => {
    try { return frame(now, dt); } catch (error) { console.error("[promo] frame", error); window.__promo.error = String(error.stack); throw error; }
  };
}
