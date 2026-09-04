import { useEffect, useState } from 'react'
import { fetchHoraires } from '../services/reservationApi.js'
import { formatHeure, JOURS_SEMAINE } from '../utils/adminLabels.js'

function HorairesPublic() {
  const [horaires, setHoraires] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadHoraires() {
      setLoading(true)
      setError('')
      try {
        const data = await fetchHoraires()
        if (!cancelled) {
          setHoraires(data)
        }
      } catch (err) {
        if (!cancelled) {
          setHoraires([])
          setError(err.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadHoraires()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="horaires-public">
      <h2>Horaires d’ouverture</h2>
      {loading ? <p>Chargement des horaires…</p> : null}
      {error ? (
        <p className="error-message" role="status" aria-live="polite">
          Impossible d’afficher les horaires. {error}
        </p>
      ) : null}
      {!loading && !error && horaires.length === 0 ? (
        <p>Aucun horaire n’est disponible pour le moment.</p>
      ) : null}
      {!loading && horaires.length > 0 ? (
        <ul>
          {horaires.map((horaire) => (
            <li key={horaire.horaire_hebdomadaire_id}>
              <span>{JOURS_SEMAINE[horaire.jour_semaine] || `Jour ${horaire.jour_semaine}`}</span>
              <span>
                {horaire.ferme
                  ? 'Fermé'
                  : `${formatHeure(horaire.heure_ouverture)} – ${formatHeure(horaire.heure_fermeture)}`}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export default HorairesPublic
