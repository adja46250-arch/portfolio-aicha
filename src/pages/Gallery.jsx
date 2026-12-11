import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useProjects } from '../lib/useProjects'
import { Wall, Viewer } from '../components/MediaWall'
import { shotsOf } from '../components/ProjectMedia'

// Galerie infographie : toutes les affiches et visuels, en mur de colonnes qui glissent,
// avec la visionneuse plein écran (flèches du clavier, glissé au doigt).
export default function Gallery() {
  const { projects } = useProjects()
  const [open, setOpen] = useState(null)

  // une entrée par image (un projet peut en avoir plusieurs)
  const items = projects
    .filter((p) => p.category === 'design')
    .flatMap((p) => shotsOf(p).map((image) => ({ image, title: p.title })))

  return (
    <main className="pj-page pw pw-gallery">
      <section className="pw-open pw-open-short">
        <div className="design-motifs" aria-hidden="true">
          <i className="dm-r" />
          <i className="dm-l" />
        </div>
        <div className="pw-open-text">
          <h1 className="anton pw-title">
            <span>Galerie</span>
            <span className="rose">infographie</span>
          </h1>
          <p>Affiches, identités visuelles et compositions réunies ici. Clique sur un visuel pour le voir en grand.</p>
        </div>
      </section>

      {items.length > 0 && <Wall items={items} onOpen={setOpen} />}

      <div className="dgx-back">
        <Link to="/projets" className="oc-back">
          Retour aux projets
        </Link>
      </div>

      <AnimatePresence>
        {open !== null && items[open] && <Viewer items={items} index={open} setIndex={setOpen} />}
      </AnimatePresence>
    </main>
  )
}
