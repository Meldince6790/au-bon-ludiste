import { useEffect, useState } from 'react'
import {
  createJeu,
  createTypeJeu,
  fetchJeuxGestion,
  fetchTypesJeuGestion,
  updateJeu,
  updateTypeJeu,
} from '../../services/ludothequeApi.js'

const emptyJeu = {
  nom: '',
  description: '',
  age_minimum: '8',
  joueurs_min: '2',
  joueurs_max: '4',
  duree_moyenne: '30',
  disponible: false,
  type_ids: [],
}

function jeuToForm(jeu) {
  return {
    nom: jeu.nom,
    description: jeu.description || '',
    age_minimum: String(jeu.age_minimum),
    joueurs_min: String(jeu.joueurs_min),
    joueurs_max: String(jeu.joueurs_max),
    duree_moyenne: String(jeu.duree_moyenne),
    disponible: jeu.disponible,
    type_ids: (jeu.types || []).map((type) => type.type_jeu_id),
  }
}

function jeuPayload(form) {
  return {
    nom: form.nom,
    description: form.description,
    age_minimum: Number.parseInt(form.age_minimum, 10),
    joueurs_min: Number.parseInt(form.joueurs_min, 10),
    joueurs_max: Number.parseInt(form.joueurs_max, 10),
    duree_moyenne: Number.parseInt(form.duree_moyenne, 10),
    disponible: form.disponible,
    type_ids: form.type_ids,
  }
}

