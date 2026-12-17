import { CONTACT, WHATSAPP_TEXT } from '../data/contact'

// Affiche +225 07 07 07 07 07 à partir de 2250707070707
function prettyPhone(n) {
  const d = String(n || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('225') && d.length === 13) {
    return `+225 ${d.slice(3).match(/.{2}/g).join(' ')}`
  }
  return `+${d}`
}

export default function ContactBand() {
  const { whatsapp, email, linkedin, github } = CONTACT
  const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(WHATSAPP_TEXT)}`

  return (
    <section className="cb cb2">
      <div className="cb-motifs is-tresse" aria-hidden="true">
        <i className="dm-r" />
        <i className="dm-l" />
      </div>

      <div className="cb2-inner">
        <h2 className="cb2-title anton">
          <span>Un site, une application,</span>
          <span>une affiche ?</span>
          <span className="cb-out">Parlons-en.</span>
        </h2>

        <div className="cb2-side">
          <p>
            Racontez-moi votre idée, même si elle n'est pas encore très claire. On regarde
            ensemble ce qu'on peut en faire.
          </p>

          <a className="cb-btn" href={waUrl} target="_blank" rel="noopener noreferrer">
            <span>Écrire sur WhatsApp</span>
          </a>

          <dl className="cb2-info">
            {whatsapp && (
              <div>
                <dt>Appel et WhatsApp</dt>
                <dd>
                  <a href={waUrl} target="_blank" rel="noopener noreferrer">
                    {prettyPhone(whatsapp)}
                  </a>
                </dd>
              </div>
            )}
            {email && (
              <div>
                <dt>E-mail</dt>
                <dd>
                  <a href={`mailto:${email}`}>{email}</a>
                </dd>
              </div>
            )}
            {(linkedin || github) && (
              <div>
                <dt>Réseaux</dt>
                <dd className="cb2-links">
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
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </section>
  )
}
