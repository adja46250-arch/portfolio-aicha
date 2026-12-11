import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'

const EMPTY_FORM = {
  id: null,
  title: '',
  category: 'dev',
  status: 'live',
  description: '',
  stack: '',
  link: '',
  github: '',
  problem: '',
  solution: '',
  result: '',
  why: '',
  utility: '',
  features: '',
  tech_choices: '',
  architecture: '',
  architecture_note: '',
  security: '',
  roadmap: '',
  image: '',
  images: [],
  video: '',
}

// Nom du bucket Supabase Storage à créer une fois dans le dashboard
// (Storage > New bucket > "project-images", coché "Public bucket").
const IMAGE_BUCKET = 'project-images'

// N'accepte que les vrais liens https (refuse javascript:, data:, etc.)
const safeUrl = (v) => {
  const t = (v || '').trim()
  if (!t) return ''
  try {
    return new URL(t).protocol === 'https:' ? t : ''
  } catch {
    return ''
  }
}

// Vidéos de présentation des projets : bucket séparé, créé par le fichier projects-video.sql
// (types acceptés et taille max vérifiés aussi côté Supabase, pas seulement ici).
const VIDEO_BUCKET = 'project-videos'
const VIDEO_TYPES = ['video/mp4', 'video/webm']
const VIDEO_MAX_MO = 50

// Fiche projet détaillée (étude de cas), affichée dans la page /projets/:id.
// Dans l'ordre d'apparition sur la page. kind : 'text' = paragraphes, 'pairs' = titre + explication, 'single' = une phrase par ligne.
const CASE_FIELDS = [
  { k: 'why', kind: 'text', label: 'Pourquoi ce projet ?', ph: "Le contexte : un cas concret d'entreprise, puis d'association…" },
  { k: 'utility', kind: 'text', label: 'À quoi ça sert, concrètement ?', ph: "Ce que ça change pour la personne qui l'utilise." },
  { k: 'features', kind: 'pairs', label: 'Fonctionnalités clés et comment elles marchent', titleLabel: 'Fonctionnalité (ex. Tableau kanban)', textLabel: 'Explication (ex. Les tâches sont des cartes…)', add: '+ Ajouter une fonctionnalité' },
  { k: 'tech_choices', kind: 'pairs', label: 'Choix techniques', titleLabel: 'Technologie (ex. Supabase)', textLabel: 'Pourquoi ce choix', add: '+ Ajouter un choix' },
  { k: 'architecture', kind: 'pairs', label: "Schéma d'architecture", hint: "Chaque bloc devient une case du schéma, reliée à la suivante par une flèche. Mets-les dans l'ordre.", titleLabel: 'Bloc (ex. Navigateur)', textLabel: 'Détail court (ex. Pages HTML et JavaScript)', add: '+ Ajouter un bloc', flow: true },
  { k: 'architecture_note', kind: 'text', label: "Explication de l'architecture", ph: 'Explique le schéma en mots simples (ex. ce qu\'est Supabase, « sans serveur »).' },
  { k: 'security', kind: 'text', label: 'Sécurité', ph: 'Un court paragraphe.' },
  { k: 'roadmap', kind: 'single', label: 'Prochaines étapes', titleLabel: 'Étape', add: '+ Ajouter une étape' },
]

const parseRows = (value, kind) =>
  (value || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      if (kind === 'single') return { title: l, text: '' }
      const i = l.indexOf('|')
      return i === -1 ? { title: l, text: '' } : { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() }
    })

const oneLine = (t) => (t || '').replace(/\s*\n\s*/g, ' ').trim()
const serializeRows = (rows, kind) =>
  rows
    .filter((r) => r.title.trim() || r.text.trim())
    .map((r) => {
      const title = oneLine(r.title).replace(/\|/g, '/')
      return kind === 'single' || !oneLine(r.text) ? title : `${title} | ${oneLine(r.text)}`
    })
    .join('\n')

