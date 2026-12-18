import { Link } from 'react-router-dom'
import { useRef, useState, useEffect, useLayoutEffect } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { useProjects } from '../lib/useProjects'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'
import { SocialIcons } from '../components/SocialIcons'
import Marquee from '../components/Marquee'
import ProjectMedia, { shotsOf } from '../components/ProjectMedia'
import { Viewer } from '../components/MediaWall'
import Testimonials from '../components/Testimonials'
import ContactBand from '../components/ContactBand'

// ⚠️ Tes liens (section « À propos ») — un lien vide = le bouton n'apparaît pas
const LINKEDIN_URL = 'https://www.linkedin.com/in/adja-a%C3%AFcha-diarra-b68701386/'
const GITHUB_URL = 'https://github.com/adja46250-arch'
const EMAIL = 'adja46250@gmail.com'

// Nuages qui se forment quand on arrive sur « À propos » (liés au défilement)
const CLOUDS = [
  { cls: 'c1', x: -120 }, { cls: 'c2', x: 140 }, { cls: 'c3', x: -80 },
  { cls: 'c4', x: 100 }, { cls: 'c5', x: 0 },
]
function ApClouds({ targetRef, variant = '', offset = ['start end', 'start 25%'] }) {
  const { scrollYProgress } = useScroll({ target: targetRef, offset })
  const opacity = useTransform(scrollYProgress, [0, 0.7, 1], [0, 1, 1])
  const scale = useTransform(scrollYProgress, [0, 1], [0.55, 1.05])
  const y = useTransform(scrollYProgress, [0, 1], [70, 0])
  return (
    <div className={`ap-clouds ${variant}`} aria-hidden="true">
      {CLOUDS.map((c) => (
        <motion.i key={c.cls} className={`ap-cloud ${c.cls}`} style={{ opacity, scale, y }} />
      ))}
    </div>
  )
}

// Nom géant en filigrane derrière la photo : s'écrit lettre par lettre, curseur qui clignote
const WM_LINES = ['ADJA AÏCHA', 'DIARRA']

