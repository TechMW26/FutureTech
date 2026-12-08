import { useEffect, useRef } from 'react';
import './IntelligenceSection.css';
import talioLogo from '../assets/brand-logos/talio.webp';
import { applicationReadingProgress, applicationTravel, intelligenceProgress, worksHandoff } from './scrollTimeline';

// Centers and diameters in the 1600 x 740 reference composition.
const bubbles = [
  ['React', 'react', 800, 341, 336],
  ['Python', 'python', 1222, 173, 224],
  ['Figma', 'figma', 141, 367, 126],
  ['Docker', 'docker', 581, 588, 195],
  ['Blender', 'blender', 151, 609, 128],
  ['GitHub', 'github', 979, 594, 194],
  ['TypeScript', 'typescript', 603, 457, 154],
  ['Supabase', 'supabase', 1408, 609, 134],
  ['Vue.js', 'vuejs', 142, 129, 108],
  ['Angular', 'angularjs', 432, 71, 78],
  ['HTML5', 'html5', 588, 123, 136],
  ['Svelte', 'svelte', 725, 120, 83],
  ['GraphQL', 'graphql', 859, 122, 82],
  ['CSS3', 'css3', 986, 130, 129],
  ['Redux', 'redux', 1102, 80, 76],
  ['Git', 'git', 1458, 186, 124],
  ['VS Code', 'vscode', 163, 242, 88],
  ['Kubernetes', 'kubernetes', 547, 242, 88],
  ['AWS', 'amazonwebservices', 1060, 226, 85],
  ['Google Cloud', 'googlecloud', 1376, 285, 92],
  ['GitLab', 'gitlab', 261, 376, 74],
  ['Tailwind CSS', 'tailwindcss', 532, 362, 121],
  ['MongoDB', 'mongodb', 1061, 333, 120],
  ['Azure', 'azure', 1178, 322, 72],
  ['Firebase', 'firebase', 1446, 373, 124],
  ['JavaScript', 'javascript', 330, 500, 200],
  ['Talio', 'talio', 354, 222, 260, talioLogo],
  ['Next.js', 'nextjs', 994, 446, 78],
  ['Node.js', 'nodejs', 1235, 460, 220],
  ['Vercel', 'vercel', 1082, 504, 77],
  ['Webpack', 'webpack', 740, 558, 89],
  ['Photoshop', 'photoshop', 275, 647, 92],
  ['Illustrator', 'illustrator', 431, 646, 97],
  ['After Effects', 'aftereffects', 813, 645, 99],
  ['Grafana', 'grafana', 1160, 624, 98],
].map(([name, icon, x, y, size, src = `/icons/work/${icon}.svg`], i) => ({
  name, icon, src, x: x / 1600, y: y / 740, size, phase: i * 1.78,
}));

// Statement bubbles alternate left and right. Each slot gives its normalized
// center and its diameter before responsive scaling.
const statementBubbleSlots = [
  [.125, .83, 110], [.89, .81, 108],
  [.20, .69, 76], [.79, .70, 70],
  [.085, .60, 95], [.93, .59, 88],
  [.085, .37, 72], [.91, .39, 100],
  [.205, .265, 88], [.805, .26, 76],
  [.105, .18, 98], [.92, .16, 84],
  [.218, .115, 57], [.81, .105, 58],
];

const applications = [
  { title: 'Spatial Planning', text: 'Accelerating blue sky design by surfacing power, zoning, regulation, and community sentiment in minutes.' },
  { title: 'Entrepreneurship', text: 'Guiding founders from first hunch to first customers with a persistent thinking partner that remembers their venture and challenges their assumptions.' },
  { title: 'Fashion Design', text: 'Empowering creative exploration by surfacing real-time costs, material constraints, and production considerations within real-time visual design.' },
  { title: 'Ethics', text: 'Ensuring responsible innovation by integrating real-time compliance checks and respecting intellectual property rights throughout the commercial design process.' },
  { title: 'Art', text: 'Expanding creative possibilities by integrating real-time stylistic insights, usage rights clarity, and contextual guidance directly into generative workflows.' },
];
const clamp = (v) => Math.max(0, Math.min(1, v));
const range = (v, a, b) => clamp((v - a) / (b - a));
const smooth = (v) => v * v * (3 - 2 * v);
const windowOpacity = (p, a, b, c, d) => range(p, a, b) * (1 - range(p, c, d));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const LOGO_ENTRANCE_START = -.024;

