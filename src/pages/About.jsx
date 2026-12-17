import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from 'framer-motion'
import { SkillIcons } from '../components/SkillIcons'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'

// ---- Parcours (modifiable ici, dans le code), du plus ancien au plus récent.
const STEPS = [
  {
    id: 'college',
    period: 'Avant 2020',
    title: 'Collège Al-Fourqan, Bouaké',
    place: 'Établissement franco-arabe, BEPC',
    description:
      "J’ai effectué mon parcours au Collège Al-Fourqan, un établissement franco-arabe, où j’ai obtenu mon BEPC. J’y ai construit mes bases scolaires tout en suivant un enseignement en sciences arabes et en langue arabe, avant de poursuivre dans l’enseignement technique.",
  },
  {
    id: 'lycee',
    period: '2020-2023',
    title: 'Lycée Technique de Bouaké',
    place: 'Série F2, Électronique',
    description:
      "La série F2 est une formation technique orientée vers l'électronique : étude des circuits électriques et électroniques, des composants, des systèmes automatisés et des principes qui permettent de comprendre et de concevoir des dispositifs électroniques.",
    note:
      "Cette formation m'a permis de développer une première culture technique, ma capacité à analyser des systèmes et mon goût pour les technologies.",
  },
  {
    id: 'infographie',
    period: '2020-2026',
    title: 'Infographie',
    place: 'Apprentissage autodidacte',
    description:
      "L’infographie est un domaine que j’ai développé en autodidacte, principalement à travers des tutoriels, l’expérimentation et la réalisation de projets personnels. J’ai appris à utiliser différents outils de création graphique et à travailler sur des logos, affiches, flyers, visuels pour les réseaux sociaux et éléments d’identité visuelle.",
    note: 'Apprendre en faisant a toujours été ma manière de progresser : tester, créer, corriger et recommencer.',
  },
  {
    id: 'licence',
    period: '2023-2026',
    title: 'Licence en Sciences Informatiques',
    place: "Groupe ITA (Institut des Technologies d'Abidjan), annexe de Bouaké",
    description:
      "Formation orientée vers la conception et le développement de solutions informatiques : programmation, bases de données, développement web, algorithmique, systèmes d'information et gestion de projets informatiques.",
    note:
      "Mon parcours a commencé dans l'électronique avant d'évoluer naturellement vers les sciences informatiques et le développement de solutions numériques.",
  },
]

// Formations complémentaires (hors cursus principal)
const EXTRA_TRAININGS = [
  {
    tag: 'Certification',
    title: 'YouthJob',
    place: "Entrepreneuriat, soft skills, recherche d'emploi",
    description:
      "Certification axée sur des compétences professionnelles complémentaires : entrepreneuriat, communication, savoir-être professionnel, préparation à l'emploi et techniques de recherche d'opportunités.",
  },
  {
    tag: 'Apprentissage continu',
    title: 'Bootcamps et formations pratiques',
    place: 'Renforcement technique et professionnel',
    description:
      'En complément de mon parcours académique, je participe à différents bootcamps et formations pratiques pour renforcer mes compétences techniques et rester en apprentissage continu.',
  },
]

const LANGUAGES = [
  { name: 'Djoula', level: 'Langue maternelle', note: 'La langue de ma famille et de mes racines', ghost: 'Dj' },
  { name: 'Arabe', level: 'Intermédiaire avancé', note: 'La langue de mon enfance en Arabie saoudite', ghost: 'ع' },
  { name: 'Français', level: 'Intermédiaire avancé', note: 'La langue de mes études et de mon travail', ghost: 'Fr' },
]

const SKILLS = [
  {
    group: 'Développement',
    items: [
      { name: 'React', icon: 'react' },
      { name: 'JavaScript', icon: 'javascript' },
      { name: 'PHP', icon: 'php' },
      { name: 'Laravel', icon: 'laravel' },
      { name: 'Java', icon: 'java' },
    ],
  },
  {
    group: 'Données et services',
    items: [
      { name: 'MySQL', icon: 'mysql' },
      { name: 'Supabase', icon: 'supabase' },
    ],
  },
  {
    group: 'Design et infographie',
    items: [
      { name: 'Photoshop', icon: 'photoshop' },
      { name: 'Illustrator', icon: 'illustrator' },
      { name: 'Canva', icon: 'canva' },
      { name: 'CapCut', icon: 'capcut' },
    ],
  },
]

