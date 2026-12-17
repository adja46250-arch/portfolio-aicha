import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { TRAVEL } from '../data/travel'

// Une carte postale : photo(s) + tampon du pays.
//  - Plusieurs photos : elles défilent toutes seules (3 s chacune) tant que la carte est visible.
//  - Une note : un clic retourne la carte pour la lire ; elle se retourne seule après 5 s
//    et les photos reprennent. Un petit repère ✎ en bas à droite signale qu'il y a une note.
const PHOTO_MS = 3000
const NOTE_MS = 5000

function Postcard({ place, code, index }) {
  const [flipped, setFlipped] = useState(false)
  const [broken, setBroken] = useState(() => new Set())
  const [idx, setIdx] = useState(0)
  const [visible, setVisible] = useState(false)
  const card = useRef(null)

  const all = place.images?.length ? place.images : place.image ? [place.image] : []
  const imgs = all.filter((src) => !broken.has(src))
  const multi = imgs.length > 1
  const hasNote = Boolean(place.note)
  const current = idx % Math.max(imgs.length, 1)

  // La carte ne joue que lorsqu'elle est à l'écran
  useEffect(() => {
    const el = card.current
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Défilement automatique des photos (pause pendant la lecture de la note)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!multi || !visible || flipped || reduce) return
    const t = setInterval(() => setIdx((i) => i + 1), PHOTO_MS)
    return () => clearInterval(t)
  }, [multi, visible, flipped])

  // La note se referme toute seule
  useEffect(() => {
    if (!flipped) return
    const t = setTimeout(() => setFlipped(false), NOTE_MS)
    return () => clearTimeout(t)
  }, [flipped])

  const front = (
    <div className={`tv-face tv-front${imgs.length ? ' has-img' : ''}`}>
      {imgs.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={i === current ? place.city : ''}
          className={i === current ? 'is-active' : ''}
          loading="lazy"
          onError={() => setBroken((b) => new Set(b).add(src))}
        />
      ))}
      <span className="tv-stamp" aria-hidden="true">
        <b>{code}</b>
      </span>
      {hasNote && (
        <span className="tv-note-tag" aria-hidden="true" title="Touche pour lire le souvenir">
          <i>✎</i>
        </span>
      )}
      <span className="tv-city">{place.city}</span>
      {multi && (
        <span className="tv-dots" aria-hidden="true">
          {imgs.map((_, i) => (
            <i key={i} className={i === current ? 'on' : ''} />
          ))}
        </span>
      )}
    </div>
  )

  const style = { '--r': index % 2 ? '1.6deg' : '-1.6deg' }

  // Pas de note : carte simple (les photos défilent seules s'il y en a plusieurs)
  if (!hasNote) {
    return (
      <figure className="tv-card" style={style} ref={card}>
        <div className="tv-inner">{front}</div>
      </figure>
    )
  }

  // Une note : un clic retourne la carte
  return (
    <figure className="tv-card" style={style} ref={card}>
      <button
        type="button"
        className={`tv-inner tv-flip${flipped ? ' is-flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        aria-label={`${place.city} : lire le souvenir`}
      >
        {front}
        <div className="tv-face tv-back">
          <span className="tv-back-city">{place.city}</span>
          <p>{place.note}</p>
        </div>
      </button>
    </figure>
  )
}

// Carnet de route : sur ordinateur et tablette, la section reste fixée et les cartes
// défilent à l'horizontale pendant qu'on fait défiler la page. Chaque pays s'ouvre sur
// son nom en grand ; une ligne d'avion relie les deux pays. Sur téléphone, on fait
// glisser le carnet avec le doigt.
function Chapter({ group }) {
  return (
    <>
      <div className="tv-chapter">
        <span className="tv-chapter-code" aria-hidden="true">
          {group.code}
        </span>
        <h3>{group.country}</h3>
        {group.line && <p>{group.line}</p>}
      </div>
      {group.places.map((p, i) => (
        <div key={p.city} className={`tv-slot${i % 2 ? ' is-low' : ''}`}>
          <Postcard place={p} code={group.code} index={i} />
        </div>
      ))}
    </>
  )
}

function Flight() {
  return (
    <div className="tv-flight" aria-hidden="true">
      <svg viewBox="0 0 400 220" preserveAspectRatio="none">
        <path d="M10 190 C 120 20, 280 20, 390 150" />
      </svg>
      <span className="tv-plane">
        <svg viewBox="0 0 24 24" width="26" height="26">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
        </svg>
      </span>
    </div>
  )
}

export default function TravelSection() {
  const section = useRef(null)
  const track = useRef(null)
  const [dist, setDist] = useState(0)
  const reduce = useReducedMotion()

  // Distance horizontale à parcourir = largeur du carnet moins la largeur de l'écran
  useLayoutEffect(() => {
    const measure = () => {
      const t = track.current
      if (!t) return
      const wide = window.matchMedia('(min-width: 821px)').matches
      setDist(wide && !reduce ? Math.max(0, t.scrollWidth - window.innerWidth) : 0)
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(track.current)
    window.addEventListener('resize', measure)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [reduce])

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  // Petit temps d'arrêt au début et à la fin pour bien voir le premier et le dernier pays
  const x = useTransform(scrollYProgress, (v) => -Math.min(1, Math.max(0, (v - 0.06) / 0.88)) * dist)

  return (
    <section
      className={`travel-section${dist ? ' is-pinned' : ''}`}
      ref={section}
      style={dist ? { height: `calc(100vh + ${dist}px)` } : undefined}
    >
      <div className="tv-stage">
        <div className="tv-head">
          <h2 className="anton">Voyage</h2>
          <p>Née en Arabie saoudite, grandie en Côte d'Ivoire : deux pays, et des villes qui m'ont toutes appris quelque chose.</p>
        </div>

        <motion.div className="tv-track" ref={track} style={dist ? { x } : undefined}>
          <Chapter group={TRAVEL[0]} />
          {TRAVEL.length > 1 && <Flight />}
          {TRAVEL.slice(1).map((g) => (
            <Chapter key={g.country} group={g} />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
