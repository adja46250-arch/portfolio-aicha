import { useEffect, useRef, useState } from 'react'

// Média d'un projet.
//  - Si le projet a une vidéo (champ « video » : lien vers un .mp4 ou .webm), elle tourne
//    en boucle, sans son, avec la première capture comme image d'attente.
//  - Sinon, les captures (« images », ou « image ») défilent en fondu tant que le média
//    est à l'écran.
// Rien d'autre à changer le jour où tu ajoutes les vidéos : il suffit de remplir « video ».
export const shotsOf = (p) => (p?.images && p.images.length ? p.images : p?.image ? [p.image] : [])

export default function ProjectMedia({ project, className = '', interval = 2600, fit = 'cover', eager = false, soundToggle = false }) {
  const ref = useRef(null)
  const shots = shotsOf(project)
  const [i, setI] = useState(0)
  const [visible, setVisible] = useState(false)
  // Les navigateurs n'autorisent la lecture automatique que sans son : on démarre muet,
  // et le bouton permet au visiteur d'activer le son s'il le souhaite.
  const [muted, setMuted] = useState(true)
  const toggleSound = () => {
    const v = ref.current?.querySelector('video')
    if (!v) return
    v.muted = !muted
    if (!v.muted) v.play().catch(() => {})
    setMuted(v.muted)
  }

  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Les captures défilent seulement quand le média est visible
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (project?.video || shots.length < 2 || !visible || reduce) return
    const t = setInterval(() => setI((n) => (n + 1) % shots.length), interval)
    return () => clearInterval(t)
  }, [project?.video, shots.length, visible, interval])

  // La vidéo ne tourne que lorsqu'elle est à l'écran (économise la batterie)
  useEffect(() => {
    const v = ref.current?.querySelector('video')
    if (!v) return
    if (visible) v.play().catch(() => {})
    else v.pause()
  }, [visible])

  return (
    <div ref={ref} className={`pmedia pmedia-${fit} ${className}`}>
      {project?.video ? (
        <video src={project.video} poster={shots[0]} muted={muted} autoPlay loop playsInline preload="metadata" />
      ) : shots.length ? (
        shots.map((src, n) => (
          <img
            key={src + n}
            src={src}
            alt={n === 0 ? project.title : ''}
            className={n === i % shots.length ? 'is-on' : ''}
            loading={eager || n === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ))
      ) : (
        <span className="pmedia-empty">Aperçu à venir</span>
      )}
      {project?.video && soundToggle && (
        <button type="button" className="pmedia-sound" onClick={toggleSound} aria-pressed={!muted}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
            {muted ? (
              <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            ) : (
              <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            )}
          </svg>
          {muted ? 'Activer le son' : 'Couper le son'}
        </button>
      )}
      {!project?.video && shots.length > 1 && (
        <span className="pmedia-dots" aria-hidden="true">
          {shots.map((_, n) => (
            <i key={n} className={n === i % shots.length ? 'on' : ''} />
          ))}
        </span>
      )}
    </div>
  )
}