function containBubble(body, { left, top, right, bottom, radius }, ceilingClosed) {
  const r = body.radius;
  if (body.x < left + r) { body.x = left + r; body.vx = Math.abs(body.vx) * .78; }
  if (body.x > right - r) { body.x = right - r; body.vx = -Math.abs(body.vx) * .78; }
  if (ceilingClosed && body.y < top + r) { body.y = top + r; body.vy = Math.abs(body.vy) * .78; }
  if (body.y > bottom - r) {
    body.y = bottom - r;
    body.vy = Math.abs(body.vy) < 75 ? 0 : -Math.abs(body.vy) * .24;
  }

  if (radius <= r) return;
  // The bubble's center follows an inset of the panel's rounded corners.
  const cornerX = Math.max(left + radius, Math.min(right - radius, body.x));
  const cornerY = ceilingClosed
    ? Math.max(top + radius, Math.min(bottom - radius, body.y))
    : Math.min(bottom - radius, body.y);
  const dx = body.x - cornerX, dy = body.y - cornerY;
  const distance = Math.hypot(dx, dy);
  const limit = radius - r;
  if (distance <= limit) return;

  const nx = dx / distance, ny = dy / distance;
  body.x = cornerX + nx * limit;
  body.y = cornerY + ny * limit;
  const outwardSpeed = body.vx * nx + body.vy * ny;
  if (outwardSpeed > 0) {
    body.vx -= 1.78 * outwardSpeed * nx;
    body.vy -= 1.78 * outwardSpeed * ny;
  }
}

function logoScale(p) {
  const t = range(p, .035, .195);
  const ease = t * t * t * (t * (t * 6 - 15) + 10);
  return Math.exp(Math.log(20) * ease);
}

function RevealLine({ text }) {
  return <span className="sequence-line">{text.trim().split(/\s+/).map((word, i) => <span className="sequence-word" key={i}>{word}{' '}</span>)}</span>;
}

export function Logo({ className = '' }) {
  return <div className={`sequence-logo ${className}`} aria-hidden="true">
    {Array.from({ length: 33 }, (_, i) => <i key={i} className="logo-slice" style={{ '--z': `${(i - 16) * .375}px` } } />)}
    <i className="logo-front" /><i className="logo-back" />
  </div>;
}

