import { useEffect, useState } from 'react'
import {
  createCategorieConsommation,
  createConsommation,
  createFormatConsommation,
  fetchCategoriesConsommationGestion,
  fetchConsommationsGestion,
  updateCategorieConsommation,
  updateConsommation,
  updateFormatConsommation,
} from '../../services/carteApi.js'
import { formatPrix, prixToInput } from '../../utils/formatPrix.js'

const emptyConsommation = {
  nom: '',
  description: '',
  disponible: false,
  categorie_consommation_id: '',
}

const emptyFormat = {
  libelle: '',
  prix: '',
  actif: true,
}

function CarteAdmin() {
  const [categories, setCategories] = useState([])
  const [consommations, setConsommations] = useState([])
  const [categorieForm, setCategorieForm] = useState({ libelle: '' })
  const [categorieEdits, setCategorieEdits] = useState({})
  const [createForm, setCreateForm] = useState(emptyConsommation)
  const [consommationEdits, setConsommationEdits] = useState({})
  const [formatCreates, setFormatCreates] = useState({})
  const [formatEdits, setFormatEdits] = useState({})
  const [pendingCategorieId, setPendingCategorieId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadCarte() {
    setLoading(true)
    setError('')
    try {
      const [categoriesData, consommationsData] = await Promise.all([
        fetchCategoriesConsommationGestion(),
        fetchConsommationsGestion(),
      ])
      setCategories(categoriesData)
      setConsommations(consommationsData)
      const nextCategorieEdits = {}
      for (const categorie of categoriesData) {
        nextCategorieEdits[categorie.categorie_consommation_id] = {
          libelle: categorie.libelle,
        }
      }
      setCategorieEdits(nextCategorieEdits)
      const nextConsommationEdits = {}
      const nextFormatCreates = {}
      const nextFormatEdits = {}
      for (const consommation of consommationsData) {
        nextConsommationEdits[consommation.consommation_id] = {
          nom: consommation.nom,
          description: consommation.description || '',
          disponible: consommation.disponible,
          categorie_consommation_id: String(
            consommation.categorie.categorie_consommation_id,
          ),
        }
        nextFormatCreates[consommation.consommation_id] = { ...emptyFormat }
        for (const format of consommation.formats) {
          nextFormatEdits[format.format_consommation_id] = {
            libelle: format.libelle,
            prix: prixToInput(format.prix),
            actif: format.actif,
          }
        }
      }
      setConsommationEdits(nextConsommationEdits)
      setFormatCreates(nextFormatCreates)
      setFormatEdits(nextFormatEdits)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCarte()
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
      await loadCarte()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h2>Carte</h2>
      <p>
        Catégories, consommations et formats. Une consommation disponible doit avoir au moins
        un format actif.
      </p>

      {loading ? <p>Chargement de la carte…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h3>Catégories</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createCategorieConsommation({ libelle: categorieForm.libelle })
            setCategorieForm({ libelle: '' })
          }, 'Catégorie créée.')
        }}
      >
        <label>
          Libellé
          <input
            value={categorieForm.libelle}
            maxLength={80}
            onChange={(event) => setCategorieForm({ libelle: event.target.value })}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          Créer une catégorie
        </button>
      </form>

      {categories.length === 0 && !loading ? <p>Aucune catégorie.</p> : null}
      <ul className="admin-list">
        {categories.map((categorie) => {
          const edit = categorieEdits[categorie.categorie_consommation_id] || {
            libelle: categorie.libelle,
          }
          return (
            <li key={categorie.categorie_consommation_id} className="game-card">
              <p>
                {categorie.libelle} · {categorie.actif ? 'active' : 'inactive'}
              </p>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateCategorieConsommation(categorie.categorie_consommation_id, {
                        libelle: edit.libelle,
                      }),
                    'Catégorie mise à jour.',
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
                      setCategorieEdits((current) => ({
                        ...current,
                        [categorie.categorie_consommation_id]: {
                          libelle: event.target.value,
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
              {pendingCategorieId === categorie.categorie_consommation_id ? (
                <div className="filters-actions">
                  <p>
                    {categorie.actif
                      ? 'Désactiver cette catégorie ?'
                      : 'Réactiver cette catégorie ?'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setPendingCategorieId(null)
                      runAction(
                        () =>
                          updateCategorieConsommation(categorie.categorie_consommation_id, {
                            actif: !categorie.actif,
                          }),
                        categorie.actif ? 'Catégorie désactivée.' : 'Catégorie activée.',
                      )
                    }}
                  >
                    Confirmer
                  </button>
                  <button type="button" onClick={() => setPendingCategorieId(null)}>
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingCategorieId(categorie.categorie_consommation_id)}
                >
                  {categorie.actif ? 'Désactiver' : 'Activer'}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <h3>Nouvelle consommation</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createConsommation({
              nom: createForm.nom,
              description: createForm.description,
              disponible: createForm.disponible,
              categorie_consommation_id: Number.parseInt(
                createForm.categorie_consommation_id,
                10,
              ),
            })
            setCreateForm(emptyConsommation)
          }, 'Consommation créée.')
        }}
      >
        <ConsommationFields
          form={createForm}
          categories={categories}
          disabled={busy}
          onChange={setCreateForm}
        />
        <button type="submit" disabled={busy}>
          Créer la consommation
        </button>
      </form>

      <h3>Consommations</h3>
      {consommations.length === 0 && !loading ? <p>Aucune consommation.</p> : null}
      <ul className="admin-list">
        {consommations.map((consommation) => {
          const form = consommationEdits[consommation.consommation_id] || {
            nom: consommation.nom,
            description: consommation.description || '',
            disponible: consommation.disponible,
            categorie_consommation_id: String(
              consommation.categorie.categorie_consommation_id,
            ),
          }
          const formatCreate = formatCreates[consommation.consommation_id] || {
            ...emptyFormat,
          }
          return (
            <li key={consommation.consommation_id} className="game-card">
              <h3>
                {consommation.nom} · {consommation.disponible ? 'disponible' : 'indisponible'} ·{' '}
                {consommation.categorie.libelle}
              </h3>
              <form
                className="reservation-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateConsommation(consommation.consommation_id, {
                        nom: form.nom,
                        description: form.description,
                        disponible: form.disponible,
                        categorie_consommation_id: Number.parseInt(
                          form.categorie_consommation_id,
                          10,
                        ),
                      }),
                    'Consommation mise à jour.',
                  )
                }}
              >
                <ConsommationFields
                  form={form}
                  categories={categories}
                  disabled={busy}
                  onChange={(next) =>
                    setConsommationEdits((current) => ({
                      ...current,
                      [consommation.consommation_id]: next,
                    }))
                  }
                />
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
              </form>

              <h4>Formats</h4>
              {consommation.formats.length === 0 ? <p>Aucun format.</p> : null}
              <ul className="admin-list">
                {consommation.formats.map((format) => {
                  const edit = formatEdits[format.format_consommation_id] || {
                    libelle: format.libelle,
                    prix: prixToInput(format.prix),
                    actif: format.actif,
                  }
                  return (
                    <li key={format.format_consommation_id}>
                      <p>
                        {format.libelle} · {formatPrix(format.prix)} ·{' '}
                        {format.actif ? 'actif' : 'inactif'}
                      </p>
                      <form
                        className="filters"
                        onSubmit={(event) => {
                          event.preventDefault()
                          runAction(
                            () =>
                              updateFormatConsommation(format.format_consommation_id, {
                                libelle: edit.libelle,
                                prix: edit.prix,
                                actif: edit.actif,
                              }),
                            'Format mis à jour.',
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
                              setFormatEdits((current) => ({
                                ...current,
                                [format.format_consommation_id]: {
                                  ...edit,
                                  libelle: event.target.value,
                                },
                              }))
                            }
                            required
                          />
                        </label>
                        <label>
                          Prix
                          <input
                            type="text"
                            inputMode="decimal"
                            value={edit.prix}
                            disabled={busy}
                            onChange={(event) =>
                              setFormatEdits((current) => ({
                                ...current,
                                [format.format_consommation_id]: {
                                  ...edit,
                                  prix: event.target.value,
                                },
                              }))
                            }
                            required
                          />
                        </label>
                        <label className="admin-check">
                          <input
                            type="checkbox"
                            checked={edit.actif}
                            disabled={busy}
                            onChange={(event) =>
                              setFormatEdits((current) => ({
                                ...current,
                                [format.format_consommation_id]: {
                                  ...edit,
                                  actif: event.target.checked,
                                },
                              }))
                            }
                          />
                          Actif
                        </label>
                        <button type="submit" disabled={busy}>
                          Enregistrer le format
                        </button>
                      </form>
                    </li>
                  )
                })}
              </ul>

              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(async () => {
                    await createFormatConsommation(consommation.consommation_id, {
                      libelle: formatCreate.libelle,
                      prix: formatCreate.prix,
                      actif: formatCreate.actif,
                    })
                  }, 'Format créé.')
                }}
              >
                <label>
                  Nouveau format
                  <input
                    value={formatCreate.libelle}
                    maxLength={80}
                    disabled={busy}
                    onChange={(event) =>
                      setFormatCreates((current) => ({
                        ...current,
                        [consommation.consommation_id]: {
                          ...formatCreate,
                          libelle: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Prix
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatCreate.prix}
                    disabled={busy}
                    onChange={(event) =>
                      setFormatCreates((current) => ({
                        ...current,
                        [consommation.consommation_id]: {
                          ...formatCreate,
                          prix: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={formatCreate.actif}
                    disabled={busy}
                    onChange={(event) =>
                      setFormatCreates((current) => ({
                        ...current,
                        [consommation.consommation_id]: {
                          ...formatCreate,
                          actif: event.target.checked,
                        },
                      }))
                    }
                  />
                  Actif
                </label>
                <button type="submit" disabled={busy}>
                  Ajouter le format
                </button>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ConsommationFields({ form, categories, disabled, onChange }) {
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
        Catégorie
        <select
          value={form.categorie_consommation_id}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...form, categorie_consommation_id: event.target.value })
          }
          required
        >
          <option value="">Choisir une catégorie</option>
          {categories.map((categorie) => (
            <option
              key={categorie.categorie_consommation_id}
              value={categorie.categorie_consommation_id}
            >
              {categorie.libelle}
              {categorie.actif ? '' : ' (inactive)'}
            </option>
          ))}
        </select>
      </label>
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

export default CarteAdmin
