// Which GSAP the page animates with (config.js `gsap`).
//
// "bundled" (default): a private ES-module copy of GSAP 3.13 from
// vendor/gsap. promo.js changes GSAP-wide settings (defaults, CustomEase
// names, the global timeline on hidden tabs, lag smoothing); on a private
// instance none of that reaches the host site's own animations.
//
// "host": the host page's window.gsap with SplitText, Flip and CustomEase,
// if it is 3.13 or newer. Otherwise this falls back to the bundled copy.
const CONFIG = window.ORCHESTRATOR_PAGE_CONFIG || {};

function hostGsap() {
  const { gsap, SplitText, Flip, CustomEase } = window;
  if (!gsap || !SplitText || !Flip || !CustomEase) return null;
  const [major, minor] = String(gsap.version || "0.0").split(".").map(Number);
  if (major < 3 || (major === 3 && minor < 13)) return null;
  return { gsap, SplitText, Flip, CustomEase };
}

let lib = CONFIG.gsap === "host" ? hostGsap() : null;
if (CONFIG.gsap === "host" && !lib) {
  console.warn("[orchestrator-page] gsap: \"host\" needs window.gsap 3.13+ with SplitText, Flip and CustomEase; using the bundled copy.");
}
if (!lib) {
  const [core, split, flip, ease] = await Promise.all([
    import("./vendor/gsap/index.js"),
    import("./vendor/gsap/SplitText.js"),
    import("./vendor/gsap/Flip.js"),
    import("./vendor/gsap/CustomEase.js"),
  ]);
  lib = { gsap: core.gsap, SplitText: split.SplitText, Flip: flip.Flip, CustomEase: ease.CustomEase };
}

export const { gsap, SplitText, Flip, CustomEase } = lib;
