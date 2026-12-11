import { Link, useNavigate } from 'react-router-dom'
import { CONTACT } from '../data/contact'

function prettyPhone(n) {
  const d = String(n || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('225') && d.length === 13) return `+225 ${d.slice(3).match(/.{2}/g).join(' ')}`
  return `+${d}`
}

export default function Footer() {
  const { whatsapp, email, linkedin, github } = CONTACT
  const year = new Date().getFullYear()
  const navigate = useNavigate()

  return (
    <footer className="site ft ft2">
      <div className="ft2-top">
        <div className="ft2-brand">
          <Link to="/" className="ft2-logo" aria-label="Accueil">
            <img src="/penombre-logo.png" alt="" />
          </Link>
          <p>
            Développeuse full-stack et infographe. Je crée des sites, des applications et des
            visuels qui allient technologie, créativité et impact.
          </p>
          <p className="ft-script">Des idées qui codent.</p>
        </div>

        <div className="ft2-cols">
          <nav className="ft2-col" aria-label="Le site">
            <h3>Le site</h3>
            <Link to="/">Accueil</Link>
            <Link to="/projets">Projets</Link>
            <Link to="/services">Services</Link>
            <Link to="/parcours">Parcours</Link>
          </nav>

          <div className="ft2-col">
            <h3>Domaines</h3>
            <Link to="/services">Développement web</Link>
            <Link to="/projets/galerie">Infographie</Link>
            <Link to="/services">Identité de marque</Link>
            <Link to="/services">Direction artistique</Link>
          </div>

          <div className="ft2-col">
            <h3>Me joindre</h3>
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
                {prettyPhone(whatsapp)}
              </a>
            )}
            {email && <a href={`mailto:${email}`}>{email}</a>}
            {linkedin && (
              <a href={linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
            )}
            {github && (
              <a href={github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            )}
            <span>Côte d'Ivoire</span>
          </div>
        </div>
      </div>

      <svg className="ft2-name" viewBox="0 0 1000 128" role="img" aria-label="Adja Aïcha Diarra">
        <defs>
          <linearGradient id="ft2-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7ece2" />
            <stop offset="0.55" stopColor="#f2a58e" />
            <stop offset="1" stopColor="#f2a58e" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <text x="0" y="122" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="url(#ft2-grad)">
          ADJA AÏCH
          {/* Accès discret à l'admin : le dernier « A » de AÏCHA mène à /admin.
              Ce n'est pas une protection : l'admin reste protégé par la connexion Supabase. */}
          <tspan className="ft2-key" onClick={() => navigate('/admin')}>A</tspan>
          {' DIARRA'}
        </text>
      </svg>

      <div className="ft2-bottom">
        <span>© {year} Adja Aïcha Diarra. Tous droits réservés.</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Revenir en haut
        </button>
      </div>
    </footer>
  )
}