// ---------- Ouverture : grand titre, photo détourée, léger décalage au défilement ----------
function Opening({ photo }) {
  const ref = useRef(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const titleX = useTransform(p, [0, 1], ['0vw', '-12vw'])
  const titleOpacity = useTransform(p, [0, 0.8], [1, 0])
  const photoY = useTransform(p, [0, 1], ['0%', '18%'])

  return (
    <section className="pk-open" ref={ref}>
      <div className="design-motifs" aria-hidden="true">
        <i className="dm-r" />
        <i className="dm-l" />
      </div>
      <motion.div className="pk-open-text" style={{ x: titleX, opacity: titleOpacity }}>
        <h1 className="anton pk-title">
          <span>Mon</span>
          <span className="rose">parcours</span>
        </h1>
        <p>Je mêle logique du code et sens créatif pour concevoir des expériences numériques qui ont leur propre identité.</p>
      </motion.div>
      {photo && <motion.img src={photo} alt="Aïcha" className="pk-open-photo" style={{ y: photoY }} />}
    </section>
  )
}

// ---------- Formation : la scène reste fixée, une grande année à gauche, le récit à droite ----------
function Timeline() {
  const ref = useRef(null)
  const [index, setIndex] = useState(0)
  const reduce = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const bar = useTransform(p, [0, 1], [0, 1])
  useMotionValueEvent(p, 'change', (v) => {
    setIndex(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length * 0.999)))
  })

  const s = STEPS[index]
  const go = (i) => {
    const el = ref.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (span * (i + 0.5)) / STEPS.length, behavior: 'smooth' })
  }

  if (reduce) {
    return (
      <section className="pk-tl pk-tl-static">
        <h2 className="anton pk-h2">Formation</h2>
        {STEPS.map((st) => (
          <article key={st.id} className="pk-tl-static-item">
            <span className="pk-period">{st.period}</span>
            <h3>{st.title}</h3>
            <span className="pk-place">{st.place}</span>
            <p>{st.description}</p>
            {st.note && <p className="pk-note">{st.note}</p>}
          </article>
        ))}
      </section>
    )
  }

  return (
    <section className="pk-tl" ref={ref} style={{ height: `${STEPS.length * 100}vh` }}>
      <div className="pk-tl-stage">
        <div className="pk-tl-head">
          <h2 className="anton pk-h2">Formation</h2>
        </div>

        <div className="pk-tl-body">
          <div className="pk-tl-year" aria-hidden="true">
            <AnimatePresence mode="wait">
              <motion.span
                key={s.id}
                initial={{ y: '40%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-40%', opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                {(s.period.includes('-') ? s.period.split('-') : s.period.split(' ')).map((part, i) => (
                  <b key={i} className={i ? 'is-end' : ''}>
                    {part}
                  </b>
                ))}
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="pk-tl-text" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.article
                key={s.id}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -30, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3>{s.title}</h3>
                <span className="pk-place">{s.place}</span>
                <p>{s.description}</p>
                {s.note && <p className="pk-note">{s.note}</p>}
              </motion.article>
            </AnimatePresence>
          </div>
        </div>

        <div className="pk-tl-nav">
          <div className="pk-tl-rail" aria-hidden="true">
            <motion.span style={{ scaleX: bar }} />
          </div>
          <ol>
            {STEPS.map((st, i) => (
              <li key={st.id}>
                <button
                  type="button"
                  className={i === index ? 'is-on' : i < index ? 'is-past' : ''}
                  onClick={() => go(i)}
                  aria-label={`${st.period} : ${st.title}`}
                >
                  <i aria-hidden="true" />
                  <span>{st.period}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default function About() {
  const [photo, setPhoto] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    supabase
      .from('settings')
      .select('about_image')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (!error && data?.about_image) setPhoto(data.about_image)
      })
  }, [])

  return (
    <main className="pc-page pk">
      <Opening photo={photo} />

      <Timeline />

      {/* ---------- Formations complémentaires : grandes lignes ---------- */}
      <section className="pk-sec wrap">
        <div className="pk-sec-head">
          <h2 className="anton pk-h2">Formations complémentaires</h2>
          <p>Des apprentissages en plus du cursus, pour rester curieuse et toujours avancer.</p>
        </div>
        <div className="pk-rows">
          {EXTRA_TRAININGS.map((t) => (
            <article key={t.title} className="pk-row">
              <div className="pk-row-main">
                <span className="pk-row-tag">{t.tag}</span>
                <h3>{t.title}</h3>
              </div>
              <div className="pk-row-side">
                <span className="pk-place">{t.place}</span>
                <p>{t.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Langues parlées ---------- */}
      <section className="pk-sec wrap">
        <div className="pk-sec-head">
          <h2 className="anton pk-h2">Langues parlées</h2>
        </div>
        <div className="pk-langs">
          {LANGUAGES.map((l) => (
            <article key={l.name} className="pk-lang">
              <span className="pk-lang-ghost" aria-hidden="true">{l.ghost}</span>
              <h3>{l.name}</h3>
              <span className="pk-lang-level">{l.level}</span>
              <p>{l.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Compétences : une rangée par domaine ---------- */}
      <section className="pk-sec wrap">
        <div className="pk-sec-head">
          <h2 className="anton pk-h2">Compétences techniques</h2>
        </div>
        <div className="pk-stack">
          {SKILLS.map((sk) => (
            <div key={sk.group} className="pk-stack-row">
              <h3>{sk.group}</h3>
              <ul>
                {sk.items.map((item) => (
                  <li key={item.name}>
                    <span className="pk-chip-icon">{SkillIcons[item.icon]}</span>
                    {item.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Vers « Mon univers » ---------- */}
      <section className="pk-end">
        <span className="pk-end-giant" aria-hidden="true">
          Univers
        </span>
        <div className="pk-end-inner">
          <h2 className="anton">
            Derrière le code, <span className="rose">il y a Aïcha.</span>
          </h2>
          <Link to="/univers" className="univers-btn pk-end-btn">
            Découvrir mon univers
          </Link>
        </div>
      </section>
    </main>
  )
}
