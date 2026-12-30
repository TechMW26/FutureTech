// Orchestrator page · configuration.
//
// Every placeholder the page needs lives here. Edit the values below, or
// override any of them from the host page by defining
// `window.ORCHESTRATOR_PAGE_CONFIG` *before* this file loads (see
// embed-example.html). Host values win; anything left out keeps the default.
//
// A link set to "#" is treated as "not ready yet": clicking it does nothing.
(() => {
  "use strict";

  const defaults = {
    // ------------------------------------------------------------ links
    links: {
      home: "https://rasa.com", // HOME_URL: the Rasa logo in the header (Iteration 18); same tab
      docs: "https://rasa.com/docs/", // "Read the docs" (header, closing CTA, contact form success); same tab
      // "Talk to a solutions engineer" (header and closing CTA) opens the
      // contact form pop-up (Iteration 17); this URL is only the link's href
      // for no-JS / open-in-new-tab, and the fallback if the form is off.
      solutionsEngineer: "#",
      privacy: "https://rasa.com/privacy-policy", // "Privacy Policy" in the contact form (new tab)
      // VIDEO_URL: "Watch the 2-minute walkthrough" pill on the hero. A
      // YouTube link: the video id is read from it and the pill opens the
      // video in a pop-up (youtube-nocookie.com player, loaded on click).
      // Any other link opens as a normal link; "#" does nothing.
      walkthroughVideo: "https://www.youtube.com/watch?v=h8ueyKNT4Nk",
      cardFees: "#", // the word "here" in the chapter 07 reply (card fees page)
    },

    // ------------------------------------------------------------ contact form
    // "Talk to a solutions engineer" opens a contact form pop-up (same fields
    // and consent as rasa.com/connect-with-rasa). Submission, in order:
    //   1. `endpoint` set: POST the payload (JSON, HubSpot shape) there;
    //   2. `hubspotPortalId` and `hubspotFormId` set: the HubSpot Forms API,
    //      https://api.hsforms.com/submissions/v3/integration/submit/{portalId}/{formId};
    //   3. neither: simulated success after 800ms, payload logged to the
    //      console (placeholder until the real IDs are set). See HANDOFF.md.
    form: {
      enabled: true, // false: the buttons link to links.solutionsEngineer instead
      endpoint: "", // FORM_ENDPOINT: an own endpoint instead of HubSpot (optional)
      hubspotPortalId: "", // HUBSPOT_PORTAL_ID
      hubspotFormId: "", // HUBSPOT_FORM_ID
      // HubSpot subscription type for the communications checkbox (from the
      // portal's subscription settings). Empty: the consent is still sent,
      // without a communications entry.
      hubspotSubscriptionTypeId: "",
      // HubSpot field names (the connect-with-rasa form's).
      fields: { firstName: "firstname", lastName: "lastname", email: "email" },
      // Copy (may change).
      title: "Talk to a solutions engineer",
      intro: "Tell us what you’re building and get a 1:1 walkthrough of Rasa on your use case.",
      privacy: "Rasa is committed to your privacy. We will store and process your personal information to share the content you requested and to share updates and news about the company. For more information, please review our {Privacy Policy}.",
      consent: "I agree to communications from Rasa.",
      unsubscribe: "You can unsubscribe from these communications at any time.",
      submit: "Submit",
      required: "This field is required",
      invalidEmail: "Enter a valid work email",
      blockedEmail: "Please use your work email",
      failed: "Something went wrong. Please try again.",
      successTitle: "Request sent",
      successText: "A solutions engineer will reach out to set up a time.",
      successTextMobile: "A solutions engineer will reach out to set up a time. In the meantime, explore the docs.",
    },

    // ------------------------------------------------------------ story
    // The insurance quote in the chapter 08 reply ("one week in Spain for €24").
    // Placeholder until the insurance partner supplies the real price.
    quotePrice: "€24",

    // Chapter 09 trace chips, in path order: the OpenTelemetry span names the
    // Orchestrator emits. Provisional; replace with real span names. Exactly
    // five, matching the five chip positions on the 08 journey:
    //   1 at the Orchestrator, 2 at the Language model, 3 on the line to the
    //   external agent, 4 at the Orchestrator, 5 on the line back to the user.
    traces: [
      "message_received",
      "llm_call",
      "mcp_tool_executed",
      "tool_executed",
      "response_sent",
    ],

    // Event types shown inside the node labels in chapters 01 to 08
    // ("tool_executed · Activate card"). Provisional; keys are fixed, values
    // are what is displayed.
    events: {
      memoryRead: "memory_read",
      llmCall: "llm_call",
      skillActivated: "skill_activated",
      ruleCheck: "rule_check",
      toolExecuted: "tool_executed",
      mcpToolExecuted: "mcp_tool_executed",
      knowledgeSearch: "knowledge_search",
    },

    // ------------------------------------------------------------ embed
    // The element the page mounts into. Its id must stay "orchestrator-page":
    // every style in promo.css is scoped to #orchestrator-page.
    mount: "#orchestrator-page",

    // Chapters are reflected in the URL hash (#skills, #traces, ...), so the
    // back button and shared links land on a chapter. Set to false if the
    // host page uses the hash for something else.
    hashNavigation: true,

    // "bundled": a private copy of GSAP 3.13 (src/vendor/gsap), isolated from
    //   any GSAP the host site loads. Recommended.
    // "host": reuse the host page's window.gsap, which must be 3.13 or newer
    //   with SplitText, Flip and CustomEase already registered on window.
    //   Falls back to "bundled" if any of them is missing. See HANDOFF.md.
    gsap: "bundled",

    // Analytics hook. Called for every CTA click, chapter-menu and contact
    // form action:
    //   onEvent({ name, ...detail })
    // The same detail is also dispatched as a DOM CustomEvent
    // "orchestrator-page:event" on the mount element (it bubbles), so a tag
    // manager can listen without touching this file. See HANDOFF.md for the
    // list of events.
    onEvent: null,
  };

  const host = window.ORCHESTRATOR_PAGE_CONFIG || {};
  const merged = { ...defaults, ...host };
  merged.links = { ...defaults.links, ...(host.links || {}) };
  merged.events = { ...defaults.events, ...(host.events || {}) };
  merged.form = { ...defaults.form, ...(host.form || {}) };
  merged.form.fields = { ...defaults.form.fields, ...((host.form || {}).fields || {}) };
  merged.traces = Array.isArray(host.traces) ? host.traces : defaults.traces;
  window.ORCHESTRATOR_PAGE_CONFIG = Object.freeze(merged);
})();
