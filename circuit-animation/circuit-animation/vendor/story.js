// The scripted conversation and every chapter of the promo, in one place so
// copy, bubbles, camera and hops can be edited together.
//
// Each chapter plays a timed animation once it is entered. `steps` is the
// chapter's timeline; `timeline()` below turns it into a list of steps with
// an explicit start time `at` (ms from the chapter start) using the default
// timings, so every step can also carry its own `at` or `delay`.
//
// Step kinds:
//   say(text)               user bubble
//   reply(text, src, ok)    assistant bubble (optional source / approved)
//   hop(a, b, { event })    line draws a → b (the camera holds one framing);
//                           `event: { type, name }` leaves an event label at
//                           the node the hop reaches (or `event.at`), which
//                           stays until the chapter changes
//   tag(name, value)        Grid tag: ineligible, check, marks
//                           (summary number n)
//   node(id, state)         sequence graph node: pending, running, done
//   card(name, value)       rail, skillMd, folder0, folder1, shared, convos
//   trace(n)                the first n trace chips (TRACES) are shown
//   clear(keepAsk)          the deck clears (previous exchange goes inactive)
//
// Chapter keys: dim, ineligible (ids for the "Not eligible" tags), recede,
// bubbles: false (column hidden), lit (nodes lit from the start), deckFrom
// (show that chapter's end state), camera (chapters without hops), freeze
// (keep the previous chapter's journey lit and framed, pulses off).
//
// Runtime truth for every hop list: messages reach the Orchestrator first,
// Project memory is read once (02 only), the Language model is only reached
// through the Orchestrator, and skills reach tools only through the Orchestrator.
window.PROMO_STORY = (() => {
  "use strict";

  // Placeholders (link targets, quote price, trace and event names) live in
  // config.js, which loads before this file.
  const CONFIG = window.ORCHESTRATOR_PAGE_CONFIG;
  if (!CONFIG) throw new Error("Orchestrator page: config.js must load before story.js");
  const HOME_URL = CONFIG.links.home || "https://rasa.com"; // the header logo
  const DOCS_URL = CONFIG.links.docs; // "Read the docs" and the header link
  const SE_URL = CONFIG.links.solutionsEngineer; // "Talk to a solutions engineer"
  const VIDEO_URL = CONFIG.links.walkthroughVideo; // "Watch the 2-minute walkthrough"
  const CARD_FEES_URL = CONFIG.links.cardFees; // "here" in the 07 reply (card fees page)
  const QUOTE_PRICE = CONFIG.quotePrice; // the 08 reply
  const E = CONFIG.events; // event types shown in the node labels

  const U = "user";
  const O = "engine";
  const M = "memory-project";
  const SM = "memory-skill-local";
  const L = "llm";
  const K = "rag";
  const X = "external";
  const CA = "skill:card_activation";
  const AP = "skill:appointments";
  const IQ = "skill:insurance_quote";
  const ACTIVATE = "tool:activate_card";
  const BOOK = "tool:book_appointment";
  const VERIFY = "tool:verify_customer";

  const hop = (from, to, opts) => ({ kind: "hop", hop: [from, to], ...opts });
  // An event label ("commands"): `type · name` at the node the hop reaches
  // (or `at`). Memory events get the Lavender dot.
  const ev = (type, name, at) => ({ event: { type, name, ...(at ? { at } : {}) } });
  const say = (text, opts) => ({ kind: "say", bubble: { who: "user", text }, ...opts });
  // `link` turns one word of the reply into a link: { text, href }.
  const reply = (text, source, approved, opts = {}) => {
    const { link, ...rest } = opts;
    return { kind: "reply", bubble: { who: "agent", text, source, approved, link }, ...rest };
  };
  const tag = (name, value = true, opts) => ({ kind: "tag", set: { [name]: value }, ...opts });
  const node = (id, state, opts) => ({ kind: "node", node: [id, state], ...opts });
  const card = (name, value = true, opts) => ({ kind: "card", set: { [name]: value }, ...opts });
  const trace = (n, opts) => ({ kind: "tag", set: { traces: n }, ...opts });
  const clear = (keepAsk = false) => ({ kind: "clear", clear: true, keepAsk, at: 0 });

  // Default timings (ms, Iteration 15: slower, so every hop can be
  // followed). The conversation leads, the Grid follows: the chapter's first
  // message (or card) enters with the copy at `lead`, its line starts 300ms
  // later, each hop draws in 850ms (ease-in-out) with a 250ms pause before
  // the next, plus a 500ms hold after a hop that leaves an event label; a
  // reply enters the moment the line reaching the User finishes, the next
  // user message follows 700ms later and its line 400ms after that.
  const T = {
    lead: 510, // chapter t = 0: the copy (and the first message) enter
    firstLine: 300, // chapter start → first line
    draw: 850, // one line hop
    hopGap: 250, // next hop after the previous finishes
    eventHold: 500, // extra pause after a hop with an event label
    afterReply: 700, // a reply, then the user's next message
    afterSay: 400, // a user message, then its line
    fade: 300, // bubbles, tags and cards fade + rise 12px
    tick: 150, // tag / node / card after a non-hop step
    stack: 300, // one card after another
    hold: 500, // after the last step
  };
  // Chapter 07 (Iteration 22): the two card-fees.pdf chips appear at
  // Knowledge as K→O starts (fade + rise), hold to be read, then travel the
  // K→O lane one after the other and dissolve at the Orchestrator. The next
  // hop (O→U) waits until the second chip has arrived.
  const SNIPPET = { appear: 300, hold: 1500, travel: 1800, gap: 400, dissolve: 300 };
  const snippetArrive = SNIPPET.hold + SNIPPET.gap + SNIPPET.travel; // from the K→O start
  // Turn a step list into steps with start times, using the defaults above.
  // `with: true` starts a step together with the previous one; `delay`
  // adds to the default; `at` pins it.
  function timeline(steps) {
    const out = [];
    let prev = null;
    let first = null;
    let lastReply = -Infinity;
    let lastHopEnd = -Infinity;
    let lastHopHold = 0;
    for (const raw of steps) {
      const step = { ...raw };
      // Clears and anything pinned before the lead run at the chapter start
      // without shifting the steps after them.
      if (step.kind === "clear" || (raw.at !== undefined && raw.at < T.lead)) { out.push(step); continue; }
      let at;
      const lineAfter = (p) => p.at + (p === first ? T.firstLine : T.afterSay);
      if (!prev) at = T.lead + (step.kind === "hop" ? T.firstLine : 0);
      else if (raw.with) at = prev.at;
      else if (step.kind === "hop") {
        at = prev.kind === "say" ? lineAfter(prev)
          : prev.kind === "hop" ? prev.end + T.hopGap + lastHopHold
          : prev === first ? prev.at + T.firstLine
          : Math.max(prev.at, lastHopEnd + T.hopGap + lastHopHold);
      } else if (step.kind === "say") {
        at = Math.max(prev.kind === "hop" ? prev.end : prev.at + T.tick, lastReply + T.afterReply);
      } else if (step.kind === "reply") {
        at = prev.kind === "hop" ? prev.end : prev.at + T.tick;
      } else if (prev.kind === "hop") {
        at = prev.end; // tags and graph nodes change as their hop lights
      } else if (step.kind === "card" && prev.kind === "card") {
        at = prev.at + T.stack;
      } else {
        at = prev.at + T.tick;
      }
      step.at = raw.at ?? at + (raw.delay || 0);
      if (step.kind === "hop") {
        lastHopEnd = step.end = step.at + T.draw;
        lastHopHold = step.wait ?? (step.event ? T.eventHold : 0);
      }
      if (step.kind === "reply") lastReply = step.at;
      out.push(step);
      first ||= step;
      prev = step;
    }
    const last = out.reduce((max, s) => Math.max(max, s.end ?? s.at + T.fade), 0);
    return { steps: out, duration: Math.max(T.lead + 600, last + T.hold) };
  }

  const skills = [
    { id: "card_activation", label: "Card activation" },
    { id: "appointments", label: "Appointments" },
    { id: "insurance_quote", label: "Insurance quote" },
    { id: "check_balance", label: "Check balance", filler: true },
    { id: "report_lost_card", label: "Report lost card", filler: true },
  ];
  const tools = [
    { id: "activate_card", label: "Activate card" },
    { id: "book_appointment", label: "Book appointment" },
    { id: "verify_customer", label: "Verify customer" },
    { id: "get_balance", label: "Get balance", filler: true },
    { id: "lock_card", label: "Lock card", filler: true },
  ];
  const memory = ["project", "skill-local"];

  // Section 04: the Studio-style sequence graph.
  const railSteps = ["confirm_card", "verify_customer", "activate_card", "confirm_done"];
  const railTitle = "ordered_block · activate_card";
  const skillMd = {
    file: "appointments/skill.md",
    description: "Books time with an adviser in branch.",
    instructions: [
      "Find a slot that suits the customer.",
      "Offer the nearest branch first.",
      "Confirm before booking.",
    ],
    tool: "Tool: Book appointment",
  };
  const folders = [
    { name: "Card activation", path: "card_activation/", owner: "Cards team", items: ["skill.md · instructions", "tools.py · tools", "memory.yml · memory", "responses.yml · responses"], usesShared: true },
    { name: "Appointments", path: "appointments/", owner: "Branch team", items: ["skill.md · instructions", "tools.py · tools", "memory.yml · memory", "responses.yml · responses"] },
  ];
  const sharedTool = { name: "Verify customer", note: "Shared tool, reached by name", noteShort: "· shared tool" }; // noteShort: the mobile pill
  // Chapter 11: the endless simulate → live → next version loop. One cycle
  // per version (starting at v1.4): CYCLE.simulated cards, then CYCLE.live
  // cards, then the next version. Each pair names its phase (`phase`:
  // simulated or live); the simulated and live cards draw, in order, from
  // the pairs of their own phase, so every pair always shows in a phase that
  // fits it. Each phase's list is at least two cycles long (9 simulated, 12
  // live), so no text repeats within two cycles. `result`: pass, fail or review (a live review card is flagged for
  // the next version: "→ v1.5"). `link`: the part of the reply that points
  // to something ("Here's a quote" → "a quote"), shown as a link.
  const CYCLE = { start: 1.4, simulated: 4, live: 5 };
  const convos = [
    // cycle A · simulated
    { phase: "simulated", user: "My new card came, can you switch it on?", reply: "Sure. Is it the card ending in 2210?", result: "pass" },
    { phase: "simulated", user: "Is there a fee for paying in dollars?", reply: "There's no fee for card payments.", result: "fail" },
    { phase: "simulated", user: "Activate my card, I don't know my account number", reply: "Your card is now active.", result: "review" },
    { phase: "simulated", user: "Can I see someone about a mortgage on Friday?", reply: "There's a slot at 10am on Friday. Book it?", result: "pass" },
    // cycle A · live
    { phase: "live", user: "Activate card pls", reply: "Happy to. Which card is it?", result: "pass" },
    { phase: "live", user: "What does it cost to take cash out in Spain?", reply: "Withdrawals abroad carry a small charge.", result: "pass" },
    { phase: "live", user: "I lost my card and moved house", reply: "Let's lock the card first, then your address.", result: "review" },
    { phase: "live", user: "Book me in for tomorrow, any branch", reply: "Tomorrow at 11am in the city branch?", result: "pass" },
    { phase: "live", user: "Yes that card, the 4678 one", reply: "Thanks. Please confirm your account digits.", result: "pass" },
    // cycle B · simulated
    { phase: "simulated", user: "what's my balance", reply: "Your balance is $3,204.18.", result: "fail" },
    { phase: "simulated", user: "Quote for travel cover, two weeks in Italy", reply: "Here's a quote from our insurance partner.", link: "a quote", result: "pass" },
    { phase: "simulated", user: "card not working at the shop??", reply: "Sorry about that. Is it the card ending in 4678?", result: "pass" },
    { phase: "simulated", user: "Can my partner use my appointment?", reply: "I can book one in their name too.", result: "review" },
    // cycle B · live
    { phase: "live", user: "I lost the letter with my card, help", reply: "I can lock that card for you right away.", result: "pass" },
    { phase: "live", user: "Move my Thursday slot to next week", reply: "Tuesday at 2pm is free. Move it there?", result: "pass" },
    { phase: "live", user: "Do you cover skiing on the travel plan?", reply: "Winter sports need an add-on. Want a quote?", result: "review" },
    { phase: "live", user: "Turn on contactless for me", reply: "Done. Contactless is on for the card ending in 4678.", result: "pass" },
    { phase: "live", user: "Can I pay my bill from abroad?", reply: "Yes, bill payments work the same abroad.", result: "review" },
    // Iteration 15: three more replies that point to something.
    { phase: "simulated", user: "Can I move my branch appointment?", reply: "Here's your new slot: Thursday 2pm.", link: "your new slot", result: "pass" },
    { phase: "live", user: "Send me the travel insurance details", reply: "I've sent the details here.", link: "here", result: "pass" },
    { phase: "live", user: "What will I pay in fees abroad?", reply: "Here's the fee breakdown.", link: "the fee breakdown", result: "pass" },
  ];
  // Chapter 09: trace chips along the frozen 08 journey, in path order.
  // Names are the OpenTelemetry spans the Orchestrator emits (provisional:
  // replace with real examples in config.js). `at` is a node id or a [from, to] line;
  // `side` is the preferred side (right, left, below, above; the first
  // clear one is used); `ms` is an optional duration after a middle dot.
  // The names come from config.js (`traces`, in this order).
  const TRACES = [
    { at: O, side: "right" },
    { at: L, side: "right" },
    { at: [O, X], side: "above", accent: "gold" }, // Iteration 19: the MCP span
    { at: O, side: "below" },
    { at: [O, U], side: "below" },
  ].map((chip, i) => ({ name: String(CONFIG.traces[i] ?? ""), ...chip })).filter((chip) => chip.name);
  const TRACE_GAP = 250; // one chip after another
  // Chapter 07: the document chips that travel back along K→O.
  const snippets = ["card-fees.pdf", "card-fees.pdf"];

  const sections = [
    {
      id: "hero",
      eyebrow: "The Orchestrator",
      headline: "Build agents you can *trust*",
      body: "Rasa's orchestrator runs every conversation with as much freedom as you give it. Scroll to follow one conversation and see who decides what.",
      hint: "Scroll to follow a conversation",
      caption: "11 chapters · 4 min",
      camera: { overview: true, zoom: 0.84 },
      steps: [],
    },
    {
      id: "question",
      eyebrow: "01 · The question",
      headline: "It starts with a *person*",
      body: "A real customer, a real problem, in their own words, typed or spoken.",
      camera: { focus: [U, O], distance: 48, yaw: -0.1 },
      lit: [U],
      steps: [say("Hi, I just got my new card in the post. Can you activate it?")],
    },
    {
      id: "understanding",
      eyebrow: "02 · Understanding",
      headline: "The orchestrator *narrows* the options. The model picks the next step",
      body: "Rasa checks what the conversation already knows, narrows the eligible skills and tools, and the model chooses from that list.",
      ineligible: [IQ, "skill:check_balance", "skill:report_lost_card"],
      steps: [
        hop(U, O), hop(O, M, ev(E.memoryRead, "Project memory")), hop(M, O),
        hop(O, L, ev(E.llmCall, "Language model")), hop(L, O),
        tag("ineligible"),
        hop(O, CA, ev(E.skillActivated, "Card activation")),
      ],
    },
    {
      id: "skills",
      eyebrow: "03 · Skills",
      headline: "Built from skills your team *owns*",
      body: "A skill is like a brief, it tells Rasa how to handle your business process and what rules to follow.",
      steps: [
        tag("ineligible", false, { at: 0 }),
        hop(CA, SM, ev(E.memoryRead, "Skill memory")), hop(SM, CA), hop(CA, O), hop(O, U),
        reply("Happy to. Is that the card ending in 4678?"),
        say("Yes, that one."),
        hop(U, O), hop(O, CA),
      ],
    },
    {
      id: "steps",
      eyebrow: "04 · Step-by-step skills",
      headline: "A skill can have *every* step defined",
      body: "Where improvising isn't acceptable, write the sequence and the agent runs it in order, in the wording you approved.",
      dim: { [L]: 0.3 },
      steps: [
        card("rail", ["done", "pending", "pending", "pending"]),
        hop(CA, O), hop(O, U),
        reply("Before I activate it, please confirm the last four digits of your account number.", null, true),
        node("verify_customer", "running", { with: true }),
        say("1192."),
        hop(U, O), hop(O, CA, ev(E.ruleCheck, "Requires customer verified")),
        node("verify_customer", "done", { with: true }),
        hop(CA, O), hop(O, ACTIVATE, ev(E.toolExecuted, "Activate card")),
        node("activate_card", "running"),
        hop(ACTIVATE, O),
        node("activate_card", "done"),
        node("confirm_done", "running", { with: true }),
        hop(O, U),
        reply("Your card ending in 4678 is now active.", null, true),
        node("confirm_done", "done", { with: true }),
      ],
    },
    {
      id: "flexible",
      eyebrow: "05 · Flexible skills",
      headline: "Or a skill can be a high level *brief*",
      body: "Describe what it's for, give it the tools, and let the model handle the conversation. Customers can also change subject mid-task; Rasa handles the side quest and returns to where it left off.",
      steps: [
        clear(),
        say("Thanks! Can I also see someone in branch about travel insurance?"),
        hop(U, O), hop(O, L, ev(E.llmCall, "Language model")), hop(L, O),
        hop(O, AP, ev(E.skillActivated, "Appointments")),
        card("skillMd"),
        hop(AP, O), hop(O, U),
        reply("Of course. There's a slot at your local branch on Thursday at 2pm, shall I book it?"),
      ],
    },
    {
      id: "tools",
      eyebrow: "06 · Tools",
      headline: "It acts through your tools, and checks the *rules* first",
      body: "Skills call your systems through tools, and every call passes your rules before it runs.",
      steps: [
        say("Yes please."),
        hop(U, O), hop(O, AP), hop(AP, O, ev(E.ruleCheck, "Requires customer verified")),
        tag("check"),
        hop(O, BOOK, ev(E.toolExecuted, "Book appointment")),
        tag("check", false),
        hop(BOOK, O), hop(O, U),
        reply("You're booked for Thursday at 2pm."),
      ],
    },
    {
      id: "knowledge",
      eyebrow: "07 · Knowledge",
      headline: "It answers from your *knowledge* bases",
      body: "Rasa searches the documents you gave it, answers from what it finds, and shows where it came from.",
      steps: [
        clear(),
        say("Great. Is there a fee if I use the card abroad?"),
        hop(U, O), hop(O, L, ev(E.llmCall, "Language model")), hop(L, O),
        hop(O, K, ev(E.knowledgeSearch, "card-fees.pdf")),
        // O→U starts once the second snippet chip reaches the Orchestrator.
        hop(K, O, { wait: snippetArrive - T.draw - T.hopGap }), hop(O, U),
        reply("No fee on purchases abroad. Cash withdrawals carry a charge, details here.", "card-fees.pdf", false, { link: { text: "here", href: CARD_FEES_URL } }),
      ],
    },
    {
      id: "agents",
      eyebrow: "08 · Other agents",
      headline: "It works *alongside* the agents you already run",
      body: "Skills can call tools hosted anywhere, including MCP servers, so the systems and agents your company already has become part of the conversation.",
      steps: [
        clear(),
        say("Can I get a quote for travel insurance? I'll be in Spain next week on vacation."),
        hop(U, O), hop(O, L, ev(E.llmCall, "Language model")), hop(L, O),
        hop(O, X, ev(E.mcpToolExecuted, "Travel insurance agent")), hop(X, O), hop(O, U),
        reply(`Here's a quote from our insurance partner: one week in Spain for ${QUOTE_PRICE}. Want me to send the details?`),
      ],
    },
    {
      id: "traces",
      eyebrow: "09 · Traces",
      headline: "A clear answer. A *trace* of how it got there",
      body: "Every turn records its route from question to reply, ready for whoever asks why.",
      freeze: "agents",
      steps: [
        ...TRACES.map((_, n) => trace(n + 1, { at: T.lead + n * TRACE_GAP })),
        say("Perfect, thanks.", { at: T.lead + (TRACES.length - 1) * TRACE_GAP + 450 + 250 }),
      ],
    },
    {
      id: "skills-as-processes",
      eyebrow: "10 · Skills as processes",
      headline: "Every skill represents a *process* in your business",
      body: "Compose the skill with the instructions, tools, memory, and rules, share it with other teams in your organization.",
      camera: { overview: true, zoom: 1.1 },
      recede: true,
      bubbles: false,
      steps: [
        clear(),
        card("folder0"),
        card("folder1"),
        card("shared", true, { delay: 200 }),
      ],
    },
    {
      id: "simulated",
      eyebrow: "11 · Simulate and learn",
      headline: "Test with *simulated* customers before it ships",
      body: "Then take everything you learn from live and bring it into the next version.",
      camera: { overview: true, zoom: 1.1 },
      recede: true,
      bubbles: false,
      steps: [clear(), card("convos")],
    },
    {
      id: "cta",
      headline: "One orchestrator for *every* conversation your company has",
      body: "Most teams build this layer themselves. You don’t have to.\nRead the docs, or walk through your use case with an engineer.",
      camera: { overview: true, zoom: 0.84, yaw: 0.2 },
      bubbles: false,
      deckFrom: "traces",
      cta: [
        { id: "docs", label: "Read the docs", kind: "text", href: DOCS_URL },
        { id: "solutions_engineer", label: "Talk to a solutions engineer", kind: "primary", href: SE_URL },
      ],
      steps: [],
    },
  ];

  for (const section of sections) Object.assign(section, timeline(section.steps));

  return { T, SNIPPET, HOME_URL, DOCS_URL, SE_URL, VIDEO_URL, CARD_FEES_URL, QUOTE_PRICE, CYCLE, TRACES, skills, tools, memory, railSteps, railTitle, skillMd, folders, sharedTool, convos, snippets, sections };
})();
