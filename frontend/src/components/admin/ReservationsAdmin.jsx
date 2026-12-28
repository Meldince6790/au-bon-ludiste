import { useCallback, useState } from 'react'
import { useAdminLoad } from '../../hooks/useAdminLoad.js'
import { fetchReservations, updateReservation } from '../../services/reservationApi.js'
import { fetchTables } from '../../services/tablesApi.js'
import {
  formatCivilDate,
  formatHeure,
  STATUT_RESERVATION_LABELS,
} from '../../utils/adminLabels.js'

const STATUTS_FILTRE = [
  '',
  'EN_ATTENTE',
  'CONFIRMEE',
  'REFUSEE',
  'ANNULEE',
  'HONOREE',
  'NON_HONOREE',
]

const STATUTS_MODIFIABLES = ['EN_ATTENTE', 'CONFIRMEE']

function tableLabel(tables, tableBarId) {
  if (!tableBarId) {
    return 'Aucune'
  }
  const table = tables.find((item) => item.table_bar_id === tableBarId)
  return table ? `Table ${table.numero} (${table.capacite} places)` : `Table #${tableBarId}`
}

function fetchReservationsData(statutFiltre) {
  return Promise.all([
    fetchReservations(statutFiltre ? { statut: statutFiltre } : {}),
    fetchTables(),
  ])
}

