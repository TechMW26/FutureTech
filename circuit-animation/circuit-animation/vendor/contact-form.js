// Contact form pop-up (Iteration 17): "Talk to a solutions engineer" opens
// it instead of linking away. Figma "Contact form pop-up" and the
// Components "Form field", "Checkbox", "Contact form", "Contact form ·
// Success". Same fields and consent as rasa.com/connect-with-rasa.
//
// Desktop and tablet: a centred modal over the page (dimmed to 72%, slightly
// blurred); opens with a fade, 12px rise and a slight scale (300ms
// ease-out), closes in reverse. Mobile: a bottom sheet (radius 20 at the
// top, grab handle) that slides up (380ms ease-out) and closes on a swipe
// down; on success its content crossfades into the success state and its
// height eases to fit. Close button, Esc and a backdrop click close it;
// focus is trapped inside and returns to the button that opened it.
//
// Submission (config.js `form`): an own `endpoint`, else the HubSpot Forms
// API with `hubspotPortalId` / `hubspotFormId`, else a simulated success
// after 800ms with the payload logged (see HANDOFF.md).
//
// Everything lives in the page container (`root`); ids carry the op-
// prefix; every style is in promo.css under #orchestrator-page .cf.
const SVG_CLOSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg>';
const SVG_CHECK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.5-5"/></svg>';
const SVG_BADGE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.4l4 3.9 8-8.6"/></svg>';
const SVG_SPIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" opacity="0.25"/><path d="M8 2a6 6 0 0 1 6 6"/></svg>';
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const HUBSPOT = "https://api.hsforms.com/submissions/v3/integration/submit";

const node = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

