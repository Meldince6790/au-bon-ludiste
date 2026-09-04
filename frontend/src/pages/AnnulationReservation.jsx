import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelReservationByToken } from '../services/reservationApi.js'

function AnnulationReservation() {
  const [token, setToken] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function handleAskConfirm(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!token.trim()) {
      setError('Saisissez le code d’annulation.')
      setConfirming(false)
      return
    }
    setConfirming(true)
  }

  async function handleConfirm() {
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await cancelReservationByToken(token.trim())
      setSuccess('Votre réservation a bien été annulée.')
      setToken('')
      setConfirming(false)
    } catch (err) {
      setError(err.message)
      setConfirming(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h1>Annuler une réservation</h1>
      <p>
        Saisissez le code d’annulation remis lors de votre demande. Cette action
        est définitive.
      </p>

      <form className="reservation-form" onSubmit={handleAskConfirm}>
        <label>
          Code d’annulation
          <textarea
            name="token"
            rows={3}
            value={token}
            onChange={(event) => {
              setToken(event.target.value)
              setConfirming(false)
            }}
            autoComplete="off"
            spellCheck="false"
            required
            disabled={submitting}
          />
        </label>
        {!confirming ? (
          <button type="submit" disabled={submitting}>
            Annuler ma réservation
          </button>
        ) : null}
      </form>

      {confirming ? (
        <div className="game-card">
          <p>
            Confirmez-vous l’annulation ? Une réservation annulée ne pourra plus
            être rétablie depuis ce formulaire.
          </p>
          <div className="filters-actions">
            <button type="button" onClick={handleConfirm} disabled={submitting}>
              {submitting ? 'Annulation…' : 'Confirmer l’annulation'}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={submitting}
            >
              Retour
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="error-message" role="alert" aria-live="assertive">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="success-message" role="status" aria-live="polite">
          {success}
        </p>
      ) : null}

      <p>
        <Link to="/reservation">Retour à la réservation</Link>
      </p>
    </section>
  )
}

export default AnnulationReservation
