import { useEffect, useRef } from 'react'

// Nuages calculés en direct par la carte graphique (WebGL), à la résolution de l'écran :
// ils restent nets, dérivent doucement, et s'ouvrent depuis le centre pendant la plongée.
// `progress` est une valeur framer-motion entre 0 et 1 (avancement dans la scène).

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uP;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
const mat2 R = mat2(0.8, -0.6, 0.6, 0.8);
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 7; i++) {
    v += a * noise(p);
    p = R * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime;

  // On avance dans les nuages : tout grossit depuis le centre
  float zoom = 1.0 / (1.0 + uP * 2.2);
  vec2 q = uv * zoom * 1.7 + vec2(t * 0.012, 0.0);

  // Volutes : déformation du domaine
  vec2 w = vec2(fbm(q * 1.3 + vec2(0.0, t * 0.02)), fbm(q * 1.3 + vec2(5.2, 1.3 - t * 0.015)));
  float d = fbm(q * 2.0 + w * 0.9);

  // Où sont les nuages : autour du titre et en bas, avec une trouée centrale qui s'élargit
  float r = length(uv * vec2(0.75, 1.35));
  float open = smoothstep(0.16 + uP * 0.75, 0.7 + uP * 0.75, r);
  float low = smoothstep(0.25, -0.45, uv.y);
  float cover = open * (0.72 + 0.45 * low);

  float dens = smoothstep(0.40, 0.74, d * cover + 0.24 * cover);

  // Lumière venant d'en haut à droite : on compare la densité un peu plus loin vers la lumière
  vec2 toLight = vec2(0.018, 0.03);
  float d2 = fbm((q + toLight) * 2.0 + w * 0.9);
  float lit = clamp((d - d2) * 7.0 + 0.5 + dens * 0.25, 0.0, 1.0);

  vec3 shadow = vec3(0.09, 0.03, 0.09);
  vec3 rose = vec3(0.93, 0.58, 0.62);
  vec3 gold = vec3(0.96, 0.80, 0.55);
  vec3 hi = mix(rose, gold, smoothstep(-0.2, 0.9, uv.x + uv.y));
  vec3 col = mix(shadow, hi, lit * lit);
  // Bords fins plus lumineux, comme éclairés par derrière
  col += hi * 0.35 * smoothstep(0.0, 0.25, dens) * (1.0 - smoothstep(0.25, 0.7, dens));

  float alpha = dens * 0.94 * (1.0 - smoothstep(0.55, 0.85, uP));
  gl_FragColor = vec4(col * alpha, alpha);
}
`

export default function CloudField({ progress }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
    // Pas de WebGL, ou contexte perdu : on cache le canvas et on garde juste les étoiles
    const hide = () => {
      canvas.style.display = 'none'
    }
    if (!gl || gl.isContextLost()) {
      hide()
      return
    }
    canvas.addEventListener('webglcontextlost', hide)

    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      hide()
      return
    }
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uTime = gl.getUniformLocation(prog, 'uTime')
    const uP = gl.getUniformLocation(prog, 'uP')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // Sur téléphone, on calcule moins de pixels (les nuages sont doux, ça ne se voit pas)
    const small = window.matchMedia('(max-width: 820px)').matches
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 0.75 : 1)
      canvas.width = Math.round(canvas.clientWidth * dpr)
      canvas.height = Math.round(canvas.clientHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    let visible = true
    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
          })
        : null
    io?.observe(canvas)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0
    let last = 0
    let cleared = false
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (!visible || document.hidden || now - last < 1000 / 45) return
      last = now
      const p = progress.get()
      // Les nuages ont disparu : on efface une fois, puis on ne calcule plus rien
      if (p > 0.92) {
        if (!cleared) {
          gl.clearColor(0, 0, 0, 0)
          gl.clear(gl.COLOR_BUFFER_BIT)
          cleared = true
        }
        return
      }
      cleared = false
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, reduce ? 0 : (now - start) / 1000)
      gl.uniform1f(uP, p)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', hide)
      gl.deleteProgram(prog)
      gl.deleteBuffer(buf)
    }
  }, [progress])

  return <canvas ref={ref} className="ud-clouds" aria-hidden="true" />
}