function ReservationsAdmin() {
  const [reservations, setReservations] = useState([])
  const [tables, setTables] = useState([])
  const [statutFiltre, setStatutFiltre] = useState('')
  const [tableDrafts, setTableDrafts] = useState({})
  const [motifs, setMotifs] = useState({})
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')

  const applyReservations = useCallback(([list, tablesData]) => {
    setReservations(list)
    setTables(tablesData)
    const nextDrafts = {}
    const nextMotifs = {}
    for (const reservation of list) {
      nextDrafts[reservation.reservation_id] =
        reservation.table_bar_id == null ? '' : String(reservation.table_bar_id)
      nextMotifs[reservation.reservation_id] = {
        motif_refus: reservation.motif_refus || '',
        motif_annulation: reservation.motif_annulation || '',
      }
    }
    setTableDrafts(nextDrafts)
    setMotifs(nextMotifs)
  }, [])

  const { loading, error, setError, reload } = useAdminLoad(
    fetchReservationsData,
    applyReservations,
  )

  function handleStatutChange(event) {
    const statut = event.target.value
    setStatutFiltre(statut)
    setReservations([])
    setSuccess('')
    reload(statut)
  }

  async function runAction(work, successMessage) {
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      await work()
      if (successMessage) {
        setSuccess(successMessage)
      }
      await reload(statutFiltre)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h2>Réservations</h2>
      <p>File de gestion des réservations. Les transitions sont validées par l’API.</p>

      <div className="filters">
        <label>
          Statut
          <select
            value={statutFiltre}
            onChange={handleStatutChange}
            disabled={busy}
          >
            <option value="">Tous</option>
            {STATUTS_FILTRE.filter(Boolean).map((statut) => (
              <option key={statut} value={statut}>
                {STATUT_RESERVATION_LABELS[statut]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => reload(statutFiltre)} disabled={loading || busy}>
          Actualiser
        </button>
      </div>

      {loading ? <p>Chargement des réservations…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}
      {!loading && !error && reservations.length === 0 ? <p>Aucune réservation.</p> : null}

      <ul className="admin-list">
        {!loading && reservations.map((reservation) => {
          const modifiable = STATUTS_MODIFIABLES.includes(reservation.statut)
          const motif = motifs[reservation.reservation_id] || {
            motif_refus: '',
            motif_annulation: '',
          }
          const tableValue = tableDrafts[reservation.reservation_id] ?? ''
          return (
            <li key={reservation.reservation_id} className="game-card">
              <h3>
                Réservation n° {reservation.reservation_id} ·{' '}
                {STATUT_RESERVATION_LABELS[reservation.statut] || reservation.statut}
              </h3>
              <p>
                {reservation.nom} · {reservation.email} · {reservation.telephone}
              </p>
              <p>
                {formatCivilDate(reservation.date_reservation)} à{' '}
                {formatHeure(reservation.heure_arrivee)} · {reservation.nombre_personnes}{' '}
                personne{reservation.nombre_personnes > 1 ? 's' : ''}
              </p>
              <p>Table affectée : {tableLabel(tables, reservation.table_bar_id)}</p>
              {reservation.motif_refus ? <p>Motif de refus : {reservation.motif_refus}</p> : null}
              {reservation.motif_annulation ? (
                <p>Motif d’annulation : {reservation.motif_annulation}</p>
              ) : null}

              {modifiable ? (
                <>
                  <form
                    className="filters"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const table_bar_id = tableValue === '' ? null : Number.parseInt(tableValue, 10)
                      runAction(
                        () =>
                          updateReservation(reservation.reservation_id, {
                            table_bar_id,
                          }),
                        'Table enregistrée.',
                      )
                    }}
                  >
                    <label>
                      Affecter une table
                      <select
                        value={tableValue}
                        disabled={busy}
                        onChange={(event) =>
                          setTableDrafts((current) => ({
                            ...current,
                            [reservation.reservation_id]: event.target.value,
                          }))
                        }
                      >
                        <option value="">Aucune</option>
                        {tables.map((table) => (
                          <option key={table.table_bar_id} value={table.table_bar_id}>
                            Table {table.numero} ({table.capacite} places)
                            {table.actif ? '' : ' — inactive'}
                            {table.occupee ? ' — occupée' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" disabled={busy}>
                      Enregistrer la table
                    </button>
                  </form>

                  <div className="filters-actions">
                    {reservation.statut === 'EN_ATTENTE' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(() => {
                            const payload = { statut: 'CONFIRMEE' }
                            if (tableValue !== '') {
                              payload.table_bar_id = Number.parseInt(tableValue, 10)
                            }
                            return updateReservation(reservation.reservation_id, payload)
                          }, 'Réservation confirmée.')
                        }
                      >
                        Confirmer
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () =>
                            updateReservation(reservation.reservation_id, {
                              statut: 'NON_HONOREE',
                            }),
                          'Réservation marquée non honorée.',
                        )
                      }
                    >
                      Non honorée
                    </button>
                  </div>

                  <form
                    className="reservation-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      runAction(
                        () =>
                          updateReservation(reservation.reservation_id, {
                            statut: 'REFUSEE',
                            motif_refus: motif.motif_refus,
                          }),
                        'Réservation refusée.',
                      )
                    }}
                  >
                    <label>
                      Motif de refus
                      <input
                        value={motif.motif_refus}
                        disabled={busy}
                        onChange={(event) =>
                          setMotifs((current) => ({
                            ...current,
                            [reservation.reservation_id]: {
                              ...motif,
                              motif_refus: event.target.value,
                            },
                          }))
                        }
                        required
                      />
                    </label>
                    <button type="submit" disabled={busy}>
                      Refuser
                    </button>
                  </form>

                  <form
                    className="reservation-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      runAction(
                        () =>
                          updateReservation(reservation.reservation_id, {
                            statut: 'ANNULEE',
                            annulee_par: 'PERSONNEL',
                            motif_annulation: motif.motif_annulation,
                          }),
                        'Réservation annulée.',
                      )
                    }}
                  >
                    <label>
                      Motif d’annulation
                      <input
                        value={motif.motif_annulation}
                        disabled={busy}
                        onChange={(event) =>
                          setMotifs((current) => ({
                            ...current,
                            [reservation.reservation_id]: {
                              ...motif,
                              motif_annulation: event.target.value,
                            },
                          }))
                        }
                        required
                      />
                    </label>
                    <button type="submit" disabled={busy}>
                      Annuler (personnel)
                    </button>
                  </form>
                </>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default ReservationsAdmin
