import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from 'framer-motion'
import { useProjects } from '../lib/useProjects'
import ContactBand from '../components/ContactBand'

// Services proposés (modifiable ici, dans le code).
const SERVICES = [
  {
    key: 'dev',
    title: 'Développement web',
    tag: 'Sites & applications',
    short: 'Des solutions pensées pour vos besoins.',
    description:
      "Je conçois des sites et des applications web sur mesure, de l'interface à la base de données, pensés pour être clairs, rapides et faciles à utiliser.",
    points: ['Site vitrine ou portfolio', 'Application web (gestion, suivi, réservation…)', "Interface adaptée au mobile et à l'ordinateur", 'Mise en ligne et mises à jour'],
    tools: ['React', 'Laravel', 'PHP', 'Supabase'],
    to: '/projets',
    cta: 'Voir mes projets web',
  },
  {
    key: 'design',
    title: 'Infographie',
    tag: 'Visuels & supports',
    short: "Des visuels qui se comprennent d'un coup d'œil.",
    description:
      'Affiches, flyers, visuels pour les réseaux sociaux, supports imprimés : de quoi annoncer, vendre ou faire bonne impression.',
    points: ['Affiches et flyers', 'Visuels pour les réseaux sociaux', 'Cartes de visite et supports imprimés', 'Montage vidéo court'],
    tools: ['Photoshop', 'Illustrator', 'Canva', 'CapCut'],
    to: '/projets',
    cta: 'Voir mes créations',
  },
  {
    key: 'brand',
    title: 'Identité visuelle',
    tag: 'Logo & univers',
    short: 'Un logo, des couleurs et un style qui te ressemblent.',
    description:
      'Logo, palette de couleurs, typographies et déclinaisons : une image cohérente sur le web comme sur papier, de la carte de visite aux affiches.',
    points: ['Création de logo', 'Palette de couleurs et typographies', 'Charte graphique de base', "Déclinaisons web et impression"],
    tools: ['Illustrator', 'Photoshop', 'Canva'],
    to: '/projets',
    cta: "Voir l'identité Aid Muslima",
  },
  {
    key: 'support',
    title: 'Accompagnement numérique',
    tag: 'Conseil & mise en ligne',
    short: 'Un coup de main pour bien démarrer en ligne.',
    description:
      "Conseils, mise en ligne, prise en main : je t'aide à choisir les bons outils et à les utiliser sereinement, sans jargon.",
    points: ['Choix des bons outils', 'Mise en ligne de ton site ou de ta page', 'Prise en main et formation courte', 'Réponses à tes questions après la livraison'],
    tools: ['Conseil', 'Mise en ligne', 'Formation'],
    cta: 'Me contacter',
  },
]

const STEPS = [
  { title: 'On discute', tag: 'Un échange', text: "Tu m'expliques ton projet, tes envies et ton budget. J'écoute et je pose les bonnes questions." },
  { title: 'Je propose', tag: 'Une maquette', text: 'Je te présente une idée claire : maquette, style ou plan du site, avant de me lancer.' },
  { title: 'Je crée', tag: 'Le projet prend forme', text: "Je réalise le projet en te tenant au courant. Tu peux demander des ajustements en cours de route." },
  { title: 'Je livre', tag: 'Ton projet prêt', text: 'Tu reçois tes fichiers ou ton site en ligne, avec un petit accompagnement pour bien démarrer.' },
]

const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
// =====================================================================
// ⬇️ TES IMAGES : modifie-les ici
// Mets le chemin d'une image placée dans le dossier « public » (ex. '/affiches/gala.jpg')
// ou le lien complet d'une image en ligne. Laisse '' pour que le site choisisse tout seul
// parmi tes projets.
// =====================================================================
// Carte « Infographie » : 5 affiches (de gauche à droite, celle du milieu est devant)
const IMAGES_INFOGRAPHIE = [
  '', // tout à gauche
  '', // gauche
  '', // milieu
  '', // droite
  '', // tout à droite
]
// Si une case ci-dessus est vide, on prend l'affiche du projet dont le titre contient ce mot
const AFFICHES_PAR_TITRE = ['rentre', 'gala', 'tombola', 'pub', 'affiche jma']
// Carte « Identité visuelle » : le logo (médaillon rond) + jusqu'à 3 affiches derrière
const IMAGES_IDENTITE = {
  logo: '',
  affiches: ['', '', ''],
}

