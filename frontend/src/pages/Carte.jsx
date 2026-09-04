import { useEffect, useState } from 'react'
import {
  fetchCategoriesConsommation,
  fetchConsommations,
} from '../services/carteApi.js'

const emptyFilters = {
  categorieId: '',
}

function formatPrix(prix) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(prix)
}

function Carte() {
  const [categories, setCategories] = useState([])
  const [consommations, setConsommations] = useState([])
  const [filters, setFilters] = useState(emptyFilters)
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadCategories() {
      try {
        const data = await fetchCategoriesConsommation()
        if (!cancelled) {
          setCategories(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message)
        }
      }
    }

    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadConsommations() {
      setLoading(true)
      setError('')
      try {
        const data = await fetchConsommations(appliedFilters)
        if (!cancelled) {
          setConsommations(data)
        }
      } catch (err) {
        if (!cancelled) {
          setConsommations([])
          setError(err.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadConsommations()
    return () => {
      cancelled = true
    }
  }, [appliedFilters])

  function handleChange(event) {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    setAppliedFilters({ ...filters })
  }

  function handleReset() {
    setFilters(emptyFilters)
    setAppliedFilters(emptyFilters)
  }

  return (
    <section>
      <h1>Carte</h1>
      <p>Consommations proposées sur place. La commande se fait auprès du personnel.</p>

      <form className="filters" onSubmit={handleSubmit}>
        <label>
          Catégorie
          <select
            name="categorieId"
            value={filters.categorieId}
            onChange={handleChange}
          >
            <option value="">Toutes</option>
            {categories.map((categorie) => (
              <option
                key={categorie.categorie_consommation_id}
                value={categorie.categorie_consommation_id}
              >
                {categorie.libelle}
              </option>
            ))}
          </select>
        </label>
        <div className="filters-actions">
          <button type="submit">Filtrer</button>
          <button type="button" onClick={handleReset}>
            Réinitialiser
          </button>
        </div>
      </form>

      {loading ? <p>Chargement de la carte…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {!loading && !error && consommations.length === 0 ? (
        <p>Aucune consommation ne correspond à ces critères.</p>
      ) : null}

      <ul className="game-list">
        {consommations.map((consommation) => (
          <li key={consommation.consommation_id} className="game-card">
            <h2>{consommation.nom}</h2>
            <p className="game-types">{consommation.categorie.libelle}</p>
            {consommation.description ? <p>{consommation.description}</p> : null}
            {consommation.formats.length > 0 ? (
              <ul className="format-list">
                {consommation.formats.map((format) => (
                  <li key={format.format_consommation_id}>
                    <span>{format.libelle}</span>
                    <span>{formatPrix(format.prix)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Aucun tarif affiché pour le moment.</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Carte
