// Walkthrough video pop-up: "Watch the 2-minute walkthrough" opens the
// YouTube video in a pop-up instead of linking away.
//
// The contact form's shell (contact-form.js): the page dimmed to 72% with a
// 4px blur, a centred dark glass card (Taupe 500 outline, radius 16) with
// the round close button top right; fade + 12px rise + slight scale (300ms
// ease-out), reverse to close. The video fills the card at 16:9, up to 960px
// wide, 16px side margins up to 899px wide; a phone in landscape gives the
// video the screen's height (the close button moves beside the card).
//
// Privacy: the player is youtube-nocookie.com, and its iframe is only
// created when the pop-up opens (nothing loads from YouTube before the
// click); it is removed on close, which stops the video.
//
// Close button, Esc and a click / tap on the backdrop close it; focus is
// trapped inside and returns to the pill. Everything lives in the page
// container (`root`); ids carry the op- prefix; styles are in promo.css
// under #orchestrator-page .vp.
const SVG_CLOSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg>';
const TITLE = "2-minute walkthrough";

const node = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

// The video id from a YouTube link (watch?v=, youtu.be/, /embed/, /shorts/,
// /live/), or "" when the link is not a YouTube video.
export function youtubeId(url) {
  let u;
  try { u = new URL(url, location.href); } catch { return ""; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const ok = (id) => (/^[\w-]{11}$/.test(id || "") ? id : "");
  if (host === "youtu.be") return ok(u.pathname.split("/")[1]);
  if (!/^(youtube\.com|youtube-nocookie\.com)$/.test(host)) return "";
  if (u.pathname === "/watch") return ok(u.searchParams.get("v"));
  const [, kind, id] = u.pathname.split("/");
  return ["embed", "shorts", "live", "v"].includes(kind) ? ok(id) : "";
}

export function createVideoPopup({ root, gsap, url, sec, track, onOpen, onClose }) {
  const id = youtubeId(url);
  const state = { open: false, opener: null, inert: [] };

  // ------------------------------------------------------------ markup
  const wrap = node("div", "vp-root");
  const backdrop = node("div", "vp-backdrop");
  const dialog = node("div", "vp");
  dialog.id = "op-video";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", TITLE);
  dialog.tabIndex = -1;
  const panel = node("div", "vp-panel");
  const frame = node("div", "vp-frame");
  const closeButton = node("button", "cf-close vp-close");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close");
  closeButton.innerHTML = SVG_CLOSE;
  panel.append(frame, closeButton);
  dialog.append(panel);
  wrap.append(backdrop, dialog);
  wrap.hidden = true;
  root.append(wrap);

  let player = null;
  function load() {
    player = document.createElement("iframe");
    player.className = "vp-player";
    player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    player.title = `Rasa Orchestrator: ${TITLE}`;
    player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    player.allowFullscreen = true;
    // YouTube's embed needs the page's origin as the referrer.
    player.referrerPolicy = "strict-origin-when-cross-origin";
    frame.append(player);
  }
  function unload() {
    player?.remove(); // stops the video
    player = null;
  }

  // ------------------------------------------------------ open / close
  function setInert(on) {
    if (on) {
      state.inert = [...root.children].filter((child) => child !== wrap && !child.inert);
      state.inert.forEach((child) => { child.inert = true; });
    } else {
      state.inert.forEach((child) => { child.inert = false; });
      state.inert = [];
    }
  }
  function open(opener) {
    if (state.open || !id) return;
    state.open = true;
    state.opener = opener || document.activeElement;
    wrap.hidden = false;
    setInert(true);
    onOpen?.();
    track("video_open", { video: id });
    load();
    gsap.killTweensOf([backdrop, panel]);
    gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: sec(300), ease: "ease-out" });
    gsap.fromTo(panel, { opacity: 0, y: 12, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: sec(300), ease: "ease-out" });
    closeButton.focus({ preventScroll: true });
  }
  function close() {
    if (!state.open) return;
    state.open = false;
    unload();
    gsap.killTweensOf([backdrop, panel]);
    const done = () => {
      wrap.hidden = true;
      gsap.set(panel, { clearProps: "transform,opacity" });
    };
    gsap.to(backdrop, { autoAlpha: 0, duration: sec(250), ease: "ease-in" });
    gsap.to(panel, { opacity: 0, y: 12, scale: 0.98, duration: sec(250), ease: "ease-in", onComplete: done });
    if (!sec(1)) done();
    setInert(false);
    onClose?.();
    const opener = state.opener;
    state.opener = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  closeButton.addEventListener("click", () => close());
  backdrop.addEventListener("click", () => close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); }); // the margin around the card
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key !== "Tab") return;
    // Two stops: the close button and the player.
    const list = [closeButton, player].filter(Boolean);
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  // Focus that leaves (tabbing out of the player, a click on the page)
  // comes back to the close button.
  document.addEventListener("focusin", (event) => {
    if (state.open && !dialog.contains(event.target)) closeButton.focus({ preventScroll: true });
  });

  return { open, close, isOpen: () => state.open, contains: (target) => wrap.contains(target), ready: Boolean(id), element: wrap };
}
