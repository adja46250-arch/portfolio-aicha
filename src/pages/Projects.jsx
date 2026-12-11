import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import { useProjects } from '../lib/useProjects'
import PosterFan from '../components/PosterFan'
import ProjectMedia from '../components/ProjectMedia'

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'dev', label: 'Développement' },
  { key: 'design', label: 'Infographie' },
]

// Projets de développement : à gauche, le média du projet en cours reste à l'écran ;
// à droite, les projets défilent. Le média change quand on arrive sur un autre projet.
function DevShowcase({ items }) {
  const [active, setActive] = useState(0)
  const blocks = useRef([])

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number(e.target.dataset.index))
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    blocks.current.forEach((b) => b && io.observe(b))
    return () => io.disconnect()
  }, [items.length])

  const current = items[Math.min(active, items.length - 1)]

  return (
    <section className="pw-dev">
      <div className="pw-dev-head">
        <h2 className="anton pw-h2">Développement</h2>
      </div>

      <div className="pw-show">
        <div className="pw-show-media">
          <div className="pw-show-sticky">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                className="pw-frame"
                initial={{ opacity: 0, scale: 0.96, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.02, y: -10 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <ProjectMedia project={current} eager />
              </motion.div>
            </AnimatePresence>
            <span className="pw-show-count" aria-hidden="true">
              {current.title}
            </span>
          </div>
        </div>

        <div className="pw-show-list">
          {items.map((p, i) => (
            <article
              key={p.id}
              ref={(n) => (blocks.current[i] = n)}
              data-index={i}
              className={`pw-item${i === active ? ' is-active' : ''}`}
            >
              {/* sur téléphone, chaque projet montre son propre média */}
              <div className="pw-item-media">
                <ProjectMedia project={p} />
              </div>
              <span className={`status ${p.status}`}>{p.status === 'live' ? 'En ligne' : 'En cours'}</span>
              <h3>
                <Link to={`/projets/${p.id}`}>{p.title}</Link>
              </h3>
              <p>{p.description}</p>
              {(p.stack || []).length > 0 && (
                <ul className="pw-stack">
                  {p.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              )}
              <div className="pw-links">
                <Link to={`/projets/${p.id}`} className="pw-btn">
                  Voir le projet en détail
                </Link>
                {p.link && (
                  <a href={p.link} className="pw-btn pw-btn-line" target="_blank" rel="noreferrer">
                    Voir le site en ligne
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Projects() {
  const { projects } = useProjects()
  const [filter, setFilter] = useState('all')

  const visible = filter === 'all' ? projects : projects.filter((p) => p.category === filter)
  const devItems = visible.filter((p) => p.category === 'dev')
  const designItems = visible.filter((p) => p.category === 'design')

  // Comme sur la page Parcours : le grand titre glisse vers la gauche et s'efface quand on descend
  const openRef = useRef(null)
  const { scrollYProgress: openP } = useScroll({ target: openRef, offset: ['start start', 'end start'] })
  const titleX = useTransform(openP, [0, 1], ['0vw', '-12vw'])
  const titleOpacity = useTransform(openP, [0, 0.8], [1, 0])

  return (
    <main className="pj-page pw">
      <section className="pw-open" ref={openRef}>
        <div className="design-motifs" aria-hidden="true">
          <i className="dm-r" />
          <i className="dm-l" />
        </div>
        <motion.div className="pw-open-text" style={{ x: titleX, opacity: titleOpacity }}>
          <h1 className="anton pw-title">
            <span>Mes</span>
            <span className="rose">projets</span>
          </h1>
        </motion.div>
        <div className="pw-open-side">
          <p>
            Des applications construites du frontend à la base de données, et des identités visuelles pensées pour
            être comprises d'un coup d'œil. Certains sont en ligne, d'autres encore en chantier. Je préfère montrer où
            j'en suis.
          </p>
          <div className="pw-filters" role="tablist" aria-label="Filtrer les projets">
            {FILTERS.map((f, i) => {
              const count = f.key === 'all' ? projects.length : projects.filter((p) => p.category === f.key).length
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  className={`pw-filter${filter === f.key ? ' is-active' : ''}`}
                  style={{ '--i': i }}
                  onClick={() => setFilter(f.key)}
                >
                  <span className="pw-filter-label">{f.label}</span>
                  <span className="pw-filter-count">{count}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={filter}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {devItems.length > 0 && <DevShowcase items={devItems} />}

          {designItems.length > 0 && (
            <section className="pj-design design-band pw-design">
              <div className="design-motifs" aria-hidden="true">
                <i className="dm-r" />
                <i className="dm-l" />
              </div>
              <div className="pw-dev-head pw-design-head">
                <h2 className="anton pw-h2">Infographie</h2>
                <p>Affiches, flyers et identités visuelles.</p>
              </div>
              <div className="wrap pj-design-inner">
                <PosterFan items={designItems} linkTo="/projets/galerie" linkLabel="Ouvrir la galerie" />
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  )
}
