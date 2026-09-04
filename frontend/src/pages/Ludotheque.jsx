import { useEffect, useState } from 'react'
import { fetchJeux, fetchTypesJeu } from '../services/ludothequeApi.js'

const emptyFilters = {
  typeId: '',
  age: '',
  joueursMin: '',
  joueursMax: '',
  dureeMax: '',
}

function Ludotheque() {
  const [types, setTypes] = useState([])
  const [jeux, setJeux] = useState([])
  const [filters, setFilters] = useState(emptyFilters)
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadTypes() {
      try {
        const data = await fetchTypesJeu()
        if (!cancelled) {
          setTypes(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message)
        }
      }
    }

    loadTypes()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadJeux() {
      setLoading(true)
      setError('')
      try {
        const data = await fetchJeux(appliedFilters)
        if (!cancelled) {
          setJeux(data)
        }
      } catch (err) {
        if (!cancelled) {
          setJeux([])
          setError(err.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadJeux()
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
      <h1>Ludothèque</h1>
      <p>Jeux disponibles à consulter sur place.</p>

      <form className="filters" onSubmit={handleSubmit}>
        <label>
          Type
          <select name="typeId" value={filters.typeId} onChange={handleChange}>
            <option value="">Tous</option>
            {types.map((type) => (
              <option key={type.type_jeu_id} value={type.type_jeu_id}>
                {type.libelle}
              </option>
            ))}
          </select>
        </label>
        <label>
          Âge
          <input
            type="number"
            name="age"
            min="0"
            value={filters.age}
            onChange={handleChange}
          />
        </label>
        <label>
          Joueurs min.
          <input
            type="number"
            name="joueursMin"
            min="1"
            value={filters.joueursMin}
            onChange={handleChange}
          />
        </label>
        <label>
          Joueurs max.
          <input
            type="number"
            name="joueursMax"
            min="1"
            value={filters.joueursMax}
            onChange={handleChange}
          />
        </label>
        <label>
          Durée max. (min)
          <input
            type="number"
            name="dureeMax"
            min="0"
            value={filters.dureeMax}
            onChange={handleChange}
          />
        </label>
        <div className="filters-actions">
          <button type="submit">Filtrer</button>
          <button type="button" onClick={handleReset}>
            Réinitialiser
          </button>
        </div>
      </form>

      {loading ? <p>Chargement de la ludothèque…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {!loading && !error && jeux.length === 0 ? (
        <p>Aucun jeu ne correspond à ces critères.</p>
      ) : null}

      <ul className="game-list">
        {jeux.map((jeu) => (
          <li key={jeu.jeu_id} className="game-card">
            <h2>{jeu.nom}</h2>
            {jeu.description ? <p>{jeu.description}</p> : null}
            <p>
              {jeu.joueurs_min}–{jeu.joueurs_max} joueurs · dès {jeu.age_minimum}{' '}
              ans · {jeu.duree_moyenne} min
            </p>
            {jeu.types.length > 0 ? (
              <p className="game-types">
                {jeu.types.map((type) => type.libelle).join(' · ')}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Ludotheque
