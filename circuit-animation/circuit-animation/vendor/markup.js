// The page's static markup. promo.js mounts it into the container element
// (config.js `mount`, default #orchestrator-page) before anything else runs;
// the chapter copy, conversation and labels are added by promo.js from
// story.js. Ids carry an "op-" prefix so they cannot collide with ids on the
// host page.
const TEMPLATE = `
<div class="stage" aria-hidden="true">
  <canvas id="op-grid" role="img" aria-label="The Orchestrator Grid: one conversation moving through the agent"></canvas>
  <div class="stage-shade"></div>
  <div class="stage-shade is-centred-shade"></div>
  <div class="stage-topfade"></div>
  <svg class="overlay-lines" id="op-overlay-lines"></svg>
  <div class="overlays" id="op-overlays"></div>
  <div class="stage-intro"></div>
</div>

<header class="site-header">
  <a class="brand" href="https://rasa.com" aria-label="Rasa home">
    <svg class="logo" viewBox="0 0 68 32" fill="none" aria-hidden="true"><path d="M50.1871 5.88763C50.0639 5.88763 49.964 5.98813 49.964 6.11211V17.956C49.964 18.08 50.0639 18.1805 50.1871 18.1805H52.6658C52.7889 18.1805 52.8888 18.08 52.8888 17.956V14.6982C52.8888 14.5742 52.9886 14.4737 53.1118 14.4737H59.0027C59.1258 14.4737 59.2257 14.5742 59.2257 14.6982V17.929C59.2257 18.053 59.3255 18.1535 59.4487 18.1535H61.9274C62.0506 18.1535 62.1504 18.053 62.1504 17.929V6.1121C62.1504 5.98813 62.0506 5.88763 61.9274 5.88763H50.1871ZM59.2257 11.3054C59.2257 11.4294 59.1258 11.5299 59.0027 11.5299H53.1118C52.9886 11.5299 52.8888 11.4294 52.8888 11.3054V9.05591C52.8888 8.93193 52.9886 8.83143 53.1118 8.83143H59.0027C59.1258 8.83143 59.2257 8.93193 59.2257 9.05591V11.3054Z" fill="currentColor"/><path d="M47.2831 17.929C47.2831 18.053 47.1832 18.1535 47.0601 18.1535H35.5635C35.4403 18.1535 35.3404 18.053 35.3404 17.929V15.4341C35.3404 15.3102 35.4403 15.2097 35.5635 15.2097H44.1353C44.2585 15.2097 44.3584 15.1092 44.3584 14.9852V13.7169C44.3584 13.593 44.2585 13.4925 44.1353 13.4925H35.5635C35.4403 13.4925 35.3404 13.3919 35.3404 13.268V6.11211C35.3404 5.98813 35.4403 5.88763 35.5635 5.88763H47.0601C47.1832 5.88763 47.2831 5.98813 47.2831 6.11211V8.60695C47.2831 8.73093 47.1832 8.83143 47.0601 8.83143H38.4882C38.365 8.83143 38.2652 8.93193 38.2652 9.05591V10.3242C38.2652 10.4481 38.365 10.5486 38.4882 10.5486H47.0601C47.1832 10.5486 47.2831 10.6492 47.2831 10.7731V17.929Z" fill="currentColor"/><path d="M20.696 5.88763C20.5729 5.88763 20.473 5.98813 20.473 6.11211V17.956C20.473 18.08 20.5729 18.1805 20.696 18.1805H23.1747C23.2979 18.1805 23.3978 18.08 23.3978 17.956V14.6982C23.3978 14.5742 23.4976 14.4737 23.6208 14.4737H29.5117C29.6348 14.4737 29.7347 14.5742 29.7347 14.6982V17.929C29.7347 18.053 29.8345 18.1535 29.9577 18.1535H32.4364C32.5596 18.1535 32.6594 18.053 32.6594 17.929V6.1121C32.6594 5.98813 32.5596 5.88763 32.4364 5.88763H20.696ZM29.7347 11.3054C29.7347 11.4294 29.6348 11.5299 29.5117 11.5299H23.6208C23.4976 11.5299 23.3978 11.4294 23.3978 11.3054V9.05591C23.3978 8.93193 23.4976 8.83143 23.6208 8.83143H29.5117C29.6348 8.83143 29.7347 8.93193 29.7347 9.05591V11.3054Z" fill="currentColor"/><path d="M14.0796 13.7238C13.9784 13.6047 14.0265 13.4206 14.1728 13.367L17.6141 12.1064L17.6514 12.0915C17.7363 12.0576 17.7921 11.9749 17.7921 11.8829V6.11211C17.7921 5.98813 17.6922 5.88763 17.569 5.88763H6.07244C5.94927 5.88763 5.84943 5.98813 5.84943 6.11211V17.929C5.84943 18.053 5.94927 18.1535 6.07244 18.1535H8.51214C8.63531 18.1535 8.73516 18.053 8.73516 17.929V15.5118C8.73516 15.4173 8.79394 15.333 8.88222 15.3008L10.7894 14.6055C10.8738 14.5747 10.9683 14.5978 11.0292 14.6642L14.165 18.0813C14.2072 18.1273 14.2666 18.1535 14.3288 18.1535H17.3591C17.5495 18.1535 17.6523 17.9288 17.5286 17.7831L14.0796 13.7238ZM9.05157 12.1119C8.9061 12.1653 8.75221 12.0569 8.75221 11.901V9.05591C8.75221 8.93193 8.85207 8.83143 8.97525 8.83143H14.6443C14.7675 8.83143 14.8673 8.93193 14.8673 9.05591V9.82238C14.8673 9.91673 14.8087 10.001 14.7207 10.0333L9.05157 12.1119Z" fill="currentColor"/><path d="M58.8968 20.9844H64.5013C64.6244 20.9844 64.7243 20.8839 64.7243 20.7599V3.52154C64.7243 3.39756 64.6244 3.29706 64.5013 3.29706H3.4987C3.37553 3.29706 3.27569 3.39756 3.27569 3.52154V20.7599C3.27569 20.8839 3.37553 20.9844 3.4987 20.9844H47.0946C47.1288 20.9844 47.1626 20.9924 47.1934 21.0077L58.57 26.6677C58.7183 26.7415 58.8919 26.6329 58.8919 26.4665V20.9893C58.8919 20.9866 58.8941 20.9844 58.8968 20.9844ZM0 0.224479C0 0.100503 0.0998427 0 0.223016 0H67.777C67.9001 0 68 0.100503 68 0.224479V24.0619C68 24.1859 67.9001 24.2864 67.777 24.2864H62.3955C62.2723 24.2864 62.1724 24.3869 62.1724 24.5109V31.7752C62.1724 31.9416 61.9989 32.0502 61.8506 31.9765L46.4329 24.3096C46.4022 24.2943 46.3684 24.2864 46.3341 24.2864H0.223016C0.0998427 24.2864 0 24.1859 0 24.0619V0.224479Z" fill="currentColor"/></svg>
    <span class="brand-name">Orchestrator</span>
  </a>
  <nav class="header-actions">
    <a class="btn btn-text" id="op-header-docs" href="#">Read the docs</a>
    <a class="btn btn-primary" id="op-header-se" href="#"><span class="se-full">Talk to a solutions engineer</span><span class="se-short">Talk to an engineer</span></a>
  </nav>
</header>

<div class="copy-layer" id="op-copy-layer"></div>

<aside class="conversation" id="op-conversation" aria-live="polite"></aside>

<div class="bottom-row">
  <div class="bottom-left">
    <nav class="progress" id="op-progress" aria-label="Chapters">
      <div class="progress-head">
        <!-- The label opens the chapter menu (Iteration 16). -->
        <button class="progress-label chapter-button" id="op-chapter-button" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="op-chapter-menu">
          <span class="label-slot" id="op-progress-label"></span>
          <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>
        </button>
      </div>
      <div class="progress-track" id="op-progress-track" role="progressbar" aria-label="Chapter progress" aria-valuemin="0" aria-valuemax="11"><span class="fill"></span></div>
    </nav>
    <button class="glass replay" id="op-replay" type="button" aria-label="Replay this chapter"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6a3.8 3.8 0 1 0 1.1-2.7M2.2 1.6v2.2h2.2"/></svg>Replay</button>
  </div>
  <div class="bottom-right">
    <a class="glass pill" id="op-pill" href="#" data-mode="watch" aria-label="Watch the 2-minute walkthrough">
      <span class="pill-icon" aria-hidden="true">
        <span class="play"><svg viewBox="0 0 12 12"><path d="M4 2.5v7l5.5-3.5z"/></svg></span>
        <svg class="arrow" viewBox="0 0 12 12"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5"/></svg>
      </span>
      <span class="pill-label" aria-hidden="true"><span class="pill-text is-watch">Watch the 2-minute walkthrough</span><span class="pill-text is-back">Back to start</span></span>
    </a>
  </div>
</div>

<!-- Chapter menu: a glass popover above the progress row (desktop), a
     bottom sheet with a dimmed backdrop (mobile). promo.js fills and
     animates it. -->
<div class="chapter-scrim" id="op-chapter-scrim"></div>
<div class="chapter-menu" id="op-chapter-menu" role="dialog" aria-label="Chapters">
  <div class="menu-grab" aria-hidden="true"></div>
  <ol class="menu-list" id="op-menu-list"></ol>
</div>
`;

export function mount(root) {
  // The intro loader (orchestrator-page.js) is already drawing: keep it on top.
  const intro = root.querySelector("#op-intro");
  root.innerHTML = TEMPLATE;
  if (intro) root.append(intro);
  return root;
}
