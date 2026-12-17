import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { Wall, Viewer } from '../components/MediaWall'
import StarSky from '../components/StarSky'
import { useWorkingDrawings } from '../lib/useWorkingDrawings'

// Galerie « Mes dessins », en trois temps :
// 1. Ouverture : le titre au milieu de quelques dessins éparpillés ; en faisant défiler,
//    ils s'envolent vers les bords et celui du centre grandit jusqu'à remplir l'écran.
// 2. Le mur : tous les dessins en colonnes qui glissent à des vitesses différentes.
// 3. La visionneuse : un dessin en plein écran, avec flèches du clavier et glissé au doigt.

// Dessins éparpillés autour du titre (position en % de l'écran, rotation, taille)
const SCATTER = [
  { x: -34, y: -24, r: -8, w: 15 },
  { x: 33, y: -27, r: 7, w: 14 },
  { x: -40, y: 22, r: 6, w: 13 },
  { x: 38, y: 24, r: -6, w: 15 },
  { x: -14, y: 34, r: -3, w: 11 },
  { x: 15, y: -38, r: 4, w: 10 },
  { x: -47, y: -2, r: -4, w: 10 },
  { x: 46, y: 0, r: 5, w: 11 },
  { x: 16, y: 38, r: 3, w: 10 },
]

function Opening({ cover, around }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })

  const fly = useTransform(p, [0, 0.7], [0, 1])
  const coverScale = useTransform(p, [0.1, 0.8], [1, 5.2])
  const coverRotate = useTransform(p, [0.1, 0.8], [-2, 0])
  const coverDim = useTransform(p, [0.75, 1], [0, 0.85])
  // discret derrière le titre au départ, il ressort quand le titre s'efface
  const coverOpacity = useTransform(p, [0, 0.3], [0.35, 1])
  const titleScale = useTransform(p, [0, 0.45], [1, 1.6])
  const titleOpacity = useTransform(p, [0.15, 0.45], [1, 0])

  if (reduce) {
    return (
      <section className="dgx-open dgx-open-static">
        <h1 className="anton dgx-title">
          Mes <span className="rose">dessins</span>
        </h1>
        <p className="dgx-sub">Tout mon carnet, feuille par feuille.</p>
      </section>
    )
  }

  return (
    <section className="dgx-open" ref={ref}>
      <div className="dgx-open-stage">
        {around.map((d, i) => (
          <ScatterItem key={d.image} d={d} s={SCATTER[i]} fly={fly} />
        ))}

        {cover && (
          <motion.div className="dgx-cover" style={{ scale: coverScale, rotate: coverRotate, opacity: coverOpacity }}>
            <img src={cover.image} alt="" />
            <motion.span className="dgx-cover-dim" style={{ opacity: coverDim }} />
          </motion.div>
        )}

        <motion.div className="dgx-open-text" style={{ scale: titleScale, opacity: titleOpacity }}>
          <h1 className="anton dgx-title">
            Mes <span className="rose">dessins</span>
          </h1>
          <p className="dgx-sub">Tout mon carnet, feuille par feuille.</p>
        </motion.div>
      </div>
    </section>
  )
}

function ScatterItem({ d, s, fly }) {
  // Chaque dessin s'éloigne dans sa direction, grossit un peu et s'efface
  const x = useTransform(fly, (v) => `calc(-50% + ${s.x * (1 + v * 1.6)}vw)`)
  const y = useTransform(fly, (v) => `calc(-50% + ${s.y * (1 + v * 1.6)}vh)`)
  const scale = useTransform(fly, [0, 1], [1, 1.5])
  const opacity = useTransform(fly, [0, 0.8, 1], [1, 0.6, 0])
  return (
    <motion.figure
      className="dgx-scatter"
      style={{ x, y, scale, opacity, rotate: s.r, width: `${s.w}vw` }}
      aria-hidden="true"
    >
      <img src={d.image} alt="" />
    </motion.figure>
  )
}

export default function DrawingGallery() {
  const { list } = useWorkingDrawings()
  const items = list.filter((d) => d.image)
  const [open, setOpen] = useState(null)

  // Même ambiance sombre que « Mon univers »
  useEffect(() => {
    document.body.classList.add('is-universe')
    return () => document.body.classList.remove('is-universe')
  }, [])

  return (
    <main className="universe-page dgx">
      <StarSky />

      <Opening cover={items[0]} around={items.slice(1, 1 + SCATTER.length)} />

      {items.length > 0 && <Wall items={items} onOpen={setOpen} />}

      <div className="dgx-back">
        <Link to="/univers" className="oc-back">
          Retour à mon univers
        </Link>
      </div>

      <AnimatePresence>
        {open !== null && items[open] && <Viewer items={items} index={open} setIndex={setOpen} />}
      </AnimatePresence>
    </main>
  )
}
