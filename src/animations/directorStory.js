// Scroll timeline from directorcontent.html, scoped to the mounted story.
export function mountDirectorStory(root) {
  const $ = selector => root.querySelector(selector);
  const $$ = selector => [...root.querySelectorAll(selector)];

  const stage = $(".mw-stage");
  const intro = $(".mw-intro");
  const outro = $(".mw-outro");
  const copy = $(".mw-copy");
  const lines = $$(".mw-line");

  const pointer = $(".mw-pointer");
  const pointerName = $(".mw-pointer-name");

  const canvas = $(".mw-dotted-canvas");
  const ripple = $(".mw-ripple");
  const clickDot = $(".mw-click-dot");

  const selectionFrame = $(".mw-selection-frame");
  const profileContent = $(".mw-profile-content");

  const divider = $(".mw-divider");
  const reveals = $$(".mw-reveal");

  const ask = $(".mw-ask");
  const think = $(".mw-think");
  const real = $(".mw-real");
  const signature = $(".mw-signature");

  const researchWord = $("#mwResearch");
  const designWord = $("#mwDesign");
  const thinkingWord = $("#mwThinking");
  const productWord = $("#mwProduct");

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const clamp = (value, min = 0, max = 1) =>
    Math.max(min, Math.min(max, value));

  const mix = (a, b, t) => a + (b - a) * t;

  const range = (value, start, end) =>
    clamp((value - start) / (end - start));

  const smooth = t => t * t * (3 - 2 * t);

  const ease = (value, start, end) =>
    smooth(range(value, start, end));

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const point = (x, y) => ({ x, y });

  const between = (a, b, t) => ({
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t)
  });

  const paths = {};

  let W = 0;
  let H = 0;
  let mobile = false;
  let positions = {};

  let current = 0;
  let target = 0;
  let animationFrame = null;
  let previousTime = 0;

  let clickStart = null;
  let clickElapsed = 0;
  let clickComplete = false;

  let cachedLabelWidth = 120;

  const CLICK_POINT = 0.735;
  const CLICK_DURATION = 700;

  /* ==========================================
     SETUP SVG DRAWING
  ========================================== */

  $$(".mw-ink path:not(.mw-tip)").forEach(path => {
    const length = path.getTotalLength();

    paths[path.id] = { path, length };

    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
    path.style.opacity = 0;
  });

  function draw(id, progress) {
    const item = paths[id];
    const t = clamp(progress);

    item.path.style.strokeDashoffset =
      item.length * (1 - t);

    item.path.style.opacity = t > 0 ? 1 : 0;
  }

  function showTip(id, progress) {
    $("#" + id).style.opacity = clamp(progress);
  }

  function write(element, progress) {
    const t = clamp(progress);

    element.style.opacity = clamp(t * 9);

    element.style.clipPath =
      `inset(-15% ${(1 - t) * 105}% -20% -5%)`;
  }

  /* ==========================================
     TEMPORARY WORD SELECTION
  ========================================== */

  function selectWord(
    element,
    progress,
    start,
    selected,
    fadeStart,
    fadeEnd
  ) {
    const amount = ease(progress, start, selected);

    const visibility =
      ease(progress, start, start + 0.003) *
      (1 - ease(progress, fadeStart, fadeEnd));

    const edge =
      ease(progress, start, start + 0.003) *
      (1 - ease(progress, selected, selected + 0.005));

    element.style.setProperty(
      "--selection-width",
      `${amount * 108}%`
    );

    element.style.setProperty(
      "--selection-opacity",
      visibility
    );

    element.style.setProperty(
      "--selection-edge",
      edge
    );
  }

  /* ==========================================
     MEASURE CURSOR DESTINATIONS
  ========================================== */

  function getBox(element) {
    const rect = element.getBoundingClientRect();
    const base = stage.getBoundingClientRect();

    return {
      x: rect.left - base.left,
      y: rect.top - base.top,
      w: rect.width,
      h: rect.height
    };
  }

  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;

    mobile = W <= 700 && H > W;

    cachedLabelWidth = pointerName.offsetWidth;

    const savedIntro = intro.style.transform;
    const savedProfile = profileContent.style.transform;

    intro.style.transform = "none";
    profileContent.style.transform = "none";

    const oldLines = lines.map(line => {
      const previous = line.style.transform;

      line.style.transform = "none";

      return previous;
    });

    const oldReveals = reveals.map(element => {
      const previous = element.style.transform;

      element.style.transform = "none";

      return previous;
    });

    const research = getBox(researchWord);
    const design = getBox(designWord);
    const thinking = getBox(thinkingWord);
    const product = getBox(productWord);
    const ideas = getBox($("#mwIdeas"));

    const paragraph = getBox(copy);
    const feedback = getBox($(".mw-feedback"));

    const askBox = getBox(ask);
    const thinkBox = getBox(think);
    const realBox = getBox(real);
    const signatureBox = getBox(signature);

    positions = {
      enter: point(
        Math.min(
          W - cachedLabelWidth - 35,
          paragraph.x + paragraph.w + 90
        ),
        paragraph.y - 35
      ),

      researchSelectStart: point(
        research.x,
        research.y + research.h * 0.55
      ),

      researchSelectEnd: point(
        research.x + research.w,
        research.y + research.h * 0.55
      ),

      researchStart: point(
        research.x,
        research.y + research.h
      ),

      researchEnd: point(
        research.x + research.w,
        research.y + research.h
      ),

      designStart: point(
        design.x,
        design.y + design.h * 0.55
      ),

      designEnd: point(
        design.x + design.w,
        design.y + design.h * 0.55
      ),

      thinkingStart: point(
        thinking.x,
        thinking.y + thinking.h * 0.55
      ),

      thinkingEnd: point(
        thinking.x + thinking.w,
        thinking.y + thinking.h * 0.55
      ),

      productStart: point(
        product.x,
        product.y + product.h * 0.55
      ),

      productEnd: point(
        product.x + product.w,
        product.y + product.h * 0.55
      ),

      askStart: point(
        askBox.x,
        askBox.y + askBox.h * 0.7
      ),

      askEnd: point(
        askBox.x + askBox.w,
        askBox.y + askBox.h * 0.7
      ),

      thinkStart: point(
        thinkBox.x,
        thinkBox.y + thinkBox.h * 0.7
      ),

      thinkEnd: point(
        thinkBox.x + thinkBox.w,
        thinkBox.y + thinkBox.h * 0.7
      ),

      realStart: point(
        realBox.x,
        realBox.y + realBox.h * 0.7
      ),

      realEnd: point(
        realBox.x + realBox.w,
        realBox.y + realBox.h * 0.7
      ),

      rest: mobile
        ? point(
            Math.min(
              W - cachedLabelWidth - 30,
              paragraph.x + paragraph.w * 0.68
            ),
            paragraph.y + paragraph.h + 24
          )
        : point(
            Math.min(
              W - cachedLabelWidth - 35,
              ideas.x + ideas.w + 20
            ),
            ideas.y + 10
          ),

      down: point(
        W * (mobile ? 0.57 : 0.56),
        H * 0.76
      ),

      center: point(W * 0.5, H * 0.5),

      signatureStart: point(
        signatureBox.x,
        signatureBox.y + signatureBox.h * 0.65
      ),

      signatureEnd: point(
        signatureBox.x + signatureBox.w,
        signatureBox.y + signatureBox.h * 0.65
      ),

      feedbackStart: point(
        feedback.x,
        feedback.y + feedback.h + 5
      ),

      feedbackEnd: point(
        feedback.x + feedback.w,
        feedback.y + feedback.h + 5
      ),

      final: point(
        Math.min(
          W - cachedLabelWidth - 30,
          feedback.x + feedback.w + (mobile ? 8 : W * 0.025)
        ),
        feedback.y + (mobile ? -24 : 0)
      ),

      paragraph
    };

    intro.style.transform = savedIntro;
    profileContent.style.transform = savedProfile;

    lines.forEach((line, i) => {
      line.style.transform = oldLines[i];
    });

    reveals.forEach((element, i) => {
      element.style.transform = oldReveals[i];
    });

    const thinkSvg = $(".mw-think-arrow");
    const thinkPath = $("#mwThinkPath");

    if (mobile) {
      thinkSvg.setAttribute("viewBox", "0 0 34 120");

      thinkPath.setAttribute(
        "d",
        "M28 2 C2 22 2 87 27 112"
      );

      $("#mwThinkTip").setAttribute(
        "d",
        "M33 118 L19 113 L28 109 L29 101 Z"
      );
    } else {
      thinkSvg.setAttribute("viewBox", "0 0 34 20");

      thinkPath.setAttribute(
        "d",
        "M1 12 Q15 10 26 10"
      );

      $("#mwThinkTip").setAttribute(
        "d",
        "M33 10 L21 3 L22 17 Z"
      );
    }

    paths.mwThinkPath.length = thinkPath.getTotalLength();

    thinkPath.style.strokeDasharray =
      paths.mwThinkPath.length;
  }

  /* ==========================================
     CURSOR FOLLOWS SVG STROKES
  ========================================== */

  function pathPoint(id, progress) {
    const { path, length } = paths[id];

    const location = path.getPointAtLength(
      length * clamp(progress)
    );

    const matrix = path.getScreenCTM();

    if (!matrix) return positions.center;

    const result = new DOMPoint(
      location.x,
      location.y
    ).matrixTransform(matrix);

    const rect = stage.getBoundingClientRect();

    return point(
      result.x - rect.left,
      result.y - rect.top
    );
  }

  function move(a, b, progress, start, end, arc = 0) {
    const t = ease(progress, start, end);
    const position = between(a, b, t);

    position.y -= Math.sin(Math.PI * t) * arc;

    return position;
  }

  function handwriting(a, b, progress, start, end) {
    const t = range(progress, start, end);

    const position = between(a, b, t);

    position.y +=
      Math.sin(t * Math.PI * 10) *
      Math.sin(t * Math.PI) * 1.7;

    return position;
  }

  /* ==========================================
     CREATION EFFECT — REAL MILLISECOND TIMING
  ========================================== */

  function renderCreation(ms) {
    const press = ease(ms, 0, 80);
    const release = ease(ms, 80, 200);

    const compression =
      1 - 0.23 * (press - release);

    /* 80ms — Ripple */

    const rippleProgress = range(ms, 80, 490);

    ripple.style.opacity =
      ms >= 80 && ms < 490
        ? 0.65 * (1 - rippleProgress)
        : 0;

    ripple.style.transform =
      `translate(-50%, -50%)
       scale(${easeOut(rippleProgress) * 1.3})`;

    clickDot.style.opacity =
      ms >= 80 && ms < 310
        ? 0.28 * (1 - range(ms, 80, 310))
        : 0;

    clickDot.style.transform =
      `translate(-50%, -50%)
       scale(${0.5 + range(ms, 80, 310) * 2.4})`;

    /* 150ms — Four selection corners */

    const frameIn = ease(ms, 150, 245);
    const frameOut = ease(ms, 500, 550);

    selectionFrame.style.opacity =
      frameIn * (1 - frameOut);

    selectionFrame.style.transform =
      `scale(${0.945 + frameIn * 0.055})`;

    /* 300ms — Profile switches on */

    const appearance = ease(ms, 300, 540);

    profileContent.style.opacity = appearance;

    profileContent.style.transform =
      `scale(${0.975 + appearance * 0.025})`;

    profileContent.style.filter =
      appearance >= 1
        ? "none"
        : `blur(${(1 - appearance) * 5}px)`;

    const delays = [
      300, 330, 310, 345,
      370, 395, 425, 440
    ];

    reveals.forEach((element, i) => {
      const start = delays[i] || 300;
      const t = ease(ms, start, start + 165);

      element.style.opacity = t;

      element.style.transform =
        `translate3d(0, ${(1 - t) * 10}px, 0)`;
    });

    divider.style.transform =
      `scaleX(${ease(ms, 350, 560)})`;

    outro.style.visibility =
      ms >= 150 ? "visible" : "hidden";

    outro.style.pointerEvents =
      ms >= 550 ? "auto" : "none";

    outro.setAttribute(
      "aria-hidden",
      ms >= 300 ? "false" : "true"
    );

    outro.inert = ms < 550;

    return compression;
  }

  /* ==========================================
     COMPLETE SCROLL ANIMATION
  ========================================== */

  function render(progress) {
    const p = progress;
    const P = positions;

    /* 01 — WHITE SCREEN TO LARGER INTRO TEXT */

    lines.forEach((line, i) => {
      const start = 0.015 + i * 0.016;
      const t = ease(p, start, start + 0.06);

      line.style.opacity = t;

      line.style.transform =
        `translate3d(0, ${(1 - t) * 26}px, 0)`;

      line.style.filter =
        t >= 1 ? "none" : `blur(${(1 - t) * 5}px)`;
    });

    /* 02 — BLUE WORD SELECTIONS */

    selectWord(
      researchWord,
      p,
      0.166,
      0.188,
      0.257,
      0.271
    );

    selectWord(
      designWord,
      p,
      0.282,
      0.294,
      0.365,
      0.378
    );

    selectWord(
      thinkingWord,
      p,
      0.300,
      0.313,
      0.365,
      0.378
    );

    selectWord(
      productWord,
      p,
      0.391,
      0.410,
      0.453,
      0.468
    );

    /* 03 — HANDWRITTEN ANNOTATIONS */

    write(ask, range(p, 0.201, 0.231));

    draw("mwAskPath", range(p, 0.231, 0.248));

    showTip("mwAskTip", range(p, 0.244, 0.249));

    draw("mwResearchPath", range(p, 0.252, 0.267));

    write(think, range(p, 0.324, 0.352));

    draw("mwThinkPath", range(p, 0.352, 0.369));

    showTip("mwThinkTip", range(p, 0.365, 0.370));

    draw("mwCirclePath", range(p, 0.417, 0.457));

    write(real, range(p, 0.466, 0.493));

    draw("mwRealPath", range(p, 0.493, 0.510));

    showTip("mwRealTip", range(p, 0.506, 0.511));

    /* 04 — FIRST SECTION LEAVES */

    const leave = ease(p, 0.555, 0.650);

    intro.style.transform =
      `translate3d(0, ${-leave * H * 0.95}px, 0)`;

    intro.style.opacity =
      1 - ease(p, 0.565, 0.645);

    intro.style.visibility =
      p >= 0.655 ? "hidden" : "visible";

    intro.setAttribute(
      "aria-hidden",
      p >= 0.645 ? "true" : "false"
    );

    /* 05 — CURSOR CHOREOGRAPHY */

    let position;

    const cursorOpacity =
      ease(p, 0.143, 0.159) *
      (1 - ease(p, 0.940, 0.967));

    if (p < 0.166) {

      position = move(
        P.enter,
        P.researchSelectStart,
        p, 0.145, 0.166, 20
      );

    } else if (p < 0.188) {

      position = move(
        P.researchSelectStart,
        P.researchSelectEnd,
        p, 0.166, 0.188
      );

    } else if (p < 0.201) {

      position = move(
        P.researchSelectEnd,
        P.askStart,
        p, 0.188, 0.201, 16
      );

    } else if (p < 0.231) {

      position = handwriting(
        P.askStart,
        P.askEnd,
        p, 0.201, 0.231
      );

    } else if (p < 0.248) {

      position = pathPoint(
        "mwAskPath",
        range(p, 0.231, 0.248)
      );

    } else if (p < 0.252) {

      position = move(
        pathPoint("mwAskPath", 1),
        P.researchStart,
        p, 0.248, 0.252
      );

    } else if (p < 0.267) {

      position = pathPoint(
        "mwResearchPath",
        range(p, 0.252, 0.267)
      );

    } else if (p < 0.282) {

      position = move(
        P.researchEnd,
        P.designStart,
        p, 0.267, 0.282, 10
      );

    } else if (p < 0.294) {

      position = move(
        P.designStart,
        P.designEnd,
        p, 0.282, 0.294
      );

    } else if (p < 0.300) {

      position = move(
        P.designEnd,
        P.thinkingStart,
        p, 0.294, 0.300, 10
      );

    } else if (p < 0.313) {

      position = move(
        P.thinkingStart,
        P.thinkingEnd,
        p, 0.300, 0.313
      );

    } else if (p < 0.324) {

      position = move(
        P.thinkingEnd,
        P.thinkStart,
        p, 0.313, 0.324, 25
      );

    } else if (p < 0.352) {

      position = handwriting(
        P.thinkStart,
        P.thinkEnd,
        p, 0.324, 0.352
      );

    } else if (p < 0.369) {

      position = pathPoint(
        "mwThinkPath",
        range(p, 0.352, 0.369)
      );

    } else if (p < 0.391) {

      position = move(
        pathPoint("mwThinkPath", 1),
        P.productStart,
        p, 0.369, 0.391, 14
      );

    } else if (p < 0.410) {

      position = move(
        P.productStart,
        P.productEnd,
        p, 0.391, 0.410
      );

    } else if (p < 0.417) {

      position = move(
        P.productEnd,
        pathPoint("mwCirclePath", 0),
        p, 0.410, 0.417
      );

    } else if (p < 0.457) {

      position = pathPoint(
        "mwCirclePath",
        range(p, 0.417, 0.457)
      );

    } else if (p < 0.466) {

      position = move(
        pathPoint("mwCirclePath", 1),
        P.realStart,
        p, 0.457, 0.466
      );

    } else if (p < 0.493) {

      position = handwriting(
        P.realStart,
        P.realEnd,
        p, 0.466, 0.493
      );

    } else if (p < 0.510) {

      position = pathPoint(
        "mwRealPath",
        range(p, 0.493, 0.510)
      );

    } else if (p < 0.538) {

      position = move(
        pathPoint("mwRealPath", 1),
        P.rest,
        p, 0.510, 0.538, 26
      );

    } else if (p < 0.560) {

      position = P.rest;

    } else if (p < 0.630) {

      position = move(
        P.rest,
        P.down,
        p, 0.560, 0.630, -15
      );

    } else if (p < 0.710) {

      position = move(
        P.down,
        P.center,
        p, 0.630, 0.710, 12
      );

    } else if (p < 0.755) {

      position = P.center;

    } else if (p < 0.797) {

      position = move(
        P.center,
        P.signatureStart,
        p, 0.755, 0.797, 35
      );

    } else if (p < 0.836) {

      position = handwriting(
        P.signatureStart,
        P.signatureEnd,
        p, 0.797, 0.836
      );

    } else if (p < 0.864) {

      position = pathPoint(
        "mwSignaturePath",
        range(p, 0.836, 0.864)
      );

    } else if (p < 0.886) {

      position = move(
        pathPoint("mwSignaturePath", 1),
        P.feedbackStart,
        p, 0.864, 0.886, 38
      );

    } else if (p < 0.917) {

      position = pathPoint(
        "mwFeedbackPath",
        range(p, 0.886, 0.917)
      );

    } else {

      position = move(
        P.feedbackEnd,
        P.final,
        p, 0.917, 0.936, 8
      );

    }

    /* 06 — CURSOR-FOLLOWING DOT GRID */

    const canvasEntry = ease(p, 0.560, 0.625);

    const canvasExit =
      1 - ease(clickElapsed, 0, 150);

    canvas.style.opacity =
      canvasEntry * canvasExit;

    canvas.style.setProperty(
      "--pointer-x",
      `${position.x}px`
    );

    canvas.style.setProperty(
      "--pointer-y",
      `${position.y}px`
    );

    /* 07 — CURSOR GROWS BEFORE CLICK */

    const grow = ease(p, 0.570, 0.700);
    const shrink = ease(p, 0.755, 0.800);

    const growthAmount = mobile ? 0.28 : 0.48;

    let cursorScale =
      1 + grow * growthAmount -
      shrink * growthAmount;

    /* 08 — TIMED CREATION EFFECT */

    const compression =
      renderCreation(clickElapsed);

    cursorScale *= compression;

    /* KEEP LABEL INSIDE SCREEN */

    const labelSpace =
      (cachedLabelWidth + 30) * cursorScale;

    const paragraph = P.paragraph;

    const cursorOnLeft =
      position.x < paragraph.x + paragraph.w * 0.3;

    const nearText =
      p > 0.155 &&
      p < 0.535 &&
      position.y > paragraph.y - 12 &&
      position.y < paragraph.y + paragraph.h;

    const flip =
      position.x + labelSpace > W - 12 ||
      (
        nearText &&
        cursorOnLeft &&
        position.x > labelSpace + 12
      );

    const above =
      nearText &&
      position.y > paragraph.y + paragraph.h * 0.18 &&
      position.y < paragraph.y + paragraph.h * 0.65 &&
      !cursorOnLeft;

    pointerName.classList.toggle("mw-flip", flip);

    pointerName.classList.toggle(
      "mw-above",
      above && position.y > 45
    );

    pointer.style.opacity = cursorOpacity;

    pointer.style.transform =
      `translate3d(${position.x}px, ${position.y}px, 0)
       scale(${cursorScale})`;

    /* 09 — SECOND SECTION ANNOTATIONS */

    write(
      signature,
      range(p, 0.797, 0.836)
    );

    draw(
      "mwSignaturePath",
      range(p, 0.836, 0.864)
    );

    showTip(
      "mwSignatureTip",
      range(p, 0.858, 0.865)
    );

    draw(
      "mwFeedbackPath",
      range(p, 0.886, 0.917)
    );

    if (p >= 0.967) {
      pointer.style.opacity = 0;
    }
  }

  /* ==========================================
     SCROLL ENGINE
  ========================================== */

  function readScroll() {
    const rect = root.getBoundingClientRect();

    const travel =
      root.offsetHeight - stage.clientHeight;

    target = clamp(
      -rect.top / Math.max(1, travel)
    );
  }

  function tick(time) {
    const deltaTime = Math.min(
      50,
      time - (previousTime || time - 16.67)
    );

    previousTime = time;

    /* Reset when scrolling back */

    if (target < CLICK_POINT - 0.005) {
      clickStart = null;
      clickElapsed = 0;
      clickComplete = false;
    }

    const difference = target - current;

    const smoothing =
      1 - Math.exp(-deltaTime / 78);

    const maxStep =
      deltaTime * 0.00038;

    const next =
      current + clamp(
        difference * smoothing,
        -maxStep,
        maxStep
      );

    /*
      Hold the cursor at the center until
      the 700ms creation sequence finishes.
    */

    if (
      target >= CLICK_POINT &&
      next >= CLICK_POINT - 0.0001 &&
      !clickComplete
    ) {
      current = CLICK_POINT;

      if (clickStart === null) {
        clickStart = time;
      }

      clickElapsed = clamp(
        time - clickStart,
        0,
        CLICK_DURATION
      );

      if (clickElapsed >= CLICK_DURATION) {
        clickComplete = true;
        clickElapsed = CLICK_DURATION;
      }

    } else {

      current = next;

      if (Math.abs(target - current) < 0.00008) {
        current = target;
      }

    }

    if (clickComplete) {
      clickElapsed = CLICK_DURATION;
    }

    render(current);

    const stillMoving =
      Math.abs(target - current) > 0.00001;

    const stillCreating =
      clickStart !== null && !clickComplete;

    if (stillMoving || stillCreating) {
      animationFrame = requestAnimationFrame(tick);
    } else {
      animationFrame = null;
      previousTime = 0;
    }
  }

  function schedule() {
    if (reducedMotion.matches) return;

    readScroll();

    if (animationFrame === null) {
      animationFrame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    if (reducedMotion.matches) return;

    measure();
    readScroll();

    if (target < CLICK_POINT) {
      current = target;
      clickStart = null;
      clickElapsed = 0;
      clickComplete = false;
    } else if (clickComplete) {
      current = target;
      clickElapsed = CLICK_DURATION;
    }

    render(current);
    schedule();
  }

  /* ==========================================
     REDUCED MOTION ACCESSIBILITY
  ========================================== */

  function showReducedMotion() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
    }

    root.style.height = "auto";

    stage.style.position = "relative";
    stage.style.height = "auto";
    stage.style.overflow = "visible";

    [intro, outro].forEach(screen => {
      screen.style.position = "relative";
      screen.style.minHeight = "100svh";
      screen.style.opacity = 1;
      screen.style.visibility = "visible";
      screen.style.transform = "none";
      screen.style.filter = "none";
      screen.style.pointerEvents = "auto";

      screen.setAttribute("aria-hidden", "false");

      screen.inert = false;
    });

    profileContent.style.opacity = 1;
    profileContent.style.transform = "none";
    profileContent.style.filter = "none";

    [...lines, ...reveals].forEach(element => {
      element.style.opacity = 1;
      element.style.transform = "none";
      element.style.filter = "none";
    });

    [ask, think, real, signature].forEach(element => {
      write(element, 1);
    });

    Object.keys(paths).forEach(id => {
      draw(id, 1);
    });

    $$(".mw-tip").forEach(element => {
      element.style.opacity = 1;
    });

    divider.style.transform = "scaleX(1)";

    pointer.style.display = "none";
    canvas.style.display = "none";
    selectionFrame.style.display = "none";
    ripple.style.display = "none";
    clickDot.style.display = "none";
  }

  /* ==========================================
     INITIALISE
  ========================================== */

  let disposed = false;

  function init() {
    measure();

    if (reducedMotion.matches) {
      showReducedMotion();
      return;
    }

    readScroll();

    current = target;

    if (current >= CLICK_POINT) {
      clickComplete = true;
      clickElapsed = CLICK_DURATION;
    }

    render(current);

    window.addEventListener(
      "scroll",
      schedule,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      resize,
      { passive: true }
    );

    window.addEventListener("pageshow", resize);

    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!disposed) resize();
      });
    }
  }

  init();

  return () => {
    disposed = true;
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pageshow", resize);
  };
}
