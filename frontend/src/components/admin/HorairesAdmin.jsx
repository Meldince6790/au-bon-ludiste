import { useEffect, useState } from 'react'
import {
  createFermetureExceptionnelle,
  deleteFermetureExceptionnelle,
  fetchFermeturesExceptionnelles,
  fetchHoraires,
  updateFermetureExceptionnelle,
  updateHoraire,
} from '../../services/horairesApi.js'
import { formatCivilDate, formatHeure, JOURS_SEMAINE } from '../../utils/adminLabels.js'

const emptyFermeture = {
  date_fermeture: '',
  motif: '',
}

function horaireToForm(horaire) {
  return {
    ferme: horaire.ferme,
    heure_ouverture: formatHeure(horaire.heure_ouverture),
    heure_fermeture: formatHeure(horaire.heure_fermeture),
  }
}

function HorairesAdmin() {
  const [horaires, setHoraires] = useState([])
  const [fermetures, setFermetures] = useState([])
  const [horaireEdits, setHoraireEdits] = useState({})
  const [fermetureForm, setFermetureForm] = useState(emptyFermeture)
  const [fermetureEdits, setFermetureEdits] = useState({})
  const [pendingFermetureId, setPendingFermetureId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadHoraires() {
    setLoading(true)
    setError('')
    try {
      const [horairesData, fermeturesData] = await Promise.all([
        fetchHoraires(),
        fetchFermeturesExceptionnelles(),
      ])
      setHoraires(horairesData)
      setFermetures(fermeturesData)
      const nextHoraireEdits = {}
      for (const horaire of horairesData) {
        nextHoraireEdits[horaire.horaire_hebdomadaire_id] = horaireToForm(horaire)
      }
      setHoraireEdits(nextHoraireEdits)
      const nextFermetureEdits = {}
      for (const fermeture of fermeturesData) {
        nextFermetureEdits[fermeture.fermeture_exceptionnelle_id] = {
          date_fermeture: formatCivilDate(fermeture.date_fermeture),
          motif: fermeture.motif,
        }
      }
      setFermetureEdits(nextFermetureEdits)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHoraires()
  }, [])

  async function runAction(work, successMessage) {
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      await work()
      if (successMessage) {
        setSuccess(successMessage)
      }
      await loadHoraires()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h2>Horaires</h2>
      <p>
        Semaine type et fermetures exceptionnelles. Un service de 18:00 à 02:00 est accepté
        (service de nuit).
      </p>

      {loading ? <p>Chargement des horaires…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h3>Horaires hebdomadaires</h3>
      {horaires.length === 0 && !loading ? <p>Aucun horaire.</p> : null}
      <ul className="admin-list">
        {horaires.map((horaire) => {
          const edit = horaireEdits[horaire.horaire_hebdomadaire_id] || horaireToForm(horaire)
          return (
            <li key={horaire.horaire_hebdomadaire_id} className="game-card">
              <h3>{JOURS_SEMAINE[horaire.jour_semaine] || `Jour ${horaire.jour_semaine}`}</h3>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  const payload = edit.ferme
                    ? { ferme: true }
                    : {
                        ferme: false,
                        heure_ouverture: edit.heure_ouverture,
                        heure_fermeture: edit.heure_fermeture,
                      }
                  runAction(
                    () => updateHoraire(horaire.horaire_hebdomadaire_id, payload),
                    'Horaire enregistré.',
                  )
                }}
              >
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={edit.ferme}
                    disabled={busy}
                    onChange={(event) =>
                      setHoraireEdits((current) => ({
                        ...current,
                        [horaire.horaire_hebdomadaire_id]: {
                          ...edit,
                          ferme: event.target.checked,
                        },
                      }))
                    }
                  />
                  Fermé
                </label>
                <label>
                  Ouverture
                  <input
                    type="time"
                    value={edit.heure_ouverture}
                    disabled={busy || edit.ferme}
                    onChange={(event) =>
                      setHoraireEdits((current) => ({
                        ...current,
                        [horaire.horaire_hebdomadaire_id]: {
                          ...edit,
                          heure_ouverture: event.target.value,
                        },
                      }))
                    }
                    required={!edit.ferme}
                  />
                </label>
                <label>
                  Fermeture
                  <input
                    type="time"
                    value={edit.heure_fermeture}
                    disabled={busy || edit.ferme}
                    onChange={(event) =>
                      setHoraireEdits((current) => ({
                        ...current,
                        [horaire.horaire_hebdomadaire_id]: {
                          ...edit,
                          heure_fermeture: event.target.value,
                        },
                      }))
                    }
                    required={!edit.ferme}
                  />
                </label>
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
              </form>
            </li>
          )
        })}
      </ul>

      <h3>Fermetures exceptionnelles</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createFermetureExceptionnelle({
              date_fermeture: fermetureForm.date_fermeture,
              motif: fermetureForm.motif,
            })
            setFermetureForm(emptyFermeture)
          }, 'Fermeture exceptionnelle créée.')
        }}
      >
        <label>
          Date
          <input
            type="date"
            value={fermetureForm.date_fermeture}
            onChange={(event) =>
              setFermetureForm((current) => ({
                ...current,
                date_fermeture: event.target.value,
              }))
            }
            required
          />
        </label>
        <label>
          Motif
          <input
            value={fermetureForm.motif}
            maxLength={255}
            onChange={(event) =>
              setFermetureForm((current) => ({
                ...current,
                motif: event.target.value,
              }))
            }
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          Ajouter une fermeture
        </button>
      </form>

      {fermetures.length === 0 && !loading ? (
        <p>Aucune fermeture exceptionnelle.</p>
      ) : null}
      <ul className="admin-list">
        {fermetures.map((fermeture) => {
          const edit = fermetureEdits[fermeture.fermeture_exceptionnelle_id] || {
            date_fermeture: formatCivilDate(fermeture.date_fermeture),
            motif: fermeture.motif,
          }
          return (
            <li key={fermeture.fermeture_exceptionnelle_id} className="game-card">
              <p>
                {formatCivilDate(fermeture.date_fermeture)} · {fermeture.motif}
              </p>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateFermetureExceptionnelle(fermeture.fermeture_exceptionnelle_id, {
                        date_fermeture: edit.date_fermeture,
                        motif: edit.motif,
                      }),
                    'Fermeture mise à jour.',
                  )
                }}
              >
                <label>
                  Date
                  <input
                    type="date"
                    value={edit.date_fermeture}
                    disabled={busy}
                    onChange={(event) =>
                      setFermetureEdits((current) => ({
                        ...current,
                        [fermeture.fermeture_exceptionnelle_id]: {
                          ...edit,
                          date_fermeture: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Motif
                  <input
                    value={edit.motif}
                    maxLength={255}
                    disabled={busy}
                    onChange={(event) =>
                      setFermetureEdits((current) => ({
                        ...current,
                        [fermeture.fermeture_exceptionnelle_id]: {
                          ...edit,
                          motif: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
              </form>
              {pendingFermetureId === fermeture.fermeture_exceptionnelle_id ? (
                <div className="filters-actions">
                  <p>Supprimer cette fermeture ?</p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setPendingFermetureId(null)
                      runAction(
                        () =>
                          deleteFermetureExceptionnelle(
                            fermeture.fermeture_exceptionnelle_id,
                          ),
                        'Fermeture supprimée.',
                      )
                    }}
                  >
                    Confirmer
                  </button>
                  <button type="button" onClick={() => setPendingFermetureId(null)}>
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setPendingFermetureId(fermeture.fermeture_exceptionnelle_id)
                  }
                >
                  Supprimer
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default HorairesAdmin
