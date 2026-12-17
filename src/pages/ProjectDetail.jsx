import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useProjects } from '../lib/useProjects'
import ProjectMedia, { shotsOf } from '../components/ProjectMedia'

const STORY = [
  { key: 'problem', label: 'Le problème' },
  { key: 'solution', label: 'La solution' },
  { key: 'result', label: 'Le résultat' },
]

// « Titre | texte » par ligne
const pairs = (t) =>
  (t || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf('|')
      return i === -1 ? { title: l, text: '' } : { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() }
    })
const lines = (t) =>
  (t || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
const paras = (t) => (t || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)

// Ouverture : le média occupe tout l'écran avec le titre, puis se range dans un cadre
function Opening({ project }) {
  const ref = useRef(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const scale = useTransform(p, [0, 0.7], [1, 0.86])
  const radius = useTransform(p, [0, 0.7], [0, 28])
  const dim = useTransform(p, [0, 0.6], [0.55, 0.15])
  const textY = useTransform(p, [0, 0.7], ['0%', '-30%'])
  const textOpacity = useTransform(p, [0, 0.55], [1, 0])

  return (
    <section className="pd-open" ref={ref}>
      <div className="pd-open-stage">
        <motion.div className="pd-open-media" style={{ scale, borderRadius: radius }}>
          <ProjectMedia project={project} eager soundToggle />
          <motion.span className="pd-open-dim" style={{ opacity: dim }} aria-hidden="true" />
        </motion.div>
        <motion.div className="pd-open-text" style={{ y: textY, opacity: textOpacity }}>
          <Link to="/projets" className="pd-back">
            Tous les projets
          </Link>
          <span className={`status ${project.status}`}>{project.status === 'live' ? 'En ligne' : 'En cours'}</span>
          <h1 className="anton pd-title">{project.title}</h1>
        </motion.div>
      </div>
    </section>
  )
}

export default function ProjectDetail() {
  const { id } = useParams()
  const { projects, loading } = useProjects()
  const [viewer, setViewer] = useState(null)

  const project = projects.find((p) => String(p.id) === id)

  useEffect(() => {
    if (viewer === null) return
    const onKey = (e) => e.key === 'Escape' && setViewer(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewer])

  if (!project) {
    return (
      <main className="pd">
        <section className="pd-missing">
          <h1 className="anton pd-title">{loading ? 'Chargement…' : 'Projet introuvable'}</h1>
          {!loading && <p>Ce projet n'existe pas ou n'est plus en ligne.</p>}
          <Link to="/projets" className="pw-btn">
            Tous les projets
          </Link>
        </section>
      </main>
    )
  }

  const shots = shotsOf(project)
  const features = pairs(project.features)
  const techs = pairs(project.tech_choices)
  const archi = pairs(project.architecture)
  const roadmap = lines(project.roadmap)
  const story = STORY.filter((s) => project[s.key] && project[s.key].trim())

  // Projet suivant (même catégorie), pour enchaîner
  const same = projects.filter((p) => p.category === project.category)
  const next = same.length > 1 ? same[(same.indexOf(project) + 1) % same.length] : null

  return (
    <main className="pd">
      <Opening project={project} />

      {/* ---------- En bref ---------- */}
      <section className="pd-sec pd-intro">
        <p className="pd-lead">{project.description}</p>
        <div className="pd-meta">
          {(project.stack || []).length > 0 && (
            <ul className="pw-stack">
              {project.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
          {(project.link || project.github) && (
            <div className="pw-links">
              {project.link && (
                <a href={project.link} className="pw-btn" target="_blank" rel="noreferrer">
                  Voir le site en ligne
                </a>
              )}
              {project.github && (
                <a href={project.github} className="pw-btn pw-btn-line" target="_blank" rel="noreferrer">
                  Code sur GitHub
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ---------- Problème, solution, résultat ---------- */}
      {story.length > 0 && (
        <section className="pd-sec">
          <div className="pd-rows">
            {story.map((s) => (
              <article key={s.key} className="pd-row">
                <h2 className="anton">{s.label}</h2>
                <p>{project[s.key]}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Les captures, en bande qui défile ---------- */}
      {shots.length > 1 && (
        <section className="pd-sec pd-shots-sec">
          <h2 className="anton pd-h2">En images</h2>
          <div className="pd-strip">
            {shots.map((src, i) => (
              <button key={src + i} type="button" className="pd-shot" onClick={() => setViewer(i)} aria-label={`Agrandir la capture ${i + 1}`}>
                <img src={src} alt={`${project.title}, capture ${i + 1}`} loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </section>
      )}

      {(project.why || project.utility) && (
        <section className="pd-sec pd-why">
          {[
            ['why', 'Pourquoi ce projet ?'],
            ['utility', 'À quoi ça sert, concrètement ?'],
          ].map(
            ([k, label]) =>
              project[k] && (
                <div key={k} className="pd-why-block">
                  <h2 className="anton pd-h3">{label}</h2>
                  {paras(project[k]).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              ),
          )}
        </section>
      )}

      {features.length > 0 && (
        <section className="pd-sec">
          <h2 className="anton pd-h2">Fonctionnalités clés</h2>
          <div className="pd-features">
            {features.map((f) => (
              <article className="pd-feature" key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {archi.length > 0 && (
        <section className="pd-sec">
          <h2 className="anton pd-h2">Comment c'est construit</h2>
          <ol className="pd-flow">
            {archi.map((a, i) => (
              <li key={a.title + i}>
                <strong>{a.title}</strong>
                {a.text && <span>{a.text}</span>}
              </li>
            ))}
          </ol>
          {paras(project.architecture_note).map((t, i) => (
            <p key={i} className="pd-note">
              {t}
            </p>
          ))}
        </section>
      )}

      {(techs.length > 0 || project.security || roadmap.length > 0) && (
        <section className="pd-sec pd-cols">
          {techs.length > 0 && (
            <div>
              <h2 className="anton pd-h3">Choix techniques</h2>
              <ul className="pd-list">
                {techs.map((t) => (
                  <li key={t.title}>
                    <strong>{t.title}</strong>
                    {t.text && <span>{t.text}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {project.security && (
            <div>
              <h2 className="anton pd-h3">Sécurité</h2>
              {paras(project.security).map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
          )}
          {roadmap.length > 0 && (
            <div>
              <h2 className="anton pd-h3">Prochaines étapes</h2>
              <ul className="pd-list">
                {roadmap.map((r) => (
                  <li key={r}>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ---------- Projet suivant ---------- */}
      {next && next.id !== project.id && (
        <Link to={`/projets/${next.id}`} className="pd-next">
          <span className="pd-next-label">Projet suivant</span>
          <span className="anton pd-next-title">{next.title}</span>
        </Link>
      )}

      {viewer !== null && shots[viewer] && (
        <div className="dgx-viewer" role="dialog" aria-modal="true" data-lenis-prevent onClick={() => setViewer(null)}>
          <img src={shots[viewer]} alt="" className="dgx-viewer-img" onClick={(e) => e.stopPropagation()} />
          <div className="dgx-viewer-bar" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="book-nav" onClick={() => setViewer((v) => (v - 1 + shots.length) % shots.length)} aria-label="Capture précédente">
              ‹
            </button>
            <span className="dgx-count">
              {viewer + 1} / {shots.length}
            </span>
            <button type="button" className="book-nav" onClick={() => setViewer((v) => (v + 1) % shots.length)} aria-label="Capture suivante">
              ›
            </button>
          </div>
          <button type="button" className="dgx-close" onClick={() => setViewer(null)} aria-label="Fermer">
            ✕
          </button>
        </div>
      )}
    </main>
  )
}