function LudothequeAdmin() {
  const [types, setTypes] = useState([])
  const [jeux, setJeux] = useState([])
  const [typeForm, setTypeForm] = useState({ libelle: '' })
  const [typeEdits, setTypeEdits] = useState({})
  const [createForm, setCreateForm] = useState(emptyJeu)
  const [jeuEdits, setJeuEdits] = useState({})
  const [pendingTypeId, setPendingTypeId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadCatalogue() {
    setLoading(true)
    setError('')
    try {
      const [typesData, jeuxData] = await Promise.all([
        fetchTypesJeuGestion(),
        fetchJeuxGestion(),
      ])
      setTypes(typesData)
      setJeux(jeuxData)
      const nextTypeEdits = {}
      for (const type of typesData) {
        nextTypeEdits[type.type_jeu_id] = { libelle: type.libelle }
      }
      setTypeEdits(nextTypeEdits)
      const nextJeuEdits = {}
      for (const jeu of jeuxData) {
        nextJeuEdits[jeu.jeu_id] = jeuToForm(jeu)
      }
      setJeuEdits(nextJeuEdits)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCatalogue()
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
      await loadCatalogue()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function toggleTypeId(form, typeId) {
    const hasType = form.type_ids.includes(typeId)
    return {
      ...form,
      type_ids: hasType
        ? form.type_ids.filter((id) => id !== typeId)
        : [...form.type_ids, typeId],
    }
  }

  return (
    <section>
      <h2>Ludothèque</h2>
      <p>Gestion des types et des jeux. Un jeu disponible doit avoir au moins un type.</p>

      {loading ? <p>Chargement de la ludothèque…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h3>Types de jeu</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createTypeJeu({ libelle: typeForm.libelle })
            setTypeForm({ libelle: '' })
          }, 'Type créé.')
        }}
      >
        <label>
          Libellé
          <input
            value={typeForm.libelle}
            maxLength={80}
            onChange={(event) => setTypeForm({ libelle: event.target.value })}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          Créer un type
        </button>
      </form>

      {types.length === 0 && !loading ? <p>Aucun type.</p> : null}
      <ul className="admin-list">
        {types.map((type) => {
          const edit = typeEdits[type.type_jeu_id] || { libelle: type.libelle }
          return (
            <li key={type.type_jeu_id} className="game-card">
              <p>
                {type.libelle} · {type.actif ? 'actif' : 'inactif'}
              </p>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateTypeJeu(type.type_jeu_id, {
                        libelle: edit.libelle,
                      }),
                    'Type mis à jour.',
                  )
                }}
              >
                <label>
                  Libellé
                  <input
                    value={edit.libelle}
                    maxLength={80}
                    disabled={busy}
                    onChange={(event) =>
                      setTypeEdits((current) => ({
                        ...current,
                        [type.type_jeu_id]: { libelle: event.target.value },
                      }))
                    }
                    required
                  />
                </label>
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
              </form>
              {pendingTypeId === type.type_jeu_id ? (
                <div className="filters-actions">
                  <p>{type.actif ? 'Désactiver ce type ?' : 'Réactiver ce type ?'}</p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setPendingTypeId(null)
                      runAction(
                        () =>
                          updateTypeJeu(type.type_jeu_id, {
                            actif: !type.actif,
                          }),
                        type.actif ? 'Type désactivé.' : 'Type activé.',
                      )
                    }}
                  >
                    Confirmer
                  </button>
                  <button type="button" onClick={() => setPendingTypeId(null)}>
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingTypeId(type.type_jeu_id)}
                >
                  {type.actif ? 'Désactiver' : 'Activer'}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <h3>Nouveau jeu</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createJeu(jeuPayload(createForm))
            setCreateForm(emptyJeu)
          }, 'Jeu créé.')
        }}
      >
        <JeuFields
          form={createForm}
          types={types}
          disabled={busy}
          onChange={setCreateForm}
          onToggleType={(typeId) => setCreateForm((current) => toggleTypeId(current, typeId))}
        />
        <button type="submit" disabled={busy}>
          Créer le jeu
        </button>
      </form>

      <h3>Jeux</h3>
      {jeux.length === 0 && !loading ? <p>Aucun jeu.</p> : null}
      <ul className="admin-list">
        {jeux.map((jeu) => {
          const form = jeuEdits[jeu.jeu_id] || jeuToForm(jeu)
          return (
            <li key={jeu.jeu_id} className="game-card">
              <h3>
                {jeu.nom} · {jeu.disponible ? 'disponible' : 'indisponible'}
              </h3>
              <form
                className="reservation-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () => updateJeu(jeu.jeu_id, jeuPayload(form)),
                    'Jeu mis à jour.',
                  )
                }}
              >
                <JeuFields
                  form={form}
                  types={types}
                  disabled={busy}
                  onChange={(next) =>
                    setJeuEdits((current) => ({
                      ...current,
                      [jeu.jeu_id]: next,
                    }))
                  }
                  onToggleType={(typeId) =>
                    setJeuEdits((current) => ({
                      ...current,
                      [jeu.jeu_id]: toggleTypeId(form, typeId),
                    }))
                  }
                />
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function JeuFields({ form, types, disabled, onChange, onToggleType }) {
  return (
    <>
      <label>
        Nom
        <input
          value={form.nom}
          maxLength={150}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, nom: event.target.value })}
          required
        />
      </label>
      <label>
        Description
        <textarea
          value={form.description}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, description: event.target.value })}
          rows={3}
        />
      </label>
      <label>
        Âge minimum
        <input
          type="number"
          min="0"
          max="99"
          value={form.age_minimum}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, age_minimum: event.target.value })}
          required
        />
      </label>
      <label>
        Joueurs minimum
        <input
          type="number"
          min="1"
          max="99"
          value={form.joueurs_min}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, joueurs_min: event.target.value })}
          required
        />
      </label>
      <label>
        Joueurs maximum
        <input
          type="number"
          min="1"
          max="99"
          value={form.joueurs_max}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, joueurs_max: event.target.value })}
          required
        />
      </label>
      <label>
        Durée moyenne (minutes)
        <input
          type="number"
          min="0"
          value={form.duree_moyenne}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, duree_moyenne: event.target.value })}
          required
        />
      </label>
      <fieldset className="admin-fieldset">
        <legend>Types</legend>
        {types.length === 0 ? <p>Aucun type disponible.</p> : null}
        {types.map((type) => (
          <label key={type.type_jeu_id} className="admin-check">
            <input
              type="checkbox"
              checked={form.type_ids.includes(type.type_jeu_id)}
              disabled={disabled}
              onChange={() => onToggleType(type.type_jeu_id)}
            />
            {type.libelle}
            {type.actif ? '' : ' (inactif)'}
          </label>
        ))}
      </fieldset>
      <label className="admin-check">
        <input
          type="checkbox"
          checked={form.disponible}
          disabled={disabled}
          onChange={(event) => onChange({ ...form, disponible: event.target.checked })}
        />
        Disponible
      </label>
    </>
  )
}

export default LudothequeAdmin