function HeroWatermark() {
  const total = WM_LINES.join('').length
  const [n, setN] = useState(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setN(total)
      return
    }
    let timer
    let i = 0
    let typing = true
    // ---- Réglages de vitesse (en millisecondes) ----
    const TYPE_MS = 240        // délai entre deux lettres (plus grand = plus lent)
    const HOLD_MS = 7000       // le nom complet reste affiché
    const ERASE_MS = 80        // vitesse d'effacement
    const RESTART_MS = 1800    // pause avant de recommencer
    const tick = () => {
      if (typing) {
        i += 1
        setN(i)
        if (i >= total) {
          typing = false
          timer = setTimeout(tick, HOLD_MS)
          return
        }
        timer = setTimeout(tick, TYPE_MS)
      } else {
        i -= 1
        setN(Math.max(i, 0))
        if (i <= 0) {
          typing = true
          timer = setTimeout(tick, RESTART_MS)
          return
        }
        timer = setTimeout(tick, ERASE_MS)
      }
    }
    timer = setTimeout(tick, 1200)
    return () => clearTimeout(timer)
  }, [total])

  let idx = 0
  return (
    <div className="hero-watermark" aria-hidden="true">
      {n === 0 && <i className="wm-cursor" />}
      {WM_LINES.map((line, li) => (
        <div className="wm-line" key={li}>
          {line.split('').map((ch, ci) => {
            const my = idx++
            return (
              <span key={ci}>
                <span className={`wm-ch${my < n ? ' on' : ''}`}>{ch === ' ' ? '\u00A0' : ch}</span>
                {my === n - 1 && <i className="wm-cursor" />}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}

// Phrase de présentation : chaque mot passe du contour au plein au fil du défilement
const STATEMENT = [
  ['Je'], ['donne'], ['vie'], ['à'], ['vos'], ['idées,'], ['en'], ['code', 'rose'], ['et'], ['en'], ['images.', 'rose'],
]

function FillWord({ word, tone, progress, from, to }) {
  const clip = useTransform(progress, [from, to], ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'])
  return (
    <span className={`hm-w${tone ? ` is-${tone}` : ''}`}>
      <span className="hm-w-ghost" aria-hidden="true">{word}</span>
      <motion.span className="hm-w-fill" style={{ clipPath: clip }}>{word}</motion.span>
    </span>
  )
}

function Statement() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 88%', 'end 42%'] })
  const n = STATEMENT.length
  return (
    <h2 className="hm-statement anton" ref={ref} aria-label="Je donne vie à vos idées, en code et en images.">
      {STATEMENT.map(([w, tone], i) => (
        <FillWord key={i} word={w} tone={tone} progress={scrollYProgress} from={i / n} to={(i + 1) / n} />
      ))}
    </h2>
  )
}

// À propos : photo encadrée, prénom géant en contour qui glisse derrière
function About({ photo }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const nameX = useTransform(scrollYProgress, [0, 1], ['8%', '-22%'])
  const imgY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])

  return (
    <section className="ap hm-about" ref={ref}>
      <ApClouds targetRef={ref} />
      <div className="ap-motifs" aria-hidden="true" />
      <motion.div className="hm-ab-name anton" aria-hidden="true" style={{ x: nameX }}>
        Aïcha Diarra
      </motion.div>

      <div className="hm-ab-inner">
        <figure className="hm-ab-photo">
          <div className="hm-ab-frame">
            {photo && <motion.img src={photo} alt="Adja Aïcha Diarra" style={{ y: imgY }} />}
          </div>
          <figcaption>Créer, apprendre, innover.</figcaption>
        </figure>

        <div className="hm-ab-text">
          <Statement />

          <p>
            Je suis Adja Aïcha Diarra, développeuse web full stack, passionnée par la technologie,
            le design et la création digitale. Formée en sciences informatiques, j'aime transformer
            des idées et des besoins concrets en solutions numériques modernes, utiles et intuitives.
          </p>
          <p>
            Curieuse et créative, je continue de faire grandir mes compétences en développement
            web, en conception d'interfaces et en gestion de bases de données.
          </p>

          <dl className="hm-ab-facts">
            <div>
              <dt>Basée en</dt>
              <dd>Côte d'Ivoire</dd>
            </div>
            <div>
              <dt>Formation</dt>
              <dd>Licence en sciences informatiques</dd>
            </div>
          </dl>

          <div className="hm-ab-links">
            {LINKEDIN_URL && (
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                {SocialIcons.linkedin}
                <span>LinkedIn</span>
              </a>
            )}
            {GITHUB_URL && (
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                {SocialIcons.github}
                <span>GitHub</span>
              </a>
            )}
            {EMAIL && (
              <a href={`mailto:${EMAIL}`}>
                {SocialIcons.email}
                <span>{EMAIL}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// Projets développement : la page se fige et les projets défilent à l'horizontale (ordinateur).
// Sur téléphone et tablette en portrait, ils s'empilent simplement.
function DevRail({ projects }) {
  const section = useRef(null)
  const track = useRef(null)
  const [dist, setDist] = useState(0)
  const reduce = useReducedMotion()

  useLayoutEffect(() => {
    const measure = () => {
      const t = track.current
      if (!t) return
      const wide = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches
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
  }, [reduce, projects.length])

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, (v) => -Math.min(1, Math.max(0, (v - 0.05) / 0.9)) * dist)
  const bar = useTransform(scrollYProgress, [0.05, 0.95], [0, 1])

  return (
    <section
      className={`hm-dev${dist ? ' is-pinned' : ''}`}
      ref={section}
      style={dist ? { height: `calc(100vh + ${dist}px)` } : undefined}
    >
      <div className="design-motifs" aria-hidden="true">
        <i className="dm-r" />
        <i className="dm-l" />
      </div>
      <div className="hm-dev-stage">
        <motion.div className="hm-dev-track" ref={track} style={{ '--n': projects.length, ...(dist ? { x } : {}) }}>
          <div className="hm-dev-intro">
            <h2 className="anton">
              <span>Projets</span>
              <span className="hm-out">développement</span>
            </h2>
            <p>
              Des applications web complètes, de la première maquette à la mise en ligne :
              l'interface, la base de données et la logique, pensées pour servir au quotidien.
            </p>
            <Link to="/projets" className="pw-btn pw-btn-line">
              Voir tous les projets
            </Link>
          </div>

          {projects.map((p) => (
            <article className="hm-dp" key={p.id}>
              <Link to={`/projets/${p.id}`} className="hm-dp-media" aria-label={`Voir le projet ${p.title}`}>
                <ProjectMedia project={p} />
              </Link>
              <div className="hm-dp-body">
                <h3 className="anton">{p.title}</h3>
                <div className="hm-dp-side">
                  {p.description && <p>{p.description}</p>}
                  {p.stack?.length > 0 && <span className="hm-dp-stack">{p.stack.join(', ')}</span>}
                  <div className="hm-dp-links">
                    <Link to={`/projets/${p.id}`} className="pw-btn">
                      Voir le projet
                    </Link>
                    {p.link && (
                      <a href={p.link} className="pw-btn pw-btn-line" target="_blank" rel="noreferrer">
                        Site en ligne
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </motion.div>
        {dist > 0 && (
          <div className="hm-dev-bar" aria-hidden="true">
            <motion.i style={{ scaleX: bar }} />
          </div>
        )}
      </div>
    </section>
  )
}

// Carrousel d'affiches : glisser, flèches du clavier, clic sur l'affiche du centre pour l'ouvrir en grand
function PosterCoverflow({ items }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(null)
  const [step, setStep] = useState(280)
  const startX = useRef(null)

  useEffect(() => {
    const fit = () => setStep(Math.round(Math.min(300, Math.max(120, window.innerWidth * 0.2))))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  if (!items.length) return null

  function go(s) {
    setIndex((i) => (i + s + items.length) % items.length)
  }

  const viewerItems = items.map((p) => ({ id: p.id, image: shotsOf(p)[0], title: p.title })).filter((d) => d.image)
  const current = items[index]

  return (
    <div
      className="coverflow hm-cover"
      tabIndex={0}
      aria-label="Affiches, utilise les flèches pour naviguer"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
    >
      <div
        className="coverflow-track"
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return
          const dx = e.clientX - startX.current
          startX.current = null
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
        }}
      >
        {items.map((item, i) => {
          let offset = i - index
          if (offset > items.length / 2) offset -= items.length
          if (offset < -items.length / 2) offset += items.length
          if (Math.abs(offset) > 2) return null
          const isActive = offset === 0

          return (
            <motion.div
              key={item.id}
              className={`coverflow-item ${isActive ? 'is-active' : ''}`}
              animate={{
                x: offset * step,
                rotateY: offset * -18,
                scale: isActive ? 1 : 0.82 - Math.abs(offset) * 0.06,
                opacity: 1 - Math.abs(offset) * 0.3,
                zIndex: 10 - Math.abs(offset),
              }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                if (!isActive) return setIndex(i)
                const k = viewerItems.findIndex((d) => d.id === item.id)
                if (k >= 0) setOpen(k)
              }}
            >
              {item.image ? (
                <img src={item.image} alt={item.title} draggable="false" />
              ) : (
                <span className="hero-photo-placeholder">Affiche à venir</span>
              )}
            </motion.div>
          )
        })}
      </div>

      <div className="coverflow-nav">
        <button className="book-nav" onClick={() => go(-1)} aria-label="Affiche précédente" disabled={items.length < 2}>
          ‹
        </button>
        <AnimatePresence mode="wait">
          <motion.span
            key={current?.id}
            className="hm-cover-title"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            {current?.title}
          </motion.span>
        </AnimatePresence>
        <button className="book-nav" onClick={() => go(1)} aria-label="Affiche suivante" disabled={items.length < 2}>
          ›
        </button>
      </div>

      <AnimatePresence>
        {open !== null && viewerItems[open] && <Viewer items={viewerItems} index={open} setIndex={setOpen} />}
      </AnimatePresence>
    </div>
  )
}

// Infographie : grand mot en contour qui traverse l'écran derrière les affiches
function DesignBand({ items }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const wordX = useTransform(scrollYProgress, [0, 1], ['18%', '-38%'])
  return (
    <section className="hm-design" ref={ref}>
      <div className="design-motifs is-formes" aria-hidden="true">
        <i className="dm-r" />
        <i className="dm-l" />
      </div>
      <div className="hm-design-head">
        <h2 className="anton">
          <span>Projets</span>
          <span className="hm-out">infographie</span>
        </h2>
        <div className="hm-design-side">
          <p>
            Affiches, identités visuelles et illustrations : je donne une forme à vos idées, avec des
            couleurs, des lettres et des images qui se remarquent.
          </p>
          <Link to="/projets/galerie" className="pw-btn pw-btn-line">
            Voir toute la galerie
          </Link>
        </div>
      </div>
      <div className="hm-design-stage">
        <motion.span className="hm-design-word anton" aria-hidden="true" style={{ x: wordX }}>
          Affiches
        </motion.span>
        <PosterCoverflow items={items} />
      </div>
    </section>
  )
}

export default function Home() {
  const { projects } = useProjects()
  const devFeatured = projects.filter((p) => p.category === 'dev').slice(0, 4)
  const designFeatured = projects.filter((p) => p.category === 'design')

  const [heroPhoto, setHeroPhoto] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    supabase
      .from('settings')
      .select('hero_image')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (!error && data?.hero_image) setHeroPhoto(data.hero_image)
      })
  }, [])

  const [aboutPhoto, setAboutPhoto] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    supabase
      .from('settings')
      .select('home_about_image')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (!error && data?.home_about_image) setAboutPhoto(data.home_about_image)
      })
  }, [])

  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  const nameOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const photoOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0])
  const photoRotate = useTransform(scrollYProgress, [0, 1], [0, -14])
  const photoScale = useTransform(scrollYProgress, [0, 1], [1, 0.82])
  const photoY = useTransform(scrollYProgress, [0, 1], [0, -60])
  const leftOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0])
  const leftX = useTransform(scrollYProgress, [0, 0.8], [0, -80])
  const rightOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0])
  const rightX = useTransform(scrollYProgress, [0, 0.8], [0, 80])
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 70])
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.15])

  // Ta photo reste affichée. Autour du curseur (environ 1 cm), la loupe montre la version voilée.
  // Clic maintenu (ou doigt posé) : la loupe s'ouvre sur toute la photo.
  const revealRef = useRef(null)
  const veilRef = useRef(null)
  function moveLens(e) {
    const el = revealRef.current
    const veil = veilRef.current
    if (!el || !veil) return
    const r = veil.getBoundingClientRect()
    const k = veil.offsetWidth / r.width || 1
    el.style.setProperty('--lx', `${(e.clientX - r.left) * k}px`)
    el.style.setProperty('--ly', `${(e.clientY - r.top) * k}px`)
  }
  function lens(state) {
    const el = revealRef.current
    if (!el) return
    el.classList.toggle('is-lens', state !== 'off')
    el.classList.toggle('is-open', state === 'open')
  }

  const NAME_PART_1 = 'Adja  Aïcha'
  const NAME_PART_2 = '  Diarra'
  const fullName = NAME_PART_1 + NAME_PART_2

  const nameContainer = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.035, delayChildren: 0.15 } },
  }
  const nameLetter = {
    hidden: { opacity: 0, y: 36 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
  }

  return (
    <main className="home-main">
      <div className="hero-v2-wrap" ref={heroRef}>
        <section className="hero-v2 hero-v2-sticky">
          <motion.div className="hero-bg-glow" style={{ y: glowY, scale: glowScale }} />
          <div className="hero-motifs" aria-hidden="true">
            <i className="motif-l" />
            <i className="motif-r" />
          </div>
          <motion.div className="hero-watermark-wrap" style={{ opacity: nameOpacity }}>
            <HeroWatermark />
          </motion.div>

          <motion.div
            className="hero-name"
            style={{ opacity: nameOpacity }}
            variants={nameContainer}
            initial="hidden"
            animate="visible"
          >
            {fullName.split('').map((char, i) => {
              const inPart2 = i >= NAME_PART_1.length
              return (
                <motion.span
                  key={i}
                  variants={nameLetter}
                  className={inPart2 ? 'hero-name-b' : 'hero-name-a'}
                  style={{ display: 'inline-block' }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              )
            })}
          </motion.div>

          <div className="hero-photo-wrap">
            <motion.div
              ref={revealRef}
              className="hero-reveal"
              style={{ opacity: photoOpacity, rotate: photoRotate, scale: photoScale, y: photoY }}
            >
              {heroPhoto ? (
                <div
                  className="hero-duo"
                  onPointerEnter={(e) => {
                    moveLens(e)
                    lens('on')
                  }}
                  onPointerMove={moveLens}
                  onPointerLeave={() => lens('off')}
                  onPointerDown={(e) => {
                    moveLens(e)
                    lens('open')
                  }}
                  onPointerUp={(e) => lens(e.pointerType === 'mouse' ? 'on' : 'off')}
                  onPointerCancel={() => lens('off')}
                >
                  <img src={heroPhoto} alt="Aïcha" className="hero-photo" draggable="false" />
                  <span className="hero-veil-wrap" aria-hidden="true">
                    <img ref={veilRef} src="/hero-voile.webp" alt="" className="hero-veiled" draggable="false" />
                  </span>
                </div>
              ) : (
                <span className="hero-photo-placeholder">
  
                </span>
              )}
            </motion.div>
          </div>

          <div className="hero-columns wrap">
            <motion.div className="hero-col left" style={{ opacity: leftOpacity, x: leftX }}>
              <span className="hero-label hl">
                <span className="hl-line"><span style={{ '--d': '1.05s' }}>Développeuse</span></span>
                <span className="hl-line hl-out"><span style={{ '--d': '1.18s' }}>full-stack</span></span>
              </span>
              <i className="hl-rule" aria-hidden="true" />
              <p className="script hl-fade">Des idées qui codent.</p>
            </motion.div>

            <motion.div className="hero-col right" style={{ opacity: rightOpacity, x: rightX }}>
              <span className="hero-label hl">
                <span className="hl-line"><span style={{ '--d': '1.18s' }}>Infographe</span></span>
              </span>
              <i className="hl-rule" aria-hidden="true" />
              <p className="script hl-fade">Des visuels qui parlent.</p>
            </motion.div>
          </div>
        </section>
      </div>

      <Marquee items={['Développement web', 'Infographie', 'Identité de marque', 'Direction artistique']} />

      <About photo={aboutPhoto} />

      {devFeatured.length > 0 && <DevRail projects={devFeatured} />}

      {designFeatured.length > 0 && <DesignBand items={designFeatured} />}

      <div className="hm-testi">
        <div className="dev-motifs is-ondes" aria-hidden="true">
          <i className="dm-r" />
          <i className="dm-l" />
        </div>
        <Testimonials />
      </div>

      <div className="cb-wrap">
        <ContactBand />
      </div>
    </main>
  )
}
