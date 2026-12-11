import { Mesh, Program, Renderer, Triangle } from 'ogl'

const currentCount = 6
const currentDuration = 660

const vertex = `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`

const fragment = `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uAspect;
  uniform vec4 uCurrents[${currentCount}];

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    vec2 blend = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1, 0)), blend.x),
      mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), blend.x),
      blend.y
    );
  }

  float flowNoise(vec2 p) {
    mat2 rotate = mat2(0.8, -0.6, 0.6, 0.8);
    float sum = 0.0;
    float amplitude = 0.55;
    for (int octave = 0; octave < 4; octave++) {
      sum += amplitude * noise(p);
      p = rotate * p * 2.03 + 5.2;
      amplitude *= 0.48;
    }
    return sum;
  }

  void main() {
    vec2 origin = (vUv - 0.5) * uAspect;
    vec2 p = origin;
    float opacity = 0.0;
    for (int i = 0; i < ${currentCount}; i++) {
      vec4 current = uCurrents[i];
      if (current.z == 0.0 || current.w >= 1.0) continue;

      vec2 center = (current.xy - 0.5) * uAspect;
      vec2 offset = p - center;
      float radius = mix(0.16, 0.25, current.w);
      float lifetime = smoothstep(0.0, 0.10, current.w) * (1.0 - smoothstep(0.14, 1.0, current.w));
      float distanceFromCenter = length(origin - center) / radius;
      float core = 1.0 - smoothstep(0.22, 1.0, distanceFromCenter);
      float bleedRadius = mix(1.1, 1.65, current.w);
      float bleed = 0.4 * (1.0 - smoothstep(0.35, bleedRadius, distanceFromCenter));
      float coverage = core + (1.0 - core) * bleed;
      opacity = max(opacity, lifetime * coverage);
      float angle = current.z * lifetime * exp(-dot(offset, offset) / (radius * radius));
      float s = sin(angle);
      float c = cos(angle);
      p = center + mat2(c, -s, s, c) * offset;
    }

    if (opacity <= 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec2 q = p * 2.0;
    vec2 bend = vec2(
      flowNoise(q),
      flowNoise(q + vec2(4.6, 3.3))
    ) - 0.5;
    vec2 folded = q + bend * 2.4;
    float flow = flowNoise(folded);
    float phase = 4.3 * folded.x - 4.8 * folded.y + 9.5 * flow;
    float ribbon = 0.5 + 0.5 * sin(phase);
    float highlight = pow(ribbon, 7.0) * 0.20 + smoothstep(0.36, 0.94, ribbon) * 0.22;

    vec3 azure = vec3(0.43, 0.66, 0.94);
    vec3 lilac = vec3(0.61, 0.49, 0.91);
    vec3 rose = vec3(0.99, 0.69, 0.73);
    vec3 aqua = vec3(0.54, 0.87, 0.90);
    vec3 pearl = vec3(0.96, 0.96, 1.0);
    float hue = smoothstep(-0.55, 0.66, p.x + (flow - 0.45) * 1.55);
    vec3 color = mix(azure, lilac, hue);
    color = mix(color, aqua, (1.0 - hue) * smoothstep(0.04, 0.52, -p.y + bend.y));
    color = mix(color, rose, hue * smoothstep(0.00, 0.50, -p.y + bend.x) * 0.92);
    color = mix(color, pearl, 0.13 + highlight + smoothstep(0.41, 0.77, flow) * 0.2);
    color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    // The canvas compositor expects RGB to be weighted by coverage.
    gl_FragColor = vec4(clamp(color, 0.0, 1.0) * opacity, opacity);
  }
`

function mountFluid(host) {
  const canvas = document.createElement('canvas')
  const options = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }
  if (!canvas.getContext('webgl', options)) return

  const renderer = new Renderer({ canvas, webgl: 1, ...options })
  const { gl } = renderer
  gl.clearColor(0, 0, 0, 0)
  const geometry = new Triangle(gl)
  const uniforms = {
    uAspect: { value: [1, 1] },
    uCurrents: { value: Array(currentCount * 4).fill(0) },
  }
  const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false })
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
    program.remove()
    geometry.remove()
    return
  }

  const scene = new Mesh(gl, { geometry, program })
  const stage = host.parentElement
  const currents = uniforms.uCurrents.value
  const createdAt = new Float64Array(currentCount)
  let nextCurrent = 0
  let previousPoint
  let frame = 0
  let activeUntil = 0
  let visible = false

  function resize() {
    const { clientWidth: width, clientHeight: height } = host
    if (!width || !height) return

    renderer.dpr = Math.min(0.9, Math.sqrt(720000 / (width * height)))
    renderer.setSize(width, height)
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    uniforms.uAspect.value = [Math.max(1, width / height), Math.max(1, height / width)]
  }

  function stir(event) {
    if (event.pointerType === 'touch') return
    if (event.target !== stage) {
      resetPointer()
      return
    }

    const { left, top, width, height } = host.getBoundingClientRect()
    const point = { x: (event.clientX - left) / width, y: 1 - (event.clientY - top) / height, time: performance.now() }
    const dx = point.x - (previousPoint?.x ?? point.x)
    const dy = point.y - (previousPoint?.y ?? point.y)
    const distance = Math.hypot(dx, dy)
    if (previousPoint && (distance < 0.012 || point.time - previousPoint.time < 46)) return

    const direction = dx + dy * 0.55 < 0 ? -1 : 1
    const strength = direction * Math.min(3.4, 1.6 + distance * 8)
    currents.splice(nextCurrent * 4, 4, point.x, point.y, strength, 0)
    createdAt[nextCurrent] = point.time
    nextCurrent = (nextCurrent + 1) % currentCount
    previousPoint = point
    activeUntil = point.time + currentDuration
    schedule()
  }

  function resetPointer() {
    previousPoint = undefined
  }

  function paint(now) {
    if (now >= activeUntil) {
      stop()
      return
    }

    for (let index = 0; index < currentCount; index += 1) {
      currents[index * 4 + 3] = Math.max(0, (now - createdAt[index]) / currentDuration)
    }
    renderer.render({ scene })
    host.dataset.ready = 'true'
    frame = requestAnimationFrame(paint)
  }

  function schedule() {
    if (!visible || document.hidden || gl.isContextLost()) {
      stop()
    } else if (!frame && performance.now() < activeUntil) {
      frame = requestAnimationFrame(paint)
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    delete host.dataset.ready
  }

  host.appendChild(canvas)
  resize()
  const bounds = new ResizeObserver(resize)
  bounds.observe(host)
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  viewport.observe(host)
  canvas.addEventListener('webglcontextlost', stop)
  stage.addEventListener('pointermove', stir, { passive: true })
  stage.addEventListener('pointerleave', resetPointer)
  document.addEventListener('visibilitychange', schedule)

  return () => {
    stop()
    bounds.disconnect()
    viewport.disconnect()
    canvas.removeEventListener('webglcontextlost', stop)
    stage.removeEventListener('pointermove', stir)
    stage.removeEventListener('pointerleave', resetPointer)
    document.removeEventListener('visibilitychange', schedule)
    program.remove()
    geometry.remove()
    canvas.remove()
  }
}

export function mountFluidRipple(host) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let dispose

  function update() {
    dispose?.()
    dispose = motion.matches ? undefined : mountFluid(host)
  }

  update()
  motion.addEventListener('change', update)
  return () => {
    motion.removeEventListener('change', update)
    dispose?.()
  }
}