// Liste éditable : une ligne = un élément (titre + explication). Le format enregistré reste « Titre | texte ».
function ListEditor({ def, value, onChange }) {
  const kind = def.kind
  const [rows, setRows] = useState(() => parseRows(value, kind))
  const [bulk, setBulk] = useState('')

  // Si la valeur change de l'extérieur (autre projet chargé, formulaire vidé), on recharge les lignes
  useEffect(() => {
    if (value !== serializeRows(rows, kind)) setRows(parseRows(value, kind))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const commit = (next) => {
    setRows(next)
    onChange(serializeRows(next, kind))
  }
  const patch = (i, key, v) => commit(rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)))
  const move = (i, d) => {
    const j = i + d
    if (j < 0 || j >= rows.length) return
    const next = [...rows]
    ;[next[i], next[j]] = [next[j], next[i]]
    commit(next)
  }
  const named = rows.filter((r) => r.title.trim())

  return (
    <div className="le">
      {def.hint && <p className="le-hint">{def.hint}</p>}
      {rows.map((r, i) => (
        <div className="le-row" key={i}>
          <span className="le-num">{i + 1}</span>
          <div className="le-inputs">
            <input value={r.title} placeholder={def.titleLabel} onChange={(e) => patch(i, 'title', e.target.value)} />
            {kind === 'pairs' && (
              <textarea value={r.text} placeholder={def.textLabel} rows={2} onChange={(e) => patch(i, 'text', e.target.value)} />
            )}
          </div>
          <div className="le-tools">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Descendre">↓</button>
            <button type="button" onClick={() => commit(rows.filter((_, j) => j !== i))} aria-label="Supprimer">×</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-line le-add" onClick={() => commit([...rows, { title: '', text: '' }])}>
        {def.add}
      </button>

      {def.flow && named.length > 0 && (
        <p className="le-flow">
          Aperçu : {named.map((r) => r.title.trim()).join('  →  ')}
        </p>
      )}

      <details className="le-bulk">
        <summary>Coller plusieurs lignes d'un coup</summary>
        <p className="le-hint">
          {kind === 'pairs' ? 'Une ligne par élément, au format : Titre | explication.' : 'Une ligne par élément.'}
        </p>
        <textarea value={bulk} rows={5} onChange={(e) => setBulk(e.target.value)} />
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            if (!bulk.trim()) return
            commit(parseRows(bulk, kind))
            setBulk('')
          }}
        >
          Remplir la liste (remplace les lignes actuelles)
        </button>
      </details>
    </div>
  )
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [failCount, setFailCount] = useState(0)
  const [lockUntil, setLockUntil] = useState(0)

  const [projects, setProjects] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [testiForm, setTestiForm] = useState({
    name: '',
    role: '',
    title: '',
    rating: 5,
    message: '',
  })
  const [testiError, setTestiError] = useState('')
  const [tab, setTab] = useState('projects')
  const [filter, setFilter] = useState('all')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [galleryUrlInput, setGalleryUrlInput] = useState('')
  const [savingError, setSavingError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [videoUploading, setVideoUploading] = useState(false)
  const [videoError, setVideoError] = useState('')

  const [heroImage, setHeroImage] = useState('')
  const [heroUploading, setHeroUploading] = useState(false)
  const [heroError, setHeroError] = useState('')

  const [aboutImage, setAboutImage] = useState('')
  const [aboutUploading, setAboutUploading] = useState(false)
  const [aboutError, setAboutError] = useState('')

  const [homeAboutImage, setHomeAboutImage] = useState('')
  const [homeAboutUploading, setHomeAboutUploading] = useState(false)
  const [homeAboutError, setHomeAboutError] = useState('')

  // La page admin ne doit pas apparaître dans Google
  useEffect(() => {
    const m = document.createElement('meta')
    m.name = 'robots'
    m.content = 'noindex, nofollow'
    document.head.appendChild(m)
    return () => m.remove()
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCheckingSession(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCheckingSession(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      loadProjects()
      loadTestimonials()
      loadHeroImage()
      loadAboutImage()
      loadHomeAboutImage()
    }
  }, [session])

  async function loadHomeAboutImage() {
    const { data, error } = await supabase
      .from('settings')
      .select('home_about_image')
      .eq('id', 1)
      .single()
    if (!error) setHomeAboutImage(data?.home_about_image || '')
  }

  async function loadAboutImage() {
    const { data, error } = await supabase
      .from('settings')
      .select('about_image')
      .eq('id', 1)
      .single()
    if (!error) setAboutImage(data?.about_image || '')
  }

  async function loadHeroImage() {
    const { data, error } = await supabase
      .from('settings')
      .select('hero_image')
      .eq('id', 1)
      .single()
    if (!error) setHeroImage(data?.hero_image || '')
  }

  async function loadProjects() {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: true })
    if (!error) setProjects(data || [])
  }

  async function loadTestimonials() {
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setTestimonials(data || [])
  }

  async function setTestimonialApproved(id, approved) {
    const { error } = await supabase.from('testimonials').update({ approved }).eq('id', id)
    if (!error) loadTestimonials()
  }

  async function deleteTestimonial(id) {
    if (!confirm('Supprimer ce témoignage ?')) return
    const { error } = await supabase.from('testimonials').delete().eq('id', id)
    if (!error) loadTestimonials()
  }

  async function addTestimonial(e) {
    e.preventDefault()
    setTestiError('')
    const { error } = await supabase.from('testimonials').insert({
      name: testiForm.name.trim(),
      role: testiForm.role.trim() || null,
      title: testiForm.title.trim() || null,
      rating: testiForm.rating,
      message: testiForm.message.trim(),
      approved: true,
    })
    if (error) {
      setTestiError(error.message)
      return
    }
    setTestiForm({ name: '', role: '', title: '', rating: 5, message: '' })
    loadTestimonials()
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    // Petite pause après plusieurs échecs (la vraie limite d'essais est côté Supabase > Rate Limits)
    const wait = Math.ceil((lockUntil - Date.now()) / 1000)
    if (wait > 0) {
      setLoginError(`Trop d'essais. Réessaie dans ${wait} s.`)
      return
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: loginForm.email.trim(),
      password: loginForm.password,
    })
    if (error) {
      const fails = failCount + 1
      setFailCount(fails)
      if (fails >= 5) setLockUntil(Date.now() + Math.min(300, 30 * 2 ** (fails - 5)) * 1000)
      // Message volontairement vague : on ne dit pas si c'est l'e-mail ou le mot de passe qui est faux
      setLoginError(/rate|too many/i.test(error.message) ? "Trop d'essais. Réessaie un peu plus tard." : 'E-mail ou mot de passe incorrect.')
      setLoginForm((f) => ({ ...f, password: '' }))
      return
    }
    setFailCount(0)
    setLockUntil(0)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  function editProject(p) {
    setForm({
      id: p.id,
      title: p.title || '',
      category: p.category || 'dev',
      status: p.status || 'live',
      description: p.description || '',
      stack: (p.stack || []).join(', '),
      link: p.link || '',
      github: p.github || '',
      problem: p.problem || '',
      solution: p.solution || '',
      result: p.result || '',
      why: p.why || '',
      utility: p.utility || '',
      features: p.features || '',
      tech_choices: p.tech_choices || '',
      architecture: p.architecture || '',
      architecture_note: p.architecture_note || '',
      security: p.security || '',
      roadmap: p.roadmap || '',
      image: p.image || '',
      images: p.images && p.images.length > 0 ? p.images : p.image ? [p.image] : [],
      video: p.video || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setUploadError('')

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-')
    const path = `${Date.now()}-${safeName}`

    const { error: uploadErr } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setUploadError(
        uploadErr.message.includes('Bucket not found')
          ? `Le bucket "${IMAGE_BUCKET}" n'existe pas encore : crée-le dans Supabase (Storage > New bucket, coché "Public").`
          : uploadErr.message
      )
      setUploading(false)
      e.target.value = ''
      return
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
    setForm((f) => ({ ...f, image: data.publicUrl }))
    setUploading(false)
    e.target.value = ''
  }

  async function handleGalleryUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setUploadError('')

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-')
    const path = `${Date.now()}-${safeName}`

    const { error: uploadErr } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setUploadError(
        uploadErr.message.includes('Bucket not found')
          ? `Le bucket "${IMAGE_BUCKET}" n'existe pas encore : crée-le dans Supabase (Storage > New bucket, coché "Public").`
          : uploadErr.message
      )
      setUploading(false)
      e.target.value = ''
      return
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
    setForm((f) => ({ ...f, images: [...f.images, data.publicUrl] }))
    setUploading(false)
    e.target.value = ''
  }

  function addGalleryUrl() {
    const url = galleryUrlInput.trim()
    if (!url) return
    setForm((f) => ({ ...f, images: [...f.images, url] }))
    setGalleryUrlInput('')
  }

  async function handleVideoUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setVideoError('')
    if (!VIDEO_TYPES.includes(file.type)) {
      setVideoError('Seules les vidéos MP4 ou WebM sont acceptées.')
      return
    }
    if (file.size > VIDEO_MAX_MO * 1024 * 1024) {
      setVideoError(`La vidéo dépasse ${VIDEO_MAX_MO} Mo. Compresse-la (HandBrake par exemple) puis réessaie.`)
      return
    }

    setVideoUploading(true)
    const ext = file.type === 'video/webm' ? 'webm' : 'mp4'
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9\-_]/g, '-').slice(0, 60)
    const path = `${Date.now()}-${base}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from(VIDEO_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type })

    if (uploadErr) {
      setVideoError(
        /bucket not found/i.test(uploadErr.message)
          ? `Le bucket "${VIDEO_BUCKET}" n'existe pas encore : exécute le fichier projects-video.sql dans Supabase (SQL Editor).`
          : uploadErr.message,
      )
      setVideoUploading(false)
      return
    }

    const { data } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(path)
    setForm((f) => ({ ...f, video: data.publicUrl }))
    setVideoUploading(false)
  }

  function removeGalleryImage(index) {
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== index) }))
  }

  async function handleHeroUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setHeroUploading(true)
    setHeroError('')

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-')
    const path = `hero-${Date.now()}-${safeName}`

    const { error: uploadErr } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setHeroError(
        uploadErr.message.includes('Bucket not found')
          ? `Le bucket "${IMAGE_BUCKET}" n'existe pas encore : crée-le dans Supabase (Storage > New bucket, coché "Public").`
          : uploadErr.message
      )
      setHeroUploading(false)
      e.target.value = ''
      return
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)

    const { error: saveErr } = await supabase
      .from('settings')
      .upsert({ id: 1, hero_image: data.publicUrl })

    if (saveErr) {
      setHeroError(saveErr.message)
      setHeroUploading(false)
      e.target.value = ''
      return
    }

    setHeroImage(data.publicUrl)
    setHeroUploading(false)
    e.target.value = ''
  }

  async function handleAboutUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setAboutUploading(true)
    setAboutError('')

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-')
    const path = `about-${Date.now()}-${safeName}`

    const { error: uploadErr } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setAboutError(
        uploadErr.message.includes('Bucket not found')
          ? `Le bucket "${IMAGE_BUCKET}" n'existe pas encore : crée-le dans Supabase (Storage > New bucket, coché "Public").`
          : uploadErr.message
      )
      setAboutUploading(false)
      e.target.value = ''
      return
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)

    const { error: saveErr } = await supabase
      .from('settings')
      .upsert({ id: 1, about_image: data.publicUrl })

    if (saveErr) {
      setAboutError(saveErr.message)
      setAboutUploading(false)
      e.target.value = ''
      return
    }

    setAboutImage(data.publicUrl)
    setAboutUploading(false)
    e.target.value = ''
  }

  async function handleHomeAboutUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setHomeAboutUploading(true)
    setHomeAboutError('')

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-')
    const path = `home-about-${Date.now()}-${safeName}`

    const { error: uploadErr } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setHomeAboutError(
        uploadErr.message.includes('Bucket not found')
          ? `Le bucket "${IMAGE_BUCKET}" n'existe pas encore : crée-le dans Supabase (Storage > New bucket, coché "Public").`
          : uploadErr.message
      )
      setHomeAboutUploading(false)
      e.target.value = ''
      return
    }

    const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)

    const { error: saveErr } = await supabase
      .from('settings')
      .upsert({ id: 1, home_about_image: data.publicUrl })

    if (saveErr) {
      setHomeAboutError(saveErr.message)
      setHomeAboutUploading(false)
      e.target.value = ''
      return
    }

    setHomeAboutImage(data.publicUrl)
    setHomeAboutUploading(false)
    e.target.value = ''
  }

  async function handleSave(e) {
    e.preventDefault()
    setSavingError('')

    const isDev = form.category === 'dev'
    for (const [label, v] of [['Lien du site', form.link], ['Lien GitHub', form.github], ['Vidéo', form.video]]) {
      if (isDev && v.trim() && !safeUrl(v)) {
        setSavingError(`${label} : le lien doit commencer par https://`)
        return
      }
    }
    const payload = {
      title: form.title,
      category: form.category,
      status: isDev ? form.status : 'live',
      description: isDev ? form.description : '',
      stack: isDev
        ? form.stack
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      link: isDev ? safeUrl(form.link) : '',
      github: isDev ? safeUrl(form.github) : '',
      problem: isDev ? form.problem : '',
      solution: isDev ? form.solution : '',
      result: isDev ? form.result : '',
      why: isDev ? form.why : '',
      utility: isDev ? form.utility : '',
      features: isDev ? form.features : '',
      tech_choices: isDev ? form.tech_choices : '',
      architecture: isDev ? form.architecture : '',
      architecture_note: isDev ? form.architecture_note : '',
      security: isDev ? form.security : '',
      roadmap: isDev ? form.roadmap : '',
      // Avec une vidéo, les captures ne servent plus : le projet n'en garde aucune
      image: isDev ? (safeUrl(form.video) ? '' : form.images[0] || '') : form.image,
      images: isDev && !safeUrl(form.video) ? form.images : [],
      video: isDev ? safeUrl(form.video) : '',
    }

    // La colonne « video » n'est envoyée que si elle sert (vidéo ajoutée ou retirée).
    // Comme ça, les affiches s'enregistrent même si projects-video.sql n'a pas encore été lancé.
    const hadVideo = form.id && projects.find((x) => x.id === form.id)?.video
    if (!payload.video && !hadVideo) delete payload.video

    const query = form.id
      ? supabase.from('projects').update(payload).eq('id', form.id)
      : supabase.from('projects').insert(payload)

    const { error } = await query
    if (error) {
      setSavingError(
        /column|schema cache/i.test(error.message)
          ? "Il manque des colonnes dans Supabase : exécute le fichier projects-detail.sql, et projects-video.sql pour la vidéo (Supabase > SQL Editor). Détail : " +
              error.message
          : error.message,
      )
      return
    }
    // Vidéo ajoutée : on efface aussi les fichiers des captures dans Supabase pour libérer de la place
    let cleaned = ''
    if (isDev && payload.video && form.images.length) {
      const marker = `/object/public/${IMAGE_BUCKET}/`
      const paths = form.images
        .filter((u) => u.includes(marker))
        .map((u) => decodeURIComponent(u.split(marker)[1].split('?')[0]))
      if (paths.length) {
        const { error: rmErr } = await supabase.storage.from(IMAGE_BUCKET).remove(paths)
        cleaned = rmErr ? ' (captures retirées du projet, mais pas effacées du stockage)' : ', captures supprimées'
      }
    }
    setForm(EMPTY_FORM)
    setGalleryUrlInput('')
    loadProjects()
    flash((form.id ? 'Projet mis à jour' : 'Projet ajouté') + cleaned + ' ✓')
  }

  function flash(text) {
    setNotice(text)
    setTimeout(() => setNotice(''), 3000)
  }

  async function handleDelete(id) {
    if (!confirm('Supprimer ce projet ?')) return
    const { error } = await supabase.from('projects').delete().eq('id', id)
    if (!error) loadProjects()
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-shell wrap adm">
        <p>
          Supabase n'est pas encore configuré : remplis <code>.env</code> à partir de{' '}
          <code>.env.example</code> pour activer l'admin.
        </p>
      </main>
    )
  }

  if (checkingSession) {
    return (
      <main className="admin-shell wrap adm">
        <p>Chargement…</p>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="admin-shell wrap adm adm-login-page">
        <div className="adm-login-side" aria-hidden="true">
          <span className="anton">Espace</span>
          <span className="anton adm-out">admin</span>
        </div>
        <form className="admin-login" onSubmit={handleLogin}>
          <h1 className="anton">Connexion</h1>
          <p className="adm-login-hint">
            Réservé à Aïcha pour gérer les projets, les témoignages et les photos du site.
          </p>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={loginForm.email}
              onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
          <button type="submit" className="btn btn-solid">
            Se connecter
          </button>
          {loginError && <p className="form-status error">{loginError}</p>}
        </form>
      </main>
    )
  }

  const devCount = projects.filter((p) => p.category === 'dev').length
  const designCount = projects.filter((p) => p.category === 'design').length
  const liveCount = projects.filter((p) => p.category === 'dev' && p.status === 'live').length
  const wipCount = projects.filter((p) => p.category === 'dev' && p.status === 'wip').length
  const pendingCount = testimonials.filter((t) => !t.approved).length
  const shownProjects = projects.filter((p) => filter === 'all' || p.category === filter)
  const isDev = form.category === 'dev'

  function formatDate(d) {
    return d
      ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
      : ''
  }

  return (
    <main className="admin-shell wrap adm">
      <header className="admin-head">
        <h1 className="anton">Tableau de bord</h1>
        <div className="adm-head-actions">
          <a className="btn btn-line" href="/" target="_blank" rel="noopener noreferrer">
            Voir le site
          </a>
          <button className="btn btn-line" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      </header>

      <div className="admin-stats">
        <div className="admin-stat">
          <strong>{projects.length}</strong>
          <span>Projets</span>
          <small>
            {devCount} web, {designCount} infographie
          </small>
        </div>
        <div className="admin-stat">
          <strong>{liveCount}</strong>
          <span>Sites en ligne</span>
          <small>{wipCount} en cours</small>
        </div>
        <div className={`admin-stat${pendingCount > 0 ? ' alert' : ''}`}>
          <strong>{pendingCount}</strong>
          <span>Avis à valider</span>
          <small>{testimonials.length - pendingCount} publiés</small>
        </div>
      </div>

      <nav className="admin-tabs">
        {[
          ['projects', 'Projets'],
          ['testimonials', 'Témoignages'],
          ['parcours', 'Parcours'],
          ['settings', 'Réglages'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? 'active' : ''}
            onClick={() => setTab(key)}
          >
            {label}
            {key === 'testimonials' && pendingCount > 0 && (
              <span className="admin-badge">{pendingCount}</span>
            )}
          </button>
        ))}
      </nav>

      {notice && <div className="admin-toast">{notice}</div>}

      {tab === 'projects' && (
        <>
          <form className="admin-card" onSubmit={handleSave}>
            <div className="admin-card-head">
              <h2>{form.id ? 'Modifier le projet' : 'Nouveau projet'}</h2>
              <div className="admin-segment" role="tablist">
                <button
                  type="button"
                  className={isDev ? 'active' : ''}
                  onClick={() => setForm((f) => ({ ...f, category: 'dev' }))}
                >
                  Développement
                </button>
                <button
                  type="button"
                  className={!isDev ? 'active' : ''}
                  onClick={() => setForm((f) => ({ ...f, category: 'design' }))}
                >
                  Infographie
                </button>
              </div>
            </div>

            <div className="admin-fields">
              <div className="field full">
                <label>Titre</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>

              {isDev ? (
                <>
                  <div className="field">
                    <label>Statut</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    >
                      <option value="live">En ligne</option>
                      <option value="wip">En cours</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Lien du site (optionnel)</label>
                    <input
                      value={form.link}
                      placeholder="https://..."
                      onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label>Lien GitHub (optionnel)</label>
                    <input
                      value={form.github}
                      placeholder="https://github.com/..."
                      onChange={(e) => setForm((f) => ({ ...f, github: e.target.value }))}
                    />
                  </div>
                  <div className="field full">
                    <label>Description</label>
                    <textarea
                      required
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    />
                  </div>
                  <div className="field full">
                    <label>Technologies (séparées par des virgules)</label>
                    <input
                      value={form.stack}
                      onChange={(e) => setForm((f) => ({ ...f, stack: e.target.value }))}
                      placeholder="React, Supabase, Tailwind"
                    />
                  </div>

                  <div className="field full">
                    <label>Le problème (page détail, optionnel)</label>
                    <textarea
                      value={form.problem}
                      placeholder="Quel besoin ou quelle difficulté ce projet devait résoudre ?"
                      onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))}
                    />
                  </div>
                  <div className="field full">
                    <label>La solution (page détail, optionnel)</label>
                    <textarea
                      value={form.solution}
                      placeholder="Comment tu l'as résolu : choix techniques, fonctionnalités clés…"
                      onChange={(e) => setForm((f) => ({ ...f, solution: e.target.value }))}
                    />
                  </div>
                  <div className="field full">
                    <label>Le résultat (page détail, optionnel)</label>
                    <textarea
                      value={form.result}
                      placeholder="Ce que le projet a apporté, ce que tu as appris, ce qui reste à faire…"
                      onChange={(e) => setForm((f) => ({ ...f, result: e.target.value }))}
                    />
                  </div>

                  <div className="field full case-fields-title">
                    <h3>Fiche détaillée du projet</h3>
                    <p>Tout est optionnel : seules les parties remplies apparaissent sur la page du projet. Les champs sont dans l'ordre d'affichage.</p>
                  </div>

                  {CASE_FIELDS.map((def) => (
                    <div className="field full" key={def.k}>
                      <label>{def.label}</label>
                      {def.kind === 'text' ? (
                        <>
                          <textarea
                            value={form[def.k]}
                            placeholder={def.ph}
                            rows={def.k === 'security' ? 4 : 6}
                            onChange={(e) => setForm((f) => ({ ...f, [def.k]: e.target.value }))}
                          />
                          <small className="le-hint">Pour séparer deux paragraphes, laisse une ligne vide.</small>
                        </>
                      ) : (
                        <ListEditor
                          def={def}
                          value={form[def.k]}
                          onChange={(v) => setForm((f) => ({ ...f, [def.k]: v }))}
                        />
                      )}
                    </div>
                  ))}

                  <div className="field full">
                    <label>Captures d'écran du site</label>
                    {safeUrl(form.video) && (
                      <p className="admin-warn">
                        Ce projet a une vidéo : à l'enregistrement, les captures ci-dessous seront supprimées
                        (du projet et du stockage Supabase). La vidéo sert de présentation complète.
                      </p>
                    )}
                    <div className="admin-thumbs">
                      {form.images.map((src, i) => (
                        <div key={src + i} className="admin-thumb">
                          <img src={src} alt="" />
                          {i === 0 && <span className="admin-thumb-tag">Principale</span>}
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(i)}
                            aria-label="Retirer cette image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <label className={`admin-upload${uploading ? ' busy' : ''}`}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleGalleryUpload}
                          disabled={uploading}
                          hidden
                        />
                        <span>{uploading ? 'Envoi…' : '+ Ajouter'}</span>
                      </label>
                    </div>
                    {uploadError && <p className="form-status error">{uploadError}</p>}
                    <div className="admin-inline">
                      <input
                        value={galleryUrlInput}
                        onChange={(e) => setGalleryUrlInput(e.target.value)}
                        placeholder="Ou colle l'URL d'une image"
                      />
                      <button type="button" className="btn btn-line" onClick={addGalleryUrl}>
                        Ajouter
                      </button>
                    </div>
                    {form.images.length > 1 && (
                      <p className="form-status">
                        La première s'affiche par défaut, les suivantes défilent au survol.
                      </p>
                    )}
                  </div>

                  <div className="field full">
                    <label>Vidéo de présentation (optionnel)</label>
                    <small className="le-hint">
                      Si tu ajoutes une vidéo, elle remplace les captures sur le site : elle se lance toute seule, sans
                      le son, et un bouton permet de l'activer sur la page du projet. MP4 ou WebM, {VIDEO_MAX_MO} Mo
                      maximum. Les captures servent d'image d'attente pendant le chargement.
                    </small>
                    {form.video && (
                      <div className="admin-video">
                        <video src={form.video} poster={form.images[0] || undefined} controls muted playsInline preload="metadata" />
                        <button type="button" className="btn btn-line danger" onClick={() => setForm((f) => ({ ...f, video: '' }))}>
                          Retirer la vidéo
                        </button>
                      </div>
                    )}
                    <div className="admin-thumbs">
                      <label className={`admin-upload${videoUploading ? ' busy' : ''}`}>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          onChange={handleVideoUpload}
                          disabled={videoUploading}
                          hidden
                        />
                        <span>{videoUploading ? 'Envoi…' : form.video ? 'Remplacer la vidéo' : '+ Ajouter une vidéo'}</span>
                      </label>
                    </div>
                    {videoError && <p className="form-status error">{videoError}</p>}
                    <div className="admin-inline">
                      <input
                        value={form.video}
                        onChange={(e) => setForm((f) => ({ ...f, video: e.target.value }))}
                        placeholder="Ou colle le lien https d'une vidéo .mp4 ou .webm"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="field full">
                  <label>Image de l'affiche</label>
                  <div className="admin-thumbs">
                    {form.image && (
                      <div className="admin-thumb big">
                        <img src={form.image} alt="Aperçu" />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, image: '' }))}
                          aria-label="Retirer l'image"
                        >
                          ×
                        </button>
                      </div>
                    )}
                    <label className={`admin-upload${uploading ? ' busy' : ''}`}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        hidden
                      />
                      <span>{uploading ? 'Envoi…' : form.image ? 'Remplacer' : '+ Ajouter'}</span>
                    </label>
                  </div>
                  {uploadError && <p className="form-status error">{uploadError}</p>}
                  <div className="admin-inline">
                    <input
                      value={form.image}
                      onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                      placeholder="Ou colle l'URL d'une image"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="admin-actions">
              <button type="submit" className="btn btn-solid" disabled={uploading || videoUploading}>
                {form.id ? 'Mettre à jour' : 'Ajouter le projet'}
              </button>
              {form.id && (
                <button
                  type="button"
                  className="btn btn-line"
                  onClick={() => {
                    setForm(EMPTY_FORM)
                    setGalleryUrlInput('')
                  }}
                >
                  Annuler
                </button>
              )}
              {savingError && <p className="form-status error">{savingError}</p>}
            </div>
          </form>

          <div className="admin-list-head">
            <h2>Mes projets</h2>
            <div className="admin-chips">
              {[
                ['all', `Tous (${projects.length})`],
                ['dev', `Développement (${devCount})`],
                ['design', `Infographie (${designCount})`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={filter === key ? 'active' : ''}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {shownProjects.length === 0 ? (
            <p className="admin-empty">Aucun projet dans cette catégorie pour l'instant.</p>
          ) : (
            <div className="admin-grid">
              {shownProjects.map((p) => {
                const thumb = (p.images && p.images[0]) || p.image
                return (
                  <article key={p.id} className="admin-project">
                    <div className="admin-project-thumb">
                      {p.video ? (
                        <video src={p.video} muted playsInline preload="metadata" />
                      ) : thumb ? (
                        <img src={thumb} alt="" />
                      ) : (
                        <span>Pas d'image</span>
                      )}
                      {p.video && <span className="admin-count">Vidéo</span>}
                      {p.images && p.images.length > 1 && (
                        <span className="admin-count">{p.images.length} images</span>
                      )}
                    </div>
                    <div className="admin-project-body">
                      <div className="admin-project-tags">
                        <span className="admin-tag">
                          {p.category === 'dev' ? 'Développement' : 'Infographie'}
                        </span>
                        {p.category === 'dev' && (
                          <span className={`admin-tag ${p.status}`}>
                            {p.status === 'live' ? 'En ligne' : 'En cours'}
                          </span>
                        )}
                      </div>
                      <h3>{p.title}</h3>
                      {p.description && <p>{p.description}</p>}
                      {p.stack && p.stack.length > 0 && (
                        <div className="admin-stack">
                          {p.stack.map((s) => (
                            <span key={s}>{s}</span>
                          ))}
                        </div>
                      )}
                      <div className="admin-project-actions">
                        <button className="btn btn-line" onClick={() => editProject(p)}>
                          Modifier
                        </button>
                        <button className="btn btn-line danger" onClick={() => handleDelete(p.id)}>
                          Supprimer
                        </button>
                        {p.link && (
                          <a className="admin-link" href={p.link} target="_blank" rel="noreferrer">
                            Voir le site ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}

      {tab === 'testimonials' && (
        <>
          <form className="admin-card" onSubmit={addTestimonial}>
            <div className="admin-card-head">
              <h2>Ajouter un témoignage</h2>
              <span className="admin-hint">Publié tout de suite</span>
            </div>
            <div className="admin-fields">
              <div className="field">
                <label>Nom</label>
                <input
                  required
                  value={testiForm.name}
                  onChange={(e) => setTestiForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Rôle (optionnel)</label>
                <input
                  value={testiForm.role}
                  onChange={(e) => setTestiForm((f) => ({ ...f, role: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Titre (optionnel)</label>
                <input
                  value={testiForm.title}
                  onChange={(e) => setTestiForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Note</label>
                <select
                  value={testiForm.rating}
                  onChange={(e) =>
                    setTestiForm((f) => ({ ...f, rating: Number(e.target.value) }))
                  }
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} étoile{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label>Témoignage</label>
                <textarea
                  required
                  value={testiForm.message}
                  onChange={(e) => setTestiForm((f) => ({ ...f, message: e.target.value }))}
                />
              </div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="btn btn-solid">
                Ajouter le témoignage
              </button>
              {testiError && <p className="form-status error">{testiError}</p>}
            </div>
          </form>

          <div className="admin-list-head">
            <h2>Témoignages</h2>
          </div>
          {testimonials.length === 0 ? (
            <p className="admin-empty">Aucun témoignage pour l'instant.</p>
          ) : (
            <div className="admin-stack-list">
              {[...testimonials]
                .sort((x, y) => Number(x.approved) - Number(y.approved))
                .map((t) => (
                  <article key={t.id} className={`admin-item${t.approved ? '' : ' pending'}`}>
                    <div className="admin-item-top">
                      <div className="admin-avatar">{(t.name || '?').charAt(0).toUpperCase()}</div>
                      <div className="admin-item-who">
                        <strong>{t.name}</strong>
                        <span>
                          {t.role ? `${t.role}, ` : ''}
                          {formatDate(t.created_at)}
                        </span>
                      </div>
                      <span className={`admin-tag ${t.approved ? 'live' : 'wip'}`}>
                        {t.approved ? 'Publié' : 'En attente'}
                      </span>
                    </div>
                    <p className="admin-item-text">{t.message}</p>
                    <div className="admin-project-actions">
                      <button
                        className="btn btn-line"
                        onClick={() => setTestimonialApproved(t.id, !t.approved)}
                      >
                        {t.approved ? 'Masquer' : 'Publier'}
                      </button>
                      <button className="btn btn-line danger" onClick={() => deleteTestimonial(t.id)}>
                        Supprimer
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </>
      )}

      {tab === 'parcours' && (
        <>
          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Photo de la page Parcours</h2>
              <span className="admin-hint">Différente de celle de l'accueil</span>
            </div>
            <div className="admin-fields">
              <div className="field full">
                <div className="admin-thumbs">
                  {aboutImage && (
                    <div className="admin-thumb big">
                      <img src={aboutImage} alt="Aperçu" />
                    </div>
                  )}
                  <label className={`admin-upload${aboutUploading ? ' busy' : ''}`}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAboutUpload}
                      disabled={aboutUploading}
                      hidden
                    />
                    <span>
                      {aboutUploading ? 'Envoi…' : aboutImage ? 'Remplacer' : '+ Ajouter'}
                    </span>
                  </label>
                </div>
                {aboutError && <p className="form-status error">{aboutError}</p>}
              </div>
            </div>
          </div>
        </>
      )}

      {tab === 'settings' && (
        <>
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Photo de la section « À propos » (accueil)</h2>
            <span className="admin-hint">Grande photo, de préférence détourée (PNG sans fond)</span>
          </div>
          <div className="admin-fields">
            <div className="field full">
              <div className="admin-thumbs">
                {homeAboutImage && (
                  <div className="admin-thumb big">
                    <img src={homeAboutImage} alt="Aperçu" />
                  </div>
                )}
                <label className={`admin-upload${homeAboutUploading ? ' busy' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHomeAboutUpload}
                    disabled={homeAboutUploading}
                    hidden
                  />
                  <span>
                    {homeAboutUploading ? 'Envoi…' : homeAboutImage ? 'Remplacer' : '+ Ajouter'}
                  </span>
                </label>
              </div>
              {homeAboutError && <p className="form-status error">{homeAboutError}</p>}
            </div>
          </div>
        </div>
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Photo de la page d'accueil</h2>
          </div>
          <div className="admin-fields">
            <div className="field full">
              <div className="admin-thumbs">
                {heroImage && (
                  <div className="admin-thumb big">
                    <img src={heroImage} alt="Aperçu" />
                  </div>
                )}
                <label className={`admin-upload${heroUploading ? ' busy' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroUpload}
                    disabled={heroUploading}
                    hidden
                  />
                  <span>{heroUploading ? 'Envoi…' : heroImage ? 'Remplacer' : '+ Ajouter'}</span>
                </label>
              </div>
              {heroError && <p className="form-status error">{heroError}</p>}
            </div>
          </div>
        </div>
        </>
      )}
    </main>
  )
}
