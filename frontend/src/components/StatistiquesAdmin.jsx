import { useEffect, useState } from 'react'
import {
  createSnapshot,
  getSnapshots,
  getStatistiques,
} from '../services/statistiquesApi.js'

function formatMoney(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(Number(value))
}

function formatPercent(value) {
  return `${value} %`
}

function formatGeneratedAt(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return date.toLocaleString('fr-FR')
}

function StatistiquesAdmin() {
  const [dateDebut, setDateDebut] = useState('')
  const [dateFin, setDateFin] = useState('')
  const [stats, setStats] = useState(null)
  const [snapshots, setSnapshots] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadHistory()
  }, [])

  async function loadHistory() {
    setLoadingHistory(true)
    try {
      const list = await getSnapshots()
      setSnapshots(list)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingHistory(false)
    }
  }

  async function handleCalculer(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const result = await getStatistiques(dateDebut, dateFin)
      setStats(result)
      await loadHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSnapshot() {
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      await createSnapshot(dateDebut, dateFin)
      const result = await getStatistiques(dateDebut, dateFin)
      setStats(result)
      await loadHistory()
      setSuccess('Snapshot enregistré.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="personnel-section">
      <h2>Statistiques</h2>
      <p>
        Indicateurs calculés en temps réel depuis MariaDB pour une période civile
        inclusive. L’historique MongoDB est optionnel.
      </p>

      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <form className="reservation-form" onSubmit={handleCalculer}>
        <label>
          Date début
          <input
            type="date"
            value={dateDebut}
            onChange={(event) => setDateDebut(event.target.value)}
            required
          />
        </label>
        <label>
          Date fin
          <input
            type="date"
            value={dateFin}
            onChange={(event) => setDateFin(event.target.value)}
            required
          />
        </label>
        <div className="filters-actions">
          <button type="submit" disabled={loading}>
            {loading ? 'Calcul…' : 'Calculer'}
          </button>
          <button
            type="button"
            disabled={loading || !dateDebut || !dateFin}
            onClick={handleSnapshot}
          >
            Enregistrer un snapshot
          </button>
        </div>
      </form>

      {stats ? (
        <>
          <p>
            Période du {stats.periode.date_debut} au {stats.periode.date_fin}
          </p>
          <ul className="kpi-grid">
            <li className="game-card">
              <h3>Chiffre d’affaires</h3>
              <p className="kpi-value">{formatMoney(stats.chiffre_affaires)}</p>
            </li>
            <li className="game-card">
              <h3>Réservations</h3>
              <p className="kpi-value">{stats.nombre_reservations}</p>
            </li>
            <li className="game-card">
              <h3>Taux d’occupation</h3>
              <p className="kpi-value">{formatPercent(stats.taux_occupation)}</p>
            </li>
            <li className="game-card">
              <h3>Taux d’annulation</h3>
              <p className="kpi-value">{formatPercent(stats.taux_annulation)}</p>
            </li>
            <li className="game-card">
              <h3>Taux de no-show</h3>
              <p className="kpi-value">{formatPercent(stats.taux_no_show)}</p>
            </li>
            <li className="game-card">
              <h3>Panier moyen</h3>
              <p className="kpi-value">{formatMoney(stats.panier_moyen)}</p>
            </li>
          </ul>

          <h3>CA par catégorie</h3>
          {stats.chiffre_affaires_par_categorie.length === 0 ? (
            <p>Aucun chiffre d’affaires sur la période.</p>
          ) : (
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Catégorie</th>
                  <th>Chiffre d’affaires</th>
                </tr>
              </thead>
              <tbody>
                {stats.chiffre_affaires_par_categorie.map((ligne) => (
                  <tr key={ligne.categorie_id}>
                    <td>{ligne.libelle}</td>
                    <td>{formatMoney(ligne.chiffre_affaires)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      ) : null}

      <h3>Historique des snapshots</h3>
      {loadingHistory ? <p>Chargement de l’historique…</p> : null}
      {snapshots.length === 0 && !loadingHistory ? (
        <p>Aucun snapshot enregistré.</p>
      ) : (
        <ul className="admin-list">
          {snapshots.map((snapshot) => (
            <li key={snapshot.snapshot_id} className="game-card">
              <h3>
                {snapshot.periode.date_debut} → {snapshot.periode.date_fin}
              </h3>
              <p>
                Généré le {formatGeneratedAt(snapshot.generated_at)} · CA{' '}
                {formatMoney(snapshot.chiffre_affaires)} · occupation{' '}
                {formatPercent(snapshot.taux_occupation)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default StatistiquesAdmin
