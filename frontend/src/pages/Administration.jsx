import { useEffect, useState } from 'react'
import { fermerOccupation, createOccupation, fetchOccupations } from '../services/occupationsApi.js'
import { fetchTables } from '../services/tablesApi.js'

const emptyWalkIn = {
  table_bar_id: '',
  nombre_personnes: '2',
}

function Administration() {
  const [tables, setTables] = useState([])
  const [occupations, setOccupations] = useState([])
  const [walkIn, setWalkIn] = useState(emptyWalkIn)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [closingId, setClosingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadSalle() {
    setLoading(true)
    setError('')
    try {
      const [tablesData, occupationsData] = await Promise.all([
        fetchTables(),
        fetchOccupations({ ouvertes: true }),
      ])
      setTables(tablesData)
      setOccupations(occupationsData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSalle()
  }, [])

  function handleWalkInChange(event) {
    const { name, value } = event.target
    setWalkIn((current) => ({ ...current, [name]: value }))
  }

  async function handleWalkInSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const tableBarId = Number.parseInt(walkIn.table_bar_id, 10)
    const nombrePersonnes = Number.parseInt(walkIn.nombre_personnes, 10)
    if (!Number.isInteger(tableBarId) || tableBarId < 1) {
      setError('Choisissez une table.')
      return
    }
    if (!Number.isInteger(nombrePersonnes) || nombrePersonnes < 1) {
      setError('Indiquez au moins une personne.')
      return
    }

    setSubmitting(true)
    try {
      await createOccupation({
        table_bar_id: tableBarId,
        nombre_personnes: nombrePersonnes,
      })
      setSuccess('Arrivée enregistrée.')
      setWalkIn(emptyWalkIn)
      await loadSalle()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleFermer(occupationId) {
    setError('')
    setSuccess('')
    setClosingId(occupationId)
    try {
      await fermerOccupation(occupationId)
      setSuccess('Occupation fermée. La table est de nouveau libre.')
      await loadSalle()
    } catch (err) {
      setError(err.message)
    } finally {
      setClosingId(null)
    }
  }

  const tablesLibresActives = tables.filter(
    (table) => table.actif && !table.occupee,
  )

  return (
    <section>
      <h1>Administration</h1>
      <p>
        Vue opérationnelle de la salle : tables et occupations ouvertes. Les
        commandes, paiements et statistiques arriveront plus tard.
      </p>

      {loading ? <p>Chargement de la salle…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h2>Tables</h2>
      <ul className="admin-list">
        {tables.map((table) => (
          <li key={table.table_bar_id} className="game-card">
            <h3>Table {table.numero}</h3>
            <p>
              {table.capacite} places · {table.actif ? 'active' : 'inactive'} ·{' '}
              {table.occupee ? 'occupée' : 'libre'}
            </p>
          </li>
        ))}
      </ul>

      <h2>Occupations ouvertes</h2>
      {occupations.length === 0 && !loading ? (
        <p>Aucune table occupée pour le moment.</p>
      ) : null}
      <ul className="admin-list">
        {occupations.map((occupation) => (
          <li key={occupation.occupation_table_id} className="game-card">
            <h3>Table {occupation.table.numero}</h3>
            <p>
              {occupation.nombre_personnes} personne
              {occupation.nombre_personnes > 1 ? 's' : ''}
              {occupation.reservation
                ? ` · réservation n° ${occupation.reservation.reservation_id}`
                : ' · walk-in'}
            </p>
            <button
              type="button"
              onClick={() => handleFermer(occupation.occupation_table_id)}
              disabled={closingId === occupation.occupation_table_id}
            >
              {closingId === occupation.occupation_table_id
                ? 'Fermeture…'
                : 'Fermer l’occupation'}
            </button>
          </li>
        ))}
      </ul>

      <h2>Arrivée sans réservation</h2>
      <form className="reservation-form" onSubmit={handleWalkInSubmit}>
        <label>
          Table
          <select
            name="table_bar_id"
            value={walkIn.table_bar_id}
            onChange={handleWalkInChange}
            required
          >
            <option value="">Choisir une table libre</option>
            {tablesLibresActives.map((table) => (
              <option key={table.table_bar_id} value={table.table_bar_id}>
                Table {table.numero} ({table.capacite} places)
              </option>
            ))}
          </select>
        </label>
        <label>
          Nombre de personnes
          <input
            type="number"
            name="nombre_personnes"
            min="1"
            value={walkIn.nombre_personnes}
            onChange={handleWalkInChange}
            required
          />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Enregistrement…' : 'Installer le groupe'}
        </button>
      </form>
    </section>
  )
}

export default Administration