const imagesOf = (p) => (p.images && p.images.length ? p.images : p.image ? [p.image] : [])

// Illustration animée propre à chaque service (s'anime à l'ouverture de la carte)
function Illustration({ k, devImage, devVideo, designImages, brandImages, brandName }) {
  if (k === 'dev') {
    return (
      <div className="svi svi-dev">
        <div className="sv-term">
          <span>$ npm run build</span>
          <span className="ok">✓ Compilé</span>
          <span>$ git push</span>
          <span className="ok">✓ Site en ligne</span>
        </div>
        <div className="sv-browser">
          <div className="sv-browser-bar"><i /><i /><i /><span /></div>
          <div className="sv-browser-body">
            {devImage ? (
              <img src={devImage} alt="" />
            ) : devVideo ? (
              <video src={`${devVideo}#t=0.1`} muted playsInline preload="metadata" />
            ) : (
              <div className="sv-ui">
                <b className="sv-ui-hero" />
                <div className="sv-ui-row"><b /><b /><b /></div>
                <em /><em className="short" /><em />
              </div>
            )}
          </div>
        </div>
        <pre className="sv-code">
          <span className="l1">{'const idee = await creer()'}</span>
          <span className="l2">{'const site = coder(idee)'}</span>
          <span className="l3">{'await mettreEnLigne(site)'}</span>
          <span className="l4">{'return <Site {...site} />'}</span>
        </pre>
        <span className="svi-chip c1">{'</>'}</span>
        <span className="svi-chip c2">React</span>
        <span className="svi-chip c3">Laravel</span>
        <span className="svi-chip c4">Supabase</span>
      </div>
    )
  }
  if (k === 'design') {
    const imgs = designImages.slice(0, 5)
    return (
      <div className="svi svi-design">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`svi-poster p${i + 1}`}>
            {imgs[i] ? (
              <img src={imgs[i]} alt="" />
            ) : (
              <span className={`svi-poster-css v${(i % 3) + 1}`}><b>{['AFFICHE', 'FLYER', 'VISUEL', 'AFFICHE', 'FLYER'][i]}</b><i /><em /></span>
            )}
          </div>
        ))}
        <span className="svi-file f1">affiche-finale.psd</span>
        <span className="svi-file f2">flyer.ai</span>
        <span className="svi-file f3">post-reseaux.png</span>
      </div>
    )
  }
  if (k === 'brand') {
    const [logo, ...posters] = brandImages
    return (
      <div className="svi svi-brand">
        <div className="svi-logo">
          {logo ? <img src={logo} alt="" /> : <b>A</b>}
        </div>
        <div className="svi-brand-posters">
          {posters.slice(0, 3).map((src, i) => (
            <div key={src + i} className={`svi-bp bp${i + 1}`}><img src={src} alt="" /></div>
          ))}
        </div>
        <div className="svi-swatches"><i style={{ background: '#7a1f2b' }} /><i style={{ background: '#d4a24c' }} /><i style={{ background: '#f2a58e' }} /><i style={{ background: '#f7ece2' }} /></div>
        <span className="svi-specimen">Aa <em>{brandName || 'Logo · Couleurs · Typo'}</em></span>
      </div>
    )
  }
  return (
    <div className="svi svi-support">
      <div className="svi-check">
        <b>Ton plan de départ</b>
        <ul>
          <li style={{ '--d': '0.5s' }}><i /><span>Choisir les bons outils</span></li>
          <li style={{ '--d': '1.1s' }}><i /><span>Créer les comptes utiles</span></li>
          <li style={{ '--d': '1.7s' }}><i /><span>Mettre en ligne</span></li>
          <li style={{ '--d': '2.3s' }}><i /><span>Prendre en main</span></li>
          <li style={{ '--d': '2.9s' }}><i /><span>Suivi après la livraison</span></li>
        </ul>
      </div>
      <span className="svi-bubble b1">Par où commencer ?</span>
      <span className="svi-bubble b2">On y va ensemble</span>
      <span className="svi-bubble b3">Et si j'ai une question après ?</span>
      <span className="svi-bubble b4">Je reste disponible</span>
    </div>
  )
}