export default function IntelligenceSection({ scrollTrack }) {
  const section = useRef(null);
  const panel = useRef(null);
  const bubbleRefs = useRef([]);
  const pointer = useRef({ x: -1000, y: -1000, active: false });
  const bodies = useRef(bubbles.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, radius: 35, entered: false })));
  const kick = (i) => { bodies.current[i].vy = -280; bodies.current[i].vx += (i % 2 ? 1 : -1) * 90; };

  useEffect(() => {
    const host = section.current;
    const surface = panel.current;
    if (!host || !surface) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = motion.matches;
    let visible = false;
    let frame = 0;
    let last = 0;
    let progress = 0;
    let target = 0;
    const released = new Set();
    let width = 0, height = 0;
    const appElements = Array.from(surface.querySelectorAll('.sequence-applications article'));
    const introLines = Array.from(surface.querySelectorAll('.intelligence-intro .sequence-line'));
    const statementLines = Array.from(surface.querySelectorAll('.intelligence-statement .sequence-line'));
    const revealLine = (line, amount) => {
      const words = Array.from(line.querySelectorAll('.sequence-word'));
      line.style.opacity = '1';
      line.style.transform = 'none';
      line.style.clipPath = 'none';
      words.forEach((word, i) => {
        const fill = smooth(range(amount, i / Math.max(1, words.length), (i + 1.7) / Math.max(1, words.length)));
        word.style.opacity = String(.035 + fill * .965);
        word.style.filter = `blur(${(1 - fill) * 1.2}px)`;
        word.style.transform = `translateY(${(1 - fill) * 3}px)`;
      });
    };
    const measure = () => {
      const track = scrollTrack?.current;
      if (!track) return;
      width = surface.clientWidth; height = surface.clientHeight;
      if (!height) return;
      const position = -track.getBoundingClientRect().top;
      const entrance = worksHandoff(position, height);
      host.style.setProperty('--scene-opacity', String(1 - (1 - entrance) ** 2));
      host.style.visibility = entrance > 0 ? 'visible' : 'hidden';
      host.style.pointerEvents = entrance > .99 ? 'auto' : 'none';
      host.inert = entrance <= .99;
      // Use the same easing for the entrance and the opening so a fast scroll
      // still brings the logo to center before the existing zoom starts.
      target = entrance < 1
        ? LOGO_ENTRANCE_START * (1 - entrance)
        : intelligenceProgress(position, height);
    };
    const animate = (now) => {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(.032, (now - (last || now - 16)) / 1000);
      last = now;
      progress = reduced ? target : progress + (target - progress) * (1 - Math.exp(-dt * 14));
      const p = Math.max(0, progress);
      const logoArrival = reduced ? 1 : smooth(range(progress, LOGO_ENTRANCE_START, 0));
      const s = surface.style;
      const panelInset = smooth(range(p, .15, .225));
      const gutter = panelInset * (window.innerWidth < 760 ? 10 : 20);
      const panelRadius = panelInset * Math.min(100, Math.max(38, width * .052));
      s.setProperty('--panel-gutter', `${gutter}px`);
      s.setProperty('--panel-radius', `${panelRadius}px`);
      s.setProperty('--logo-reveal', '1');
      s.setProperty('--logo-rise', String(1 - logoArrival));
      width = surface.clientWidth;
      height = surface.clientHeight;
      const opening = 1 - smooth(range(p, .18, .225));
      const panelIn = smooth(range(p, .115, .205));
      const atmosphere = smooth(range(p, .29, .4));
      const warm = smooth(range(p, .61, .815));
      const dark = smooth(range(p, .5, .57));
      const top = mix(mix([137, 181, 206], [139, 151, 199], atmosphere), [15, 79, 106], dark);
      const bottom = mix(mix([137, 181, 206], [139, 151, 199], atmosphere), [228, 172, 117], warm);
      s.setProperty('--sky', `rgb(${top.join(',')})`);
      s.setProperty('--sand', `rgb(${bottom.join(',')})`);
      s.setProperty('--panel-in', String(panelIn));
      s.setProperty('--opening-opacity', String(opening));
      const scale = logoScale(p);
      const baseSize = window.innerWidth <= 760 ? 145 : Math.min(205, Math.max(120, window.innerWidth * .12));
      s.setProperty('--logo-scale', String(scale));
      // Repaint the vector at its displayed size instead of magnifying a cached mask texture.
      s.setProperty('--logo-size', `${baseSize * scale}px`);
      s.setProperty('--logo-depth-scale', String(scale));
      s.setProperty('--logo-perspective', `${2400 * scale}px`);
      const facing = smooth(range(p, 0, .035));
      s.setProperty('--logo-turn', `${146 * (1 - facing) + 360 * facing - 180 * (1 - logoArrival)}deg`);
      s.setProperty('--logo-tilt', `${12 * (1 - facing)}deg`);
      s.setProperty('--logo-roll', `${-8 * (1 - facing)}deg`);
      // These surfaces are fully occluded when front-facing; skip their oversized raster textures.
      s.setProperty('--logo-sides', facing >= .99999 ? 'hidden' : 'visible');
      s.setProperty('--ring-opacity', String(windowOpacity(p, .17, .22, .32, .37)));
      s.setProperty('--ring-scale', String(1 + smooth(range(p, .25, .35)) * .25));
      s.setProperty('--intro-opacity', String(windowOpacity(p, .215, .235, .32, .37)));
      s.setProperty('--intro-y', `${-range(p, .29, .38) * 20}px`);
      s.setProperty('--statement-opacity', String(windowOpacity(p, .365, .41, .455, .48)));
      introLines.forEach((line, i) => {
        revealLine(line, range(p, .218 + i * .022, .248 + i * .022) * 1.15);
      });
      statementLines.forEach((line, i) => {
        revealLine(line, range(p, .37 + i * .03, .407 + i * .03) * 1.15);
      });
      s.setProperty('--badge-opacity', String(windowOpacity(p, .48, .492, .845, .87)));
      // Gentle acceleration and deceleration over the extended enlargement interval.
      const grow = range(p, .49, .565);
      const swell = grow * grow * grow * (grow * (grow * 6 - 15) + 10);
      const settle = smooth(range(p, .565, .573));
      s.setProperty('--badge-scale', String(1 + swell * 2 - settle * 2));
      // Dock before any application text enters and hold this position throughout the reading passage.
      s.setProperty('--badge-y', `${-smooth(range(p, .575, .602)) * height * .36}px`);
      s.setProperty('--applications-opacity', String(windowOpacity(p, .605, .62, .825, .855)));
      const travel = applicationTravel(p);
      appElements.forEach((article, i) => {
        const distance = i - travel;
        const y = .52 + distance * .46;
        const opacity = y < -.12 || y > 1.12 ? 0 : .14 + .86 * (1 - smooth(clamp(Math.abs(distance))));
        article.style.opacity = String(opacity);
        article.style.visibility = opacity > .001 ? 'visible' : 'hidden';
        article.style.transform = `translate(-50%, calc(-50% + ${(y - .51) * height}px))`;
        article.inert = opacity < .8;
        const revealStart = applicationReadingProgress(i) - .032;
        article.querySelectorAll('.sequence-line').forEach((line, j) => {
          const start = revealStart + j * .006;
          revealLine(line, range(p, start, start + .007) * 1.15);
        });
      });
      const bubbleOpacity = p >= .86 ? 1 : p >= .35 ? 1 - smooth(range(p, .465, .48)) : 0;
      s.setProperty('--bubble-opacity', String(bubbleOpacity));
      s.setProperty('--progress', String(p));
      s.setProperty('--cursor-opacity', String(p > .86 && pointer.current.active ? 1 : 0));
      s.setProperty('--cursor-x', `${pointer.current.x}px`);
      s.setProperty('--cursor-y', `${pointer.current.y}px`);
      const falling = p > .86;
      if (!falling) released.clear();
      const innerWidth = width - 2 * gutter, innerHeight = height - 2 * gutter;
      const panelBounds = {
        left: gutter, top: gutter, right: width - gutter, bottom: height - gutter,
        radius: Math.min(panelRadius, innerWidth / 2, innerHeight / 2),
      };
      const portrait = innerWidth < innerHeight;
      const sizeScale = portrait
        ? Math.min(innerWidth / 740, innerHeight / 1600)
        : Math.min(innerWidth / 1600, innerHeight / 740);
      const statementScale = Math.min(1.18, innerWidth / 980, innerHeight / 560);
      const bodiesNow = bodies.current;
      bubbles.forEach((bubble, i) => {
        const body = bodiesNow[i];
        const slot = statementBubbleSlots[i];
        if (!falling && !slot) {
          body.y = -body.radius * 3;
          return;
        }
        const size = falling ? bubble.size * sizeScale : slot[2] * statementScale;
        body.radius = size / 2;
        if (!falling) {
          const [x, y] = slot;
          const delay = Math.floor(i / 2) * .004;
          const descent = smooth(range(p, .35 + delay, .399 + delay));
          const startY = -size - (1 - y) * innerHeight * .36;
          const driftX = reduced ? 0 : Math.sin(now / 1800 + bubble.phase) * 12 * statementScale;
          const driftY = reduced ? 0 : Math.cos(now / 2300 + bubble.phase) * 8 * statementScale;
          body.x = gutter + innerWidth * x + driftX;
          body.y = startY + (gutter + innerHeight * y - startY) * descent + driftY * descent;
        } else {
          const homeX = gutter + innerWidth * (portrait ? bubble.y : bubble.x);
          const homeY = gutter + innerHeight * (portrait ? bubble.x : bubble.y);
          if (!released.has(i)) {
            body.x = homeX;
            body.y = reduced ? homeY : -size;
            body.vx = 0;
            body.vy = 0;
            body.entered = false;
            released.add(i);
          }
          // Restore the floating layout after a kick, pointer push or collision.
          const damping = Math.exp(-3 * dt);
          body.vx = (body.vx + (homeX - body.x) * 6 * dt) * damping;
          body.vy = (body.vy + (homeY - body.y) * 6 * dt) * damping;
          if (body.entered && pointer.current.active) {
            const dx = body.x - pointer.current.x, dy = body.y - pointer.current.y;
            const distance = Math.hypot(dx, dy);
            if (distance < body.radius + 80 && distance > 0) {
              const strength = (1 - distance / (body.radius + 80)) * 2100 * dt;
              body.vx += dx / distance * strength;
              body.vy += dy / distance * strength;
            }
          }
          body.x += body.vx * dt; body.y += body.vy * dt;
          // Each bubble clears the opening before it can bounce off the ceiling or other bubbles.
          body.entered ||= body.y - body.radius >= panelBounds.top;
          containBubble(body, panelBounds, body.entered);
        }
      });
      if (falling) {
        for (let repeat = 0; repeat < 3; repeat++) {
          for (let i = 0; i < bodiesNow.length; i++) for (let j = i + 1; j < bodiesNow.length; j++) {
            const a = bodiesNow[i], b = bodiesNow[j];
            if (!a.entered || !b.entered) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const distance = Math.hypot(dx, dy), min = a.radius + b.radius + 2 * sizeScale;
            if (distance >= min || distance < .01) continue;
            const nx = dx / distance, ny = dy / distance, overlap = (min - distance) / 2;
            a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
            const velocity = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (velocity < 0) { const impulse = -velocity * .78; a.vx -= impulse * nx; a.vy -= impulse * ny; b.vx += impulse * nx; b.vy += impulse * ny; }
          }
        }
        // Collisions can push bubbles across a wall after the physics step.
        bodiesNow.forEach(body => {
          if (body.entered) containBubble(body, panelBounds, true);
        });
      }
      bubbles.forEach((bubble, i) => {
        const el = bubbleRefs.current[i], b = bodiesNow[i];
        if (!el) return;
        const size = b.radius * 2;
        el.style.width = `${size}px`; el.style.height = `${size}px`;
        const rotation = falling ? b.vx * .025 : reduced ? 0 : Math.sin(now / 3000 + bubble.phase) * 6;
        el.style.transform = `translate3d(${b.x - b.radius}px,${b.y - b.radius}px,0) rotate(${rotation}deg)`;
        const visibleOpacity = b.y + b.radius > 0 && b.y - b.radius < height ? bubbleOpacity : 0;
        el.style.opacity = String(visibleOpacity);
        el.style.visibility = visibleOpacity > .001 ? 'visible' : 'hidden';
        el.disabled = !falling || !b.entered || visibleOpacity < .8;
      });
      frame = requestAnimationFrame(animate);
    };
    const start = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(animate); } };
    const onScroll = () => { measure(); start(); };
    const onMotion = () => { reduced = motion.matches; host.classList.toggle('sequence-reduced', reduced); start(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) { measure(); start(); } }, { rootMargin: '100px' });
    observer.observe(host);
    onMotion(); measure(); progress = target;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    motion.addEventListener('change', onMotion);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      motion.removeEventListener('change', onMotion);
    };
  }, [scrollTrack]);

  return <section ref={section} className="intelligence-scroll" id="intelligence" aria-label="Intelligence, applications and technology">
    <div className="intelligence-sticky">
      <div ref={panel} className="intelligence-panel" onPointerMove={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        pointer.current = { x: event.clientX - rect.left, y: event.clientY - rect.top, active: true };
      }} onPointerLeave={() => { pointer.current.active = false; }}>
        <div className="sequence-background" />
        <div className="sequence-opening">
          <div className="logo-perspective"><Logo /></div>
          <p>Thoughtful technology. Extraordinary possibilities.<br />Intelligence that brings your next idea to life.</p>
        </div>
        <div className="intelligence-orbit" aria-hidden="true"><span /><span /><span /></div>
        <p className="intelligence-intro">{['Futuretech is the Intelligence Layer', 'that optimizes processes, reduces costs', 'and fuels creativity.'].map(line => <RevealLine text={line} key={line} />)}</p>
        <h2 className="intelligence-statement">{['Bespoke AI and human ingenuity come', 'together to radically transform your business'].map(line => <RevealLine text={line} key={line} />)}</h2>
        <div className="sequence-brand-bubble" aria-hidden="true"><img src="/futuretechlogo.png" alt="" /></div>
        <div className="sequence-applications" aria-label="Applications">
          {applications.map(app => <article key={app.title}><h3>{app.title}</h3><p>{app.text.match(/.{1,38}(?:\s|$)|\S+$/g)?.map((line, i) => <RevealLine text={line} key={i} />)}</p><span className="application-divider" aria-hidden="true" /></article>)}
        </div>
        <div className="technology-bubbles" aria-label="Interactive technology bubbles">
          {bubbles.map((bubble, i) => <button key={bubble.icon} ref={el => { bubbleRefs.current[i] = el; }} className="technology-bubble" aria-label={`Bounce ${bubble.name} bubble`} title={bubble.name} onClick={() => kick(i)}>
            <img className="technology-icon" data-icon={bubble.icon} src={bubble.src} alt="" draggable={false} />
            <span className="bubble-label">{bubble.name}</span>
          </button>)}
        </div>
        <div className="sequence-pointer" aria-hidden="true"><span>+</span></div>
        <div className="intelligence-progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  </section>;
}