export function createContactForm({ root, gsap, config, docsUrl, privacyUrl, layout, touch, sec, track, onOpen, onClose }) {
  const copy = config;
  const state = { open: false, opener: null, sheet: false, sending: false, done: false, drag: null, inert: [] };

  // ------------------------------------------------------------ markup
  const wrap = node("div", "cf-root");
  const backdrop = node("div", "cf-backdrop");
  const dialog = node("div", "cf");
  dialog.id = "op-contact";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "op-cf-title");
  dialog.tabIndex = -1;
  const panel = node("div", "cf-panel");
  const grab = node("div", "cf-grab");
  grab.setAttribute("aria-hidden", "true");
  const scroller = node("div", "cf-scroll");

  // The form view.
  const form = node("form", "cf-view cf-form");
  form.noValidate = true;
  const head = node("div", "cf-head");
  const titles = node("div", "cf-titles");
  const title = node("h2", "cf-title", copy.title);
  title.id = "op-cf-title";
  titles.append(title, node("p", "cf-intro", copy.intro));
  const closeButton = node("button", "cf-close");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close");
  closeButton.innerHTML = SVG_CLOSE;
  head.append(titles, closeButton);

  const fields = {};
  const field = (key, label, type, autocomplete) => {
    const box = node("div", "cf-field");
    const id = `op-cf-${key}`;
    const lab = node("label", "cf-label", label);
    lab.htmlFor = id;
    const input = node("input", "cf-input");
    Object.assign(input, { id, type, name: key, autocomplete, required: true });
    if (type === "email") input.inputMode = "email";
    input.setAttribute("aria-describedby", `${id}-error`);
    const error = node("p", "cf-error");
    error.id = `${id}-error`;
    error.hidden = true;
    box.append(lab, input, error);
    fields[key] = { box, input, error, touched: false };
    return box;
  };
  const row = node("div", "cf-row");
  row.append(field("firstName", "First name*", "text", "given-name"), field("lastName", "Last name*", "text", "family-name"));
  const email = field("email", "Work email*", "email", "email");

  const privacy = node("p", "cf-privacy");
  const [before, linkText, after] = copy.privacy.split(/\{([^}]+)\}/);
  const privacyLink = node("a", "cf-link", linkText || "Privacy Policy");
  Object.assign(privacyLink, { href: privacyUrl, target: "_blank", rel: "noopener" });
  privacy.append(before || "", privacyLink, after || "");

  const consent = node("div", "cf-consent");
  const check = node("label", "cf-check");
  const checkbox = node("input", "cf-checkbox");
  Object.assign(checkbox, { type: "checkbox", name: "communications", id: "op-cf-consent" });
  const box = node("span", "cf-box");
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = SVG_CHECK;
  check.append(checkbox, box, node("span", "cf-check-text", copy.consent));
  consent.append(check, node("p", "cf-unsub", copy.unsubscribe));

  const failed = node("p", "cf-failed");
  failed.setAttribute("role", "alert");
  failed.hidden = true;
  const submit = node("button", "cf-submit");
  submit.type = "submit";
  const spinner = node("span", "cf-spinner");
  spinner.innerHTML = SVG_SPIN;
  submit.append(node("span", "cf-submit-label", copy.submit), spinner);
  form.append(head, row, email, privacy, consent, failed, submit);

  // The success view.
  const success = node("div", "cf-view cf-success");
  success.hidden = true;
  const badge = node("span", "cf-badge");
  badge.innerHTML = SVG_BADGE;
  const doneTitle = node("h2", "cf-done-title", copy.successTitle);
  doneTitle.id = "op-cf-done-title";
  doneTitle.tabIndex = -1;
  const doneText = node("p", "cf-done-text");
  const actions = node("div", "cf-actions");
  const doneClose = node("button", "cf-btn cf-btn-outline");
  doneClose.type = "button";
  const doneDocs = node("a", "cf-btn cf-btn-primary", "Read the docs");
  doneDocs.href = docsUrl;
  doneDocs.dataset.cta = "docs";
  doneDocs.dataset.ctaPlacement = "contact_form";
  actions.append(doneClose, doneDocs);
  success.append(badge, doneTitle, doneText, actions);

  scroller.append(form, success);
  panel.append(grab, scroller);
  dialog.append(panel);
  wrap.append(backdrop, dialog);
  wrap.hidden = true;
  root.append(wrap);

  // Mobile and desktop differ in copy and button style only.
  function applyMode() {
    state.sheet = layout() === "mobile";
    wrap.classList.toggle("is-sheet", state.sheet);
    doneText.textContent = state.sheet ? copy.successTextMobile : copy.successText;
    doneClose.textContent = state.sheet ? "Done" : "Close";
    // Mobile: a cream Done, the docs as a text link below; desktop: Close
    // (outline) and Read the docs (cream) side by side.
    doneClose.className = `cf-btn ${state.sheet ? "cf-btn-primary" : "cf-btn-outline"}`;
    doneDocs.className = `cf-btn ${state.sheet ? "cf-btn-text" : "cf-btn-primary"}`;
  }

  // ------------------------------------------------------- validation
  const value = (key) => fields[key].input.value.trim();
  function errorFor(key) {
    const v = value(key);
    if (!v) return copy.required;
    if (key === "email" && !EMAIL.test(v)) return copy.invalidEmail;
    return "";
  }
  function showError(key, message) {
    const f = fields[key];
    const was = !f.error.hidden;
    f.box.classList.toggle("is-error", Boolean(message));
    f.input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) {
      f.error.textContent = message;
      f.error.hidden = false;
      if (!was) gsap.fromTo(f.error, { opacity: 0, y: -4 }, { opacity: 1, y: 0, duration: sec(200), ease: "ease-out" });
    } else if (was) {
      f.error.hidden = true;
    }
  }
  for (const key of Object.keys(fields)) {
    const f = fields[key];
    f.input.addEventListener("blur", () => {
      // On blur, once something was typed (an untouched empty field waits
      // for submit, so tabbing through does not light every field red).
      if (f.input.value || f.touched) { f.touched = true; showError(key, errorFor(key)); }
    });
    f.input.addEventListener("input", () => {
      f.touched = true;
      if (!f.error.hidden) showError(key, errorFor(key)); // clears as soon as it is valid
      failed.hidden = true;
    });
  }

  // ------------------------------------------------------- submission
  function cookie(name) {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : "";
  }
  function payload() {
    const names = config.fields;
    const hutk = cookie("hubspotutk");
    const communications = config.hubspotSubscriptionTypeId
      ? [{ value: checkbox.checked, subscriptionTypeId: Number(config.hubspotSubscriptionTypeId), text: copy.consent }]
      : [];
    return {
      submittedAt: Date.now(),
      fields: [
        { objectTypeId: "0-1", name: names.firstName, value: value("firstName") },
        { objectTypeId: "0-1", name: names.lastName, value: value("lastName") },
        { objectTypeId: "0-1", name: names.email, value: value("email") },
      ],
      context: { pageUri: location.href, pageName: document.title, ...(hutk ? { hutk } : {}) },
      legalConsentOptions: {
        consent: {
          consentToProcess: true,
          text: `${before || ""}${linkText || ""}${after || ""}`,
          communications,
        },
      },
      // Not a HubSpot field: kept for an own endpoint and the console log.
      communicationsConsent: checkbox.checked,
    };
  }
  async function send(data) {
    const { communicationsConsent, ...hubspot } = data;
    if (config.endpoint) {
      const res = await fetch(config.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(`endpoint ${res.status}`);
      return;
    }
    if (config.hubspotPortalId && config.hubspotFormId) {
      const url = `${HUBSPOT}/${encodeURIComponent(config.hubspotPortalId)}/${encodeURIComponent(config.hubspotFormId)}`;
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(hubspot) });
      if (!res.ok) {
        // The HubSpot form blocks free email providers (gmail etc.): say so on the field.
        const body = await res.json().catch(() => ({}));
        if (body.errors?.some((e) => e.errorType === "BLOCKED_EMAIL")) throw Object.assign(new Error("HubSpot BLOCKED_EMAIL"), { field: "email" });
        throw new Error(`HubSpot ${res.status}`);
      }
      return;
    }
    // Placeholder until the real IDs are set (config.js `form`).
    console.info("[orchestrator-page] contact form (simulated, no form IDs set):", data);
    void communicationsConsent;
    await new Promise((resolve) => setTimeout(resolve, 800));
  }
  let spin = null;
  function sending(on) {
    state.sending = on;
    submit.disabled = on;
    submit.classList.toggle("is-sending", on);
    submit.setAttribute("aria-busy", on ? "true" : "false");
    spin?.kill();
    spin = null;
    if (on && sec(1)) spin = gsap.to(spinner.firstElementChild, { rotation: 360, duration: 0.8, ease: "none", repeat: -1, transformOrigin: "50% 50%" });
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.sending) return;
    failed.hidden = true;
    let first = null;
    for (const key of Object.keys(fields)) {
      fields[key].touched = true;
      const message = errorFor(key);
      showError(key, message);
      if (message && !first) first = fields[key].input;
    }
    if (first) { first.focus(); return; }
    const data = payload();
    track("form_submit", { communications: checkbox.checked });
    sending(true);
    try {
      await send(data);
      sending(false);
      track("form_success", {});
      showSuccess();
    } catch (error) {
      sending(false);
      if (error.field) {
        showError(error.field, copy.blockedEmail);
        fields[error.field].input.focus();
        return;
      }
      console.error("[orchestrator-page] contact form", error);
      failed.textContent = copy.failed;
      failed.hidden = false;
    }
  });

  // ------------------------------------------------- success state
  function showSuccess() {
    state.done = true;
    dialog.setAttribute("aria-labelledby", "op-cf-done-title");
    const from = panel.getBoundingClientRect();
    const view = form.getBoundingClientRect();
    const port = scroller.getBoundingClientRect();
    // The form leaves the flow where it is and fades; the success view
    // takes its place; the panel eases from the old size to the new one.
    Object.assign(form.style, { position: "absolute", top: `${view.top - port.top + scroller.scrollTop}px`, left: "0", width: `${view.width}px` });
    success.hidden = false;
    panel.classList.add("is-done");
    scroller.scrollTop = 0;
    const to = panel.getBoundingClientRect();
    const d = sec(state.sheet ? 380 : 400);
    gsap.fromTo(panel, { width: from.width, height: from.height }, { width: to.width, height: to.height, duration: d, ease: "ease-in-out", clearProps: "width,height" });
    gsap.to(form, { opacity: 0, duration: sec(200), ease: "ease-in", onComplete: () => { form.hidden = true; form.removeAttribute("style"); } });
    gsap.fromTo(success, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: sec(450), delay: sec(150), ease: "ease-out", clearProps: "transform" });
    gsap.fromTo(badge, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: sec(450), delay: sec(220), ease: "ease-out" });
    doneTitle.focus({ preventScroll: true });
  }
  function resetForm() {
    form.reset();
    for (const key of Object.keys(fields)) { fields[key].touched = false; showError(key, ""); }
    failed.hidden = true;
    form.hidden = false;
    form.removeAttribute("style");
    success.hidden = true;
    panel.classList.remove("is-done");
    gsap.set([form, success, badge, panel], { clearProps: "all" });
    dialog.setAttribute("aria-labelledby", "op-cf-title");
    state.done = false;
  }

  // ------------------------------------------------------ open / close
  const focusables = () => [...dialog.querySelectorAll("a[href], button:not([disabled]), input:not([disabled])")]
    .filter((el) => !el.closest("[hidden]") && el.getClientRects().length);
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
    if (state.open) return;
    if (state.done) resetForm();
    state.open = true;
    state.opener = opener || document.activeElement;
    applyMode();
    wrap.hidden = false;
    setInert(true);
    onOpen?.();
    track("form_open", { placement: opener?.dataset?.ctaPlacement || "" });
    gsap.killTweensOf([backdrop, panel]);
    gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: sec(state.sheet ? 250 : 300), ease: "ease-out" });
    if (state.sheet) {
      gsap.fromTo(panel, { yPercent: 102, y: 0, opacity: 1, scale: 1 }, { yPercent: 0, duration: sec(380), ease: "ease-out" });
    } else {
      gsap.fromTo(panel, { opacity: 0, y: 12, scale: 0.98, yPercent: 0 }, { opacity: 1, y: 0, scale: 1, duration: sec(300), ease: "ease-out" });
    }
    syncViewport();
    // A pointer user on a large screen starts typing at once; on touch the
    // keyboard would cover the sheet before it is seen, so the dialog takes
    // focus instead.
    if (!touch() && !state.sheet) fields.firstName.input.focus({ preventScroll: true });
    else dialog.focus({ preventScroll: true });
  }
  function close() {
    if (!state.open) return;
    state.open = false;
    gsap.killTweensOf([backdrop, panel]);
    const done = () => {
      wrap.hidden = true;
      gsap.set(panel, { clearProps: "transform,opacity" });
      if (state.done) resetForm();
    };
    gsap.to(backdrop, { autoAlpha: 0, duration: sec(250), ease: "ease-in" });
    if (state.sheet) gsap.to(panel, { yPercent: 102, duration: sec(300), ease: "ease-in", onComplete: done });
    else gsap.to(panel, { opacity: 0, y: 12, scale: 0.98, duration: sec(250), ease: "ease-in", onComplete: done });
    if (!sec(1)) done();
    setInert(false);
    onClose?.();
    const opener = state.opener;
    state.opener = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  closeButton.addEventListener("click", () => close());
  doneClose.addEventListener("click", () => close());
  backdrop.addEventListener("click", () => close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); }); // the margin around the card
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key !== "Tab") return;
    const list = focusables();
    if (!list.length) { event.preventDefault(); return; }
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  // Focus that escapes (e.g. a click on the dimmed page) comes back.
  document.addEventListener("focusin", (event) => {
    if (state.open && !dialog.contains(event.target)) (focusables()[0] || dialog).focus({ preventScroll: true });
  });

  // ---------------------------------------- mobile: swipe down, keyboard
  panel.addEventListener("touchstart", (event) => {
    if (!state.sheet || event.touches.length !== 1) return;
    // From the top of the sheet's content only (otherwise it scrolls).
    if (scroller.scrollTop > 0 && !grab.contains(event.target)) return;
    state.drag = { y: event.touches[0].clientY, t: performance.now(), dy: 0 };
  }, { passive: true });
  panel.addEventListener("touchmove", (event) => {
    const drag = state.drag;
    if (!drag) return;
    drag.dy = Math.max(0, event.touches[0].clientY - drag.y);
    if (drag.dy > 0 && event.cancelable) event.preventDefault();
    gsap.set(panel, { y: drag.dy });
  }, { passive: false });
  panel.addEventListener("touchend", () => {
    const drag = state.drag;
    state.drag = null;
    if (!drag || !drag.dy) return;
    const quick = drag.dy > 30 && performance.now() - drag.t < 250;
    if (drag.dy > 90 || quick) close();
    else gsap.to(panel, { y: 0, duration: sec(200), ease: "ease-out" });
  });

  // On-screen keyboard: the sheet sits on the visual viewport (above the
  // keyboard), never taller than it, scrolls inside itself and keeps the
  // focused field in view.
  const vv = window.visualViewport;
  function syncViewport() {
    if (!state.open) return;
    if (!vv || !state.sheet) {
      wrap.style.removeProperty("--cf-vh");
      wrap.style.removeProperty("--cf-kb");
      return;
    }
    const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    wrap.style.setProperty("--cf-vh", `${Math.round(vv.height)}px`);
    wrap.style.setProperty("--cf-kb", `${Math.round(keyboard)}px`);
    const active = document.activeElement;
    if (active && scroller.contains(active) && active.matches("input")) keepInView(active);
  }
  function keepInView(input) {
    const box = (input.closest(".cf-field") || input).getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    if (box.bottom > view.bottom - 12) scroller.scrollTop += box.bottom - view.bottom + 12;
    else if (box.top < view.top + 12) scroller.scrollTop -= view.top + 12 - box.top;
  }
  vv?.addEventListener("resize", syncViewport);
  vv?.addEventListener("scroll", syncViewport);
  scroller.addEventListener("focusin", (event) => {
    if (state.sheet && event.target.matches("input")) setTimeout(() => keepInView(event.target), 300);
  });

  // The layout changes while open (rotation, resize): switch look in place.
  function relayout() {
    if (!state.open) return;
    const was = state.sheet;
    applyMode();
    if (was !== state.sheet) gsap.set(panel, { clearProps: "transform,opacity" });
    syncViewport();
  }

  // Sheet and docs link styles need the success copy before first open.
  applyMode();
  return { open, close, relayout, isOpen: () => state.open, contains: (target) => wrap.contains(target), element: wrap };
}