// ---------- Un service = une feuille plein écran ; la suivante vient se poser par-dessus ----------
function ServicePanel({ sv, i, count, progress, illus, goContact }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  // la feuille recule un peu quand la suivante la recouvre
  const from = i / (count - 1)
  const to = (i + 1) / (count - 1)
  const scale = useTransform(progress, [from, to], [1, i < count - 1 ? 0.92 : 1])
  const dim = useTransform(progress, [from, to], [0, i < count - 1 ? 0.55 : 0])

  // l'illustration s'anime quand la feuille est à l'écran
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { threshold: 0.45 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <article ref={ref} className={`sx-panel sv-item${visible ? ' is-open' : ''}`} style={{ zIndex: i + 1 }}>
      <motion.div className="sx-sheet" style={{ scale }}>
        <div className="sx-text">
          <span className="sx-tag">{sv.tag}</span>
          <h3>{sv.title}</h3>
          <p className="sx-lead">{sv.short}</p>
          <p className="sx-desc">{sv.description}</p>
          <ul className="sx-points">
            {sv.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          <div className="sx-foot">
            <div className="sx-tools">
              {sv.tools.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {sv.to ? (
              <Link to={sv.to} className="sx-link">
                {sv.cta}
              </Link>
            ) : (
              <button type="button" className="sx-link" onClick={goContact}>
                {sv.cta}
              </button>
            )}
          </div>
        </div>
        <div className="sx-visual" aria-hidden="true">
          <Illustration k={sv.key} {...illus} />
        </div>
        <motion.span className="sx-dim" style={{ opacity: dim }} aria-hidden="true" />
      </motion.div>
    </article>
  )
}

// ---------- Méthode : la scène reste fixée, chaque étape se remplit de couleur à son tour ----------
function Method() {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const [fill, setFill] = useState(() => STEPS.map(() => (reduce ? 1 : 0)))
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(p, 'change', (v) => {
    if (reduce) return
    const u = v * (STEPS.length + 0.3)
    setFill(STEPS.map((_, i) => Math.min(1, Math.max(0, u - i))))
  })
  const line = useTransform(p, [0, 1], [0, 1])

  return (
    <section className={`sx-method${reduce ? ' is-static' : ''}`} ref={ref}>
      <div className="sx-method-stage">
        <h2 className="anton sx-h2">Comment je travaille</h2>
        <div className="sx-rail" aria-hidden="true">
          <motion.span style={{ scaleX: line }} />
        </div>
        <ol className="sx-steps">
          {STEPS.map((st, i) => (
            <li key={st.title} className={fill[i] >= 1 ? 'is-done' : fill[i] > 0 ? 'is-on' : ''} style={{ '--f': fill[i] }}>
              <h3 className="sx-step-word">
                <span className="sx-step-out">{st.title}</span>
                <span className="sx-step-in" aria-hidden="true">
                  {st.title}
                </span>
              </h3>
              <span className="sx-step-tag">{st.tag}</span>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default function Services() {
  const { projects } = useProjects()
  const stackRef = useRef(null)
  // Comme sur la page Parcours : le grand titre glisse vers la gauche et s'efface quand on descend
  const openRef = useRef(null)
  const { scrollYProgress: openP } = useScroll({ target: openRef, offset: ['start start', 'end start'] })
  const titleX = useTransform(openP, [0, 1], ['0vw', '-12vw'])
  const titleOpacity = useTransform(openP, [0, 0.8], [1, 0])
  const { scrollYProgress: stackP } = useScroll({ target: stackRef, offset: ['start start', 'end end'] })

  const withImg = (p) => imagesOf(p).length > 0
  const devProject = projects.find((x) => x.category === 'dev' && withImg(x))
  const devImage = devProject ? imagesOf(devProject)[0] : ''
  // Si les projets de dev n'ont plus que leur vidéo, on montre sa première image (vidéo à l'arrêt)
  const devVideo = devImage ? '' : projects.find((x) => x.category === 'dev' && x.video)?.video || ''

  // Infographie : tes images (IMAGES_INFOGRAPHIE) sinon les affiches de tes projets
  const designProjects = projects.filter((x) => x.category === 'design' && withImg(x))
  const posters = designProjects.filter((x) => !/mariage|couple|logo|badge|carte|invitation|box|pack|diplome/.test(norm(x.title)))
  const used = new Set()
  const byTitle = AFFICHES_PAR_TITRE.map((w) => {
    const p = posters.find((x) => !used.has(x.id) && norm(x.title).includes(w))
    if (p) used.add(p.id)
    return p ? imagesOf(p)[0] : ''
  })
  const spare = posters.filter((x) => !used.has(x.id)).map((x) => imagesOf(x)[0])
  const designImages = [0, 1, 2, 3, 4].map((i) => IMAGES_INFOGRAPHIE[i] || byTitle[i] || spare.shift() || '')

  // Identité visuelle : tes images (IMAGES_IDENTITE) sinon les projets « Muslima » / « logo » / « identité »
  const brandProjects = projects.filter((x) => /muslima/.test(norm(x.title)) && withImg(x))
  const brandSource = brandProjects.length ? brandProjects : projects.filter((x) => /logo|identit/.test(norm(x.title)) && withImg(x))
  const autoBrand = brandSource.flatMap(imagesOf)
  const brandLogo = IMAGES_IDENTITE.logo || autoBrand[0] || ''
  const autoPosters = autoBrand.slice(1)
  const brandPosters = [0, 1, 2].map((i) => IMAGES_IDENTITE.affiches[i] || autoPosters[i] || '').filter(Boolean)
  const brandImages = [brandLogo, ...brandPosters]
  const brandName = brandProjects.length ? 'Aid Muslima' : ''
  const goContact = () => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  const illus = { devImage, devVideo, designImages, brandImages, brandName }

  // Un clic sur un service de l'ouverture amène directement à sa feuille
  const goTo = (i) => {
    const stack = stackRef.current
    if (!stack) return
    const wide = window.matchMedia('(min-width: 821px)').matches
    const panel = stack.querySelectorAll('.sx-panel')[i]
    const top = wide
      ? stack.getBoundingClientRect().top + window.scrollY + i * window.innerHeight
      : panel.getBoundingClientRect().top + window.scrollY - 70
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <main className="pc-page sv-page sx">
      {/* ---------- Ouverture ---------- */}
      <section className="sx-open" ref={openRef}>
        <div className="design-motifs" aria-hidden="true">
          <i className="dm-r" />
          <i className="dm-l" />
        </div>
        <motion.div className="sx-open-text" style={{ x: titleX, opacity: titleOpacity }}>
          <h1 className="anton sx-title">
            <span>Mes</span>
            <span className="rose">services</span>
          </h1>
          <p>
            Du site web à l'identité visuelle, je t'aide à présenter ton activité de façon claire, soignée et fidèle
            à ton image. Chaque projet est pensé sur mesure, avec une relation directe et honnête.
          </p>
        </motion.div>
        <ul className="sx-open-list" aria-label="Les services">
          {SERVICES.map((sv, i) => (
            <li key={sv.key} style={{ '--i': i }}>
              <button type="button" onClick={() => goTo(i)}>
                <span className="sx-ol-title">{sv.title}</span>
                <span className="sx-ol-tag">{sv.tag}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Les services, en feuilles qui se superposent ---------- */}
      <section className="sx-stack" ref={stackRef} aria-label="Détail des services">
        {SERVICES.map((sv, i) => (
          <ServicePanel key={sv.key} sv={sv} i={i} count={SERVICES.length} progress={stackP} illus={illus} goContact={goContact} />
        ))}
      </section>

      <Method />

      <div className="cb-wrap" id="contact">
        <ContactBand />
      </div>
    </main>
  )
}
