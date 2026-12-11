import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// Ciel étoilé : étoiles dorées qui scintillent, quelques paillettes roses,
// légère parallaxe au scroll et une étoile filante de temps en temps.
// Rendu dans <body> (portail) pour rester fixe malgré les transitions de page.
const GOLD = ['255,214,120', '246,221,155', '233,196,106']
const ROSE = '242,165,142'

export default function StarSky() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let stars = []
    let shooting = null
    let nextShoot = performance.now() + 3500
    let raf = 0
    let last = 0
    const FRAME_MS = 1000 / 30 // 30 images par seconde suffisent pour un scintillement lent

    // Les étoiles brillantes (halo + croix) sont dessinées une seule fois dans une petite image,
    // puis simplement recopiées : beaucoup moins de calcul qu'un dégradé recréé à chaque image.
    const SPRITE = 64
    const sprites = {}
    function sprite(color) {
      if (sprites[color]) return sprites[color]
      const c = document.createElement('canvas')
      c.width = c.height = SPRITE
      const g = c.getContext('2d')
      const m = SPRITE / 2
      const L = m / 2.4
      const grad = g.createRadialGradient(m, m, 0, m, m, m)
      grad.addColorStop(0, `rgba(${color},0.5)`)
      grad.addColorStop(1, `rgba(${color},0)`)
      g.fillStyle = grad
      g.fillRect(0, 0, SPRITE, SPRITE)
      g.strokeStyle = `rgb(${color})`
      g.lineWidth = 1.4
      g.beginPath()
      g.moveTo(m - L, m)
      g.lineTo(m + L, m)
      g.moveTo(m, m - L)
      g.lineTo(m, m + L)
      g.stroke()
      sprites[color] = c
      return c
    }

    function build() {
      const count = Math.min(170, Math.round((w * h) / 9500))
      stars = Array.from({ length: count }, () => {
        const depth = Math.random()
        const sparkle = Math.random() < 0.09
        const rose = !sparkle && Math.random() < 0.12
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          depth,
          r: 0.35 + depth * 1.25,
          color: rose ? ROSE : GOLD[Math.floor(Math.random() * GOLD.length)],
          sparkle,
          base: 0.35 + Math.random() * 0.4,
          amp: 0.2 + Math.random() * 0.35,
          speed: 0.0006 + Math.random() * 0.0016,
          phase: Math.random() * Math.PI * 2,
        }
      })
    }

    function draw(t, step = 1) {
      ctx.clearRect(0, 0, w, h)
      const scroll = window.scrollY

      for (const s of stars) {
        const a = Math.max(
          0.05,
          Math.min(1, s.base + (reduce ? 0 : Math.sin(t * s.speed + s.phase) * s.amp)),
        )
        const y = (((s.y - scroll * s.depth * 0.14) % h) + h) % h

        if (s.sparkle) {
          const size = (4 + s.depth * 5) * 4.8
          ctx.globalAlpha = a
          ctx.drawImage(sprite(s.color), s.x - size / 2, y - size / 2, size, size)
          ctx.globalAlpha = 1
        }

        ctx.fillStyle = `rgba(${s.color},${a})`
        ctx.beginPath()
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reduce) {
        if (!shooting && t > nextShoot) {
          shooting = {
            x: w * (0.45 + Math.random() * 0.5),
            y: Math.random() * h * 0.4,
            vx: -(5 + Math.random() * 3),
            vy: 2.6 + Math.random() * 1.6,
            life: 0,
          }
        }
        if (shooting) {
          shooting.x += shooting.vx * step
          shooting.y += shooting.vy * step
          shooting.life += step
          const fade = Math.max(0, 1 - shooting.life / 70)
          const tail = 90
          const len = Math.hypot(shooting.vx, shooting.vy)
          const tx = shooting.x - (shooting.vx / len) * tail
          const ty = shooting.y - (shooting.vy / len) * tail
          const g = ctx.createLinearGradient(shooting.x, shooting.y, tx, ty)
          g.addColorStop(0, `rgba(255,230,160,${0.95 * fade})`)
          g.addColorStop(1, 'rgba(255,214,120,0)')
          ctx.strokeStyle = g
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(shooting.x, shooting.y)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          if (shooting.life > 70) {
            shooting = null
            nextShoot = t + 5000 + Math.random() * 5000
          }
        }
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build()
      draw(performance.now())
    }

    function onScroll() {
      draw(performance.now())
    }

    function loop(t) {
      raf = requestAnimationFrame(loop)
      if (document.hidden || t - last < FRAME_MS) return
      // step : nombre d'images à 60 i/s écoulées, pour que l'étoile filante garde sa vitesse
      const step = last ? Math.min(4, (t - last) / (1000 / 60)) : 1
      last = t
      draw(t, step)
    }

    resize()
    window.addEventListener('resize', resize)
    if (!reduce) raf = requestAnimationFrame(loop)
    else window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return createPortal(
    <div className="star-sky" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>,
    document.body,
  )
}
