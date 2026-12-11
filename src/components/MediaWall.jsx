import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'

// Mur d'images en colonnes qui glissent à des vitesses différentes, et visionneuse plein écran.
// Utilisé par la galerie « Mes dessins » et la galerie infographie.
// Chaque élément de « items » : { image, title }.

export function Wall({ items, onOpen }) {
  const ref = useRef(null)
  const [cols, setCols] = useState(4)

  useEffect(() => {
    const pick = () => setCols(window.innerWidth < 640 ? 2 : window.innerWidth < 1100 ? 3 : 4)
    pick()
    window.addEventListener('resize', pick)
    return () => window.removeEventListener('resize', pick)
  }, [])

  const columns = useMemo(() => {
    const c = Array.from({ length: cols }, () => [])
    items.forEach((d, i) => c[i % cols].push({ d, i }))
    return c
  }, [items, cols])

  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  // Les colonnes paires montent, les impaires descendent un peu : effet de profondeur
  const amp = cols === 2 ? 40 : 140
  const up = useTransform(p, [0, 1], [amp, -amp])
  const down = useTransform(p, [0, 1], [-amp * 0.6, amp * 0.6])

  return (
    <section className="dgx-wall wrap" ref={ref}>
      <div className="dgx-cols" style={{ '--cols': cols }}>
        {columns.map((col, ci) => (
          <motion.div key={ci} className="dgx-col" style={{ y: ci % 2 ? down : up }}>
            {col.map(({ d, i }) => (
              <button
                key={d.image}
                type="button"
                className="dgx-item"
                onClick={() => onOpen(i)}
                aria-label={`Agrandir ${d.title || `le dessin ${i + 1}`}`}
              >
                <img src={d.image} alt={d.title || `Dessin ${i + 1}`} loading="lazy" decoding="async" />
                {d.title && <span className="dgx-item-title">{d.title}</span>}
              </button>
            ))}
          </motion.div>
        ))}
      </div>
    </section>
  )
}

export function Viewer({ items, index, setIndex }) {
  const d = items[index]
  const startX = useRef(null)
  const swiped = useRef(false)
  const go = (step) => setIndex((i) => (i + step + items.length) % items.length)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = prev
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.div
      className="dgx-viewer"
      role="dialog"
      aria-modal="true"
      aria-label="Dessin en grand"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={() => {
        // un glissé ne doit pas fermer la visionneuse
        if (swiped.current) {
          swiped.current = false
          return
        }
        setIndex(null)
      }}
      onPointerDown={(e) => {
        startX.current = e.clientX
        swiped.current = false
      }}
      onPointerUp={(e) => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 60) {
          swiped.current = true
          go(dx < 0 ? 1 : -1)
        }
      }}
    >
      <AnimatePresence mode="wait">
        <motion.img
          key={d.image}
          src={d.image}
          alt={d.title || `Dessin ${index + 1}`}
          className="dgx-viewer-img"
          draggable="false"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
        />
      </AnimatePresence>

      <div className="dgx-viewer-bar" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="book-nav" onClick={() => go(-1)} aria-label="Dessin précédent">
          ‹
        </button>
        <span className="dgx-count">
          {index + 1} / {items.length}
          {d.title && <em>{d.title}</em>}
        </span>
        <button type="button" className="book-nav" onClick={() => go(1)} aria-label="Dessin suivant">
          ›
        </button>
      </div>

      <button type="button" className="dgx-close" onClick={() => setIndex(null)} aria-label="Fermer">
        ✕
      </button>
    </motion.div>
  )
}

