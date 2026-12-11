import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import CloudField from './CloudField'

// Ouverture de « Mon univers » : la scène reste fixée pendant qu'on fait défiler.
// 1. Les nuages s'écartent, on descend à travers eux, les étoiles filent vers nous.
// 2. Le titre géant grossit jusqu'à ce qu'on passe à travers le « o » de « Mon ».
// Les nuages sont calculés en direct (CloudField.jsx).

function WarpStars({ progress }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const COLORS = ['255,214,120', '246,221,155', '242,165,142', '255,243,209']
    let w = 0
    let h = 0
    let stars = []
    let raf = 0
    let visible = true
    let last = 0
    let speed = 0

    const spawn = (s, far) => {
      s.x = (Math.random() * 2 - 1) * 1.2
      s.y = (Math.random() * 2 - 1) * 1.2
      s.z = far ? 1 : 0.05 + Math.random() * 0.95
      s.pz = s.z
      s.c = COLORS[(Math.random() * COLORS.length) | 0]
      return s
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = w < 700 ? 120 : 240
      stars = Array.from({ length: count }, () => spawn({}, false))
    }

    const draw = (t) => {
      raf = requestAnimationFrame(draw)
      if (!visible || document.hidden) return
      const step = last ? Math.min(3, (t - last) / (1000 / 60)) : 1
      last = t
      // La vitesse suit l'avancement dans la scène : lente au début, très rapide au passage du titre
      // Lente au début, très rapide au passage du titre, puis on ralentit pour arriver en douceur
      // sur la suite de la page
      const p = progress.get()
      const peak = 0.86
      const rise = Math.min(p, peak) / peak
      const fall = p > peak ? 1 - (p - peak) / (1 - peak) : 1
      const target = 0.0025 + rise * rise * 0.03 * fall * fall
      speed += (target - speed) * 0.08

      ctx.clearRect(0, 0, w, h)
      const cx = w / 2
      const cy = h / 2
      const f = Math.max(w, h) * 0.5
      for (const s of stars) {
        s.pz = s.z
        s.z -= speed * step
        if (s.z <= 0.02) {
          spawn(s, true)
          continue
        }
        const x = cx + (s.x / s.z) * f
        const y = cy + (s.y / s.z) * f
        const px = cx + (s.x / s.pz) * f
        const py = cy + (s.y / s.pz) * f
        if (x < -50 || x > w + 50 || y < -50 || y > h + 50) {
          spawn(s, true)
          continue
        }
        const a = Math.min(1, (1 - s.z) * 1.4)
        ctx.strokeStyle = `rgba(${s.c},${a})`
        ctx.lineWidth = Math.max(0.6, (1 - s.z) * 2.4)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(x + 0.01, y + 0.01)
        ctx.stroke()
      }
    }

    resize()
    window.addEventListener('resize', resize)
    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
          })
        : null
    io?.observe(canvas)
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [progress])

  return <canvas ref={ref} className="ud-warp" aria-hidden="true" />
}

export default function UniverseDive() {
  const wrap = useRef(null)
  const title = useRef(null)
  const letterO = useRef(null)
  const [origin, setOrigin] = useState('50% 50%')
  const shift = useRef({ x: 0, y: 0 })
  const reduce = useReducedMotion()

  const { scrollYProgress: p } = useScroll({ target: wrap, offset: ['start start', 'end end'] })

  // Titre : léger recul au début, puis il grossit jusqu'à ce qu'on traverse le « o »
  // Zoom à vitesse régulière à l'œil (progression exponentielle) : on voit bien qu'on entre
  // dans le « o », puis qu'on descend dedans
  const titleScale = useTransform(p, (v) => {
    if (v < 0.3) return 0.92 + (v / 0.3) * 0.13
    const t = Math.min(1, (v - 0.3) / 0.65)
    const e = t * t * (3 - 2 * t) * 0.35 + t * 0.65
    return 1.05 * Math.pow(170 / 1.05, e)
  })
  // Pendant le zoom, le « o » glisse au centre de l'écran : on le traverse en plein milieu
  const ease = (v) => {
    const t = Math.min(1, Math.max(0, (v - 0.3) / 0.35))
    return t * t * (3 - 2 * t)
  }
  const titleX = useTransform(p, (v) => shift.current.x * ease(v))
  const titleY = useTransform(p, (v) => shift.current.y * ease(v))
  const titleOpacity = useTransform(p, [0, 0.92, 0.98], [1, 1, 0])
  const subOpacity = useTransform(p, [0, 0.12], [1, 0])
  const subY = useTransform(p, [0, 0.12], [0, -30])

  // Le point d'entrée du zoom est le centre du « o » de « Mon »
  useLayoutEffect(() => {
    const measure = () => {
      const t = title.current
      const o = letterO.current
      if (!t || !o) return
      const tr = t.getBoundingClientRect()
      const or = o.getBoundingClientRect()
      const s = tr.width / t.offsetWidth || 1
      // Centre réel de la lettre : on mesure sa hauteur dans la police utilisée
      const cs = getComputedStyle(o)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const m = ctx.measureText('o')
      const baseline = or.top + (or.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * s) / 2 + m.fontBoundingBoxAscent * s
      const centerY = baseline - (m.actualBoundingBoxAscent * s) / 2
      const x = (or.left - tr.left + or.width / 2) / s
      const y = (centerY - tr.top) / s
      shift.current = { x: t.offsetWidth / 2 - x, y: t.offsetHeight / 2 - y }
      setOrigin(`${x}px ${y}px`)
    }
    measure()
    document.fonts?.ready.then(measure)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  if (reduce) {
    return (
      <section className="ud ud-static">
        <div className="ud-stage">
          <h1 className="anton ud-title-text">
            Mon <span className="rose">univers</span>
          </h1>
          <p className="ud-sub">En dehors du code, tout ce qui m'inspire, m'amuse et me pousse à créer.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="ud" ref={wrap}>
      <div className="ud-stage">
        <WarpStars progress={p} />
        <CloudField progress={p} />

        <motion.div
          ref={title}
          className="ud-title"
          style={{ x: titleX, y: titleY, scale: titleScale, opacity: titleOpacity, transformOrigin: origin }}
        >
          <h1 className="anton ud-title-text">
            M
            <span ref={letterO}>o</span>
            n <span className="rose">univers</span>
          </h1>
        </motion.div>

        <motion.p className="ud-sub" style={{ opacity: subOpacity, y: subY }}>
          En dehors du code, tout ce qui m'inspire, m'amuse et me pousse à créer.
        </motion.p>
      </div>
    </section>
  )
}
