import { useState } from 'react'
import { Link } from 'react-router-dom'
import HorairesPublic from '../components/HorairesPublic.jsx'
import { createReservation } from '../services/reservationApi.js'

const emptyForm = {
  nom: '',
  email: '',
  telephone: '',
  date_reservation: '',
  heure_arrivee: '',
  nombre_personnes: '2',
}

function Reservation() {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [clientErrors, setClientErrors] = useState({})
  const [confirmation, setConfirmation] = useState(null)
  const [copyMessage, setCopyMessage] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function validate() {
    const nextErrors = {}
    if (!form.nom.trim()) {
      nextErrors.nom = 'Le nom est obligatoire.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'L’email est invalide.'
    }
    if (!form.telephone.trim()) {
      nextErrors.telephone = 'Le téléphone est obligatoire.'
    }
    if (!form.date_reservation) {
      nextErrors.date_reservation = 'La date est obligatoire.'
    }
    if (!form.heure_arrivee) {
      nextErrors.heure_arrivee = 'L’heure est obligatoire.'
    }
    const personnes = Number.parseInt(form.nombre_personnes, 10)
    if (!Number.isInteger(personnes) || personnes < 1) {
      nextErrors.nombre_personnes = 'Indiquez au moins une personne.'
    }
    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setClientErrors(nextErrors)
    setError('')
    setCopyMessage('')
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      const created = await createReservation({
        nom: form.nom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim(),
        date_reservation: form.date_reservation,
        heure_arrivee: form.heure_arrivee,
        nombre_personnes: Number.parseInt(form.nombre_personnes, 10),
      })
      setConfirmation({
        reservation_id: created.reservation_id,
        token_annulation: created.token_annulation,
      })
      setForm(emptyForm)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopyToken() {
    const token = confirmation?.token_annulation
    if (!token) {
      return
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(token)
      setCopyMessage('Code copié.')
    } catch {
      setCopyMessage(
        'La copie automatique n’est pas disponible. Sélectionnez le code ci-dessous pour le copier.',
      )
    }
  }

  if (confirmation) {
    return (
      <section>
        <h1>Demande enregistrée</h1>
        <div className="game-card">
          <p className="success-message" role="status">
            Votre demande n° {confirmation.reservation_id} a bien été prise en
            compte. Elle est en attente de confirmation par le personnel.
          </p>
          <p>
            Conservez le code d’annulation ci-dessous. Il n’est affiché qu’une
            seule fois et permet d’annuler plus tard si besoin. Aucun message
            n’est envoyé automatiquement.
          </p>
          {confirmation.token_annulation ? (
            <>
              <p>
                <strong>Code d’annulation</strong>
              </p>
              <code className="token-code">{confirmation.token_annulation}</code>
              <div className="filters-actions">
                <button type="button" onClick={handleCopyToken}>
                  Copier le code d’annulation
                </button>
                <Link className="cta-link" to="/reservation/annulation">
                  Annuler une réservation
                </Link>
              </div>
            </>
          ) : (
            <p>
              <Link to="/reservation/annulation">Annuler une réservation</Link>
            </p>
          )}
          {copyMessage ? (
            <p
              className={
                copyMessage.startsWith('Code copié')
                  ? 'success-message'
                  : 'error-message'
              }
              role="status"
            >
              {copyMessage}
            </p>
          ) : null}
        </div>
        <p>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null)
              setCopyMessage('')
              setError('')
            }}
          >
            Nouvelle demande
          </button>
        </p>
      </section>
    )
  }

  return (
    <section>
      <h1>Réservation</h1>
      <p>
        Demandez une table en indiquant vos coordonnées et le créneau souhaité.
        La demande est enregistrée en attente de confirmation par le personnel.
      </p>

      <HorairesPublic />

      <form className="reservation-form" onSubmit={handleSubmit} noValidate>
        <label>
          Nom
          <input
            name="nom"
            value={form.nom}
            onChange={handleChange}
            autoComplete="name"
            required
          />
          {clientErrors.nom ? (
            <span className="error-message">{clientErrors.nom}</span>
          ) : null}
        </label>
        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
          {clientErrors.email ? (
            <span className="error-message">{clientErrors.email}</span>
          ) : null}
        </label>
        <label>
          Téléphone
          <input
            type="tel"
            name="telephone"
            value={form.telephone}
            onChange={handleChange}
            autoComplete="tel"
            required
          />
          {clientErrors.telephone ? (
            <span className="error-message">{clientErrors.telephone}</span>
          ) : null}
        </label>
        <label>
          Date
          <input
            type="date"
            name="date_reservation"
            value={form.date_reservation}
            onChange={handleChange}
            required
          />
          {clientErrors.date_reservation ? (
            <span className="error-message">{clientErrors.date_reservation}</span>
          ) : null}
        </label>
        <label>
          Heure d’arrivée
          <input
            type="time"
            name="heure_arrivee"
            value={form.heure_arrivee}
            onChange={handleChange}
            required
          />
          {clientErrors.heure_arrivee ? (
            <span className="error-message">{clientErrors.heure_arrivee}</span>
          ) : null}
        </label>
        <label>
          Nombre de personnes
          <input
            type="number"
            name="nombre_personnes"
            min="1"
            value={form.nombre_personnes}
            onChange={handleChange}
            required
          />
          {clientErrors.nombre_personnes ? (
            <span className="error-message">{clientErrors.nombre_personnes}</span>
          ) : null}
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Envoi en cours…' : 'Envoyer la demande'}
        </button>
      </form>

      {error ? (
        <p className="error-message" role="alert" aria-live="assertive">
          {error}
        </p>
      ) : null}

      <p>
        <Link to="/reservation/annulation">Annuler une réservation</Link>
      </p>
    </section>
  )
}

export default Reservation
