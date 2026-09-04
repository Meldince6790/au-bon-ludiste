import { useEffect, useState } from 'react'
import { createReservation, fetchHoraires } from '../services/reservationApi.js'

const JOURS = {
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
  7: 'Dimanche',
}

const emptyForm = {
  nom: '',
  email: '',
  telephone: '',
  date_reservation: '',
  heure_arrivee: '',
  nombre_personnes: '2',
}

function formatHeure(value) {
  return value ? String(value).slice(0, 5) : ''
}

function Reservation() {
  const [form, setForm] = useState(emptyForm)
  const [horaires, setHoraires] = useState([])
  const [loadingHoraires, setLoadingHoraires] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [clientErrors, setClientErrors] = useState({})

  useEffect(() => {
    let cancelled = false

    async function loadHoraires() {
      setLoadingHoraires(true)
      try {
        const data = await fetchHoraires()
        if (!cancelled) {
          setHoraires(data)
        }
      } catch {
        if (!cancelled) {
          setHoraires([])
        }
      } finally {
        if (!cancelled) {
          setLoadingHoraires(false)
        }
      }
    }

    loadHoraires()
    return () => {
      cancelled = true
    }
  }, [])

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
    setSuccess('')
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
      setSuccess(
        `Demande enregistrée (n° ${created.reservation_id}). Nous vous confirmerons la réservation par la suite.`,
      )
      setForm(emptyForm)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h1>Réservation</h1>
      <p>
        Demandez une table en indiquant vos coordonnées et le créneau souhaité.
        La demande est enregistrée en attente de confirmation par le personnel.
      </p>

      {loadingHoraires ? <p>Chargement des horaires…</p> : null}
      {!loadingHoraires && horaires.length > 0 ? (
        <div className="horaires-public">
          <h2>Horaires d’ouverture</h2>
          <ul>
            {horaires.map((horaire) => (
              <li key={horaire.horaire_hebdomadaire_id}>
                <span>{JOURS[horaire.jour_semaine]}</span>
                <span>
                  {horaire.ferme
                    ? 'Fermé'
                    : `${formatHeure(horaire.heure_ouverture)} – ${formatHeure(horaire.heure_fermeture)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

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

      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}
    </section>
  )
}

export default Reservation
