import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScroll, useMotionValueEvent, useReducedMotion } from 'framer-motion'

// Conclusion de « Mon univers » : une constellation. Chaque passion est une étoile ;
// pendant qu'on fait défiler, le fil les relie une à une et dit ce que chacune m'apporte.
// Au bout du fil : ce que je construis ici. Cliquer une étoile remonte à sa section.
const STEPS = [
  { name: 'Mangas', gift: "L'imagination et le sens du récit", target: '.manga-section' },
  { name: 'Dessin', gift: 'Le regard et le goût du détail', target: '.sketch-section' },
  { name: 'Lecture', gift: 'La concentration et la curiosité', target: '.reading-section' },
  { name: 'Henné', gift: 'La précision et la main sûre', target: '.ink-section' },
  { name: 'Crochet', gift: 'La patience, maille après maille', target: '.cr-section' },
  { name: 'Voyage', gift: "L'ouverture aux autres", target: '.travel-section' },
]

// Position des étoiles (en % de la scène) : une version large, une version téléphone
const WIDE = [
  [10, 62], [24, 30], [39, 60], [55, 28], [70, 60], [86, 34],
]
const WIDE_END = [50, 90]
const TALL = [
  [22, 18], [72, 28], [26, 40], [74, 52], [24, 64], [72, 75],
]
const TALL_END = [50, 92]

// Les étiquettes accrochées au fil (change-les librement)
const TAGS = [
  { title: 'Maquillage', text: 'Pour des événements, du naturel au grand soir.' },
  { title: 'Décoration', text: 'Un lieu, une ambiance, des détails qui font la différence.' },
  { title: 'Surprise', text: 'Je vous laisse le plaisir de le découvrir plus tard.', secret: true },
]

export default function UniverseOutro() {
  const section = useRef(null)
  const sky = useRef(null)
  const lines = useRef([])
  const [size, setSize] = useState({ w: 0, h: 0, tall: false })
  const [lit, setLit] = useState(-1) // dernière étoile allumée (STEPS.length = étoile finale)
  const reduce = useReducedMotion()

  useLayoutEffect(() => {
    const el = sky.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setSize({ w: r.width, h: r.height, tall: r.width < r.height * 0.9 })
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])

  const layout = size.tall ? TALL : WIDE
  const end = size.tall ? TALL_END : WIDE_END
  const all = [...layout, end].map(([x, y]) => [(x / 100) * size.w, (y / 100) * size.h])

  // Avancement : chaque segment se trace l'un après l'autre ; une étoile s'allume
  // quand le fil l'atteint
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const paint = (v) => {
    const u = (reduce ? 1 : v) * (STEPS.length + 0.6)
    lines.current.forEach((ln, i) => {
      if (ln) ln.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, u - i - 0.35)))
    })
    let n = -1
    for (let i = 0; i <= STEPS.length; i++) if (u >= (i === 0 ? 0.1 : i + 0.35)) n = i
    setLit(n)
  }
  useMotionValueEvent(scrollYProgress, 'change', paint)
  useEffect(() => {
    paint(scrollYProgress.get())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h])

  const go = (selector) => {
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const active = lit >= 0 && lit < STEPS.length ? lit : -1

  return (
    <section className="outro-section">
      <div className="cs" ref={section}>
        <div className="cs-stage">
          <div className="cs-head">
            <h2 className="anton">
              Un seul fil <span className="gold">qui relie tout.</span>
            </h2>
            <p>Chaque passion m'apprend quelque chose que je retrouve ensuite dans mon travail.</p>
          </div>

          <div className="cs-sky" ref={sky}>
            {size.w > 0 && (
              <svg className="cs-lines" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
                {all.slice(1).map((q, i) => {
                  const p = all[i]
                  return (
                    <g key={i}>
                      <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} className="cs-line-base" />
                      <path
                        ref={(n) => (lines.current[i] = n)}
                        d={`M ${p[0]} ${p[1]} L ${q[0]} ${q[1]}`}
                        className="cs-line"
                        pathLength="1"
                        style={{ strokeDashoffset: 1 }}
                      />
                    </g>
                  )
                })}
              </svg>
            )}

            {STEPS.map((s, i) => {
              const [x, y] = layout[i]
              const above = !size.tall && y > 45
              const left = size.tall && x > 50
              return (
                <button
                  key={s.name}
                  type="button"
                  className={`cs-star${i <= lit ? ' is-lit' : ''}${i === active ? ' is-active' : ''}${above ? ' is-above' : ''}${left ? ' is-left' : ''}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  onClick={() => go(s.target)}
                  aria-label={`${s.name} : ${s.gift}. Revoir la section`}
                >
                  <span className="cs-dot" aria-hidden="true" />
                  <span className="cs-label" aria-hidden="true">
                    <strong>{s.name}</strong>
                    <span>{s.gift}</span>
                  </span>
                </button>
              )
            })}

            <div
              className={`cs-star cs-end${lit >= STEPS.length ? ' is-lit is-active' : ''}`}
              style={{ left: `${end[0]}%`, top: `${end[1]}%` }}
            >
              <span className="cs-dot" aria-hidden="true" />
              <p className="cs-end-text">Au bout du fil : ce que je construis ici.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="oc wrap">
        <h3 className="oc-giant">Et ce n'est pas tout</h3>
        <p className="oc-text">Le fil continue : d'autres choses encore s'y accrochent.</p>

        <div className="oc-line">
          <svg className="oc-svg" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 8 Q 500 100 1000 8" />
          </svg>
          {TAGS.map((t, i) => (
            <div key={t.title} className={`oc-hang oc-hang-${i + 1}${t.secret ? ' is-secret' : ''}`}>
              <span className="oc-string" aria-hidden="true" />
              <div className="oc-tag" tabIndex={0}>
                <span className="oc-hole" aria-hidden="true" />
                <strong>{t.title}</strong>
                <span>{t.text}</span>
              </div>
            </div>
          ))}
        </div>

        <Link to="/parcours" className="oc-back">
          Retour au parcours
        </Link>
      </div>
    </section>
  )
}
