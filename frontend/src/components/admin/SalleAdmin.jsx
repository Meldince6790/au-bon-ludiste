import { useEffect, useState } from 'react'
import { fetchConsommations } from '../../services/carteApi.js'
import {
  addLigneCommande,
  addReglement,
  createCommande,
  deleteLigneCommande,
  fetchCommande,
  fetchCommandes,
  patchCommande,
  updateLigneCommande,
} from '../../services/commandesApi.js'
import {
  createModePaiement,
  fetchModesPaiement,
  updateModePaiement,
} from '../../services/modesPaiementApi.js'
import { createOccupation, fermerOccupation, fetchOccupations } from '../../services/occupationsApi.js'
import { createTable, fetchTables, updateTable } from '../../services/tablesApi.js'
import { formatPrix } from '../../utils/formatPrix.js'

const emptyWalkIn = {
  table_bar_id: '',
  nombre_personnes: '2',
}

const emptyTableForm = {
  numero: '',
  capacite: '4',
}

function SalleAdmin() {
  const [tables, setTables] = useState([])
  const [occupations, setOccupations] = useState([])
  const [commandesOuvertes, setCommandesOuvertes] = useState([])
  const [commande, setCommande] = useState(null)
  const [consommations, setConsommations] = useState([])
  const [modes, setModes] = useState([])
  const [walkIn, setWalkIn] = useState(emptyWalkIn)
  const [tableForm, setTableForm] = useState(emptyTableForm)
  const [tableEdits, setTableEdits] = useState({})
  const [modeForm, setModeForm] = useState({ libelle: '' })
  const [modeEdits, setModeEdits] = useState({})
  const [selectedOccupationId, setSelectedOccupationId] = useState(null)
  const [ligneForm, setLigneForm] = useState({ format_consommation_id: '', quantite: '1' })
  const [paiementForm, setPaiementForm] = useState({ mode_paiement_id: '', montant: '' })
  const [quantites, setQuantites] = useState({})
  const [pendingTableId, setPendingTableId] = useState(null)
  const [pendingCommandeCancel, setPendingCommandeCancel] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadSalle() {
    setLoading(true)
    setError('')
    try {
      const [tablesData, occupationsData, commandesData, consommationsData, modesData] =
        await Promise.all([
          fetchTables(),
          fetchOccupations({ ouvertes: true }),
          fetchCommandes({ statut: 'OUVERTE' }),
          fetchConsommations(),
          fetchModesPaiement(),
        ])
      setTables(tablesData)
      setOccupations(occupationsData)
      setCommandesOuvertes(commandesData)
      setConsommations(consommationsData)
      setModes(modesData)
      const nextTableEdits = {}
      for (const table of tablesData) {
        nextTableEdits[table.table_bar_id] = {
          numero: table.numero,
          capacite: String(table.capacite),
        }
      }
      setTableEdits(nextTableEdits)
      const nextModeEdits = {}
      for (const mode of modesData) {
        nextModeEdits[mode.mode_paiement_id] = { libelle: mode.libelle }
      }
      setModeEdits(nextModeEdits)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSalle()
  }, [])

  async function loadCommandeForOccupation(occupationId) {
    const list = await fetchCommandes({ occupationId })
    if (list.length === 0) {
      setCommande(null)
      setQuantites({})
      return
    }
    const detail = await fetchCommande(list[0].commande_id)
    setCommande(detail)
    const nextQuantites = {}
    for (const ligne of detail.lignes) {
      nextQuantites[ligne.ligne_commande_id] = String(ligne.quantite)
    }
    setQuantites(nextQuantites)
  }

  async function selectOccupation(occupationId) {
    setSelectedOccupationId(occupationId)
    setError('')
    setSuccess('')
    try {
      await loadCommandeForOccupation(occupationId)
    } catch (err) {
      setError(err.message)
    }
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
      await loadSalle()
      if (selectedOccupationId) {
        await loadCommandeForOccupation(selectedOccupationId)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const tablesLibresActives = tables.filter((table) => table.actif && !table.occupee)
  const modesActifs = modes.filter((mode) => mode.actif)
  const formatsVendables = consommations.flatMap((consommation) =>
    consommation.formats.map((format) => ({
      format_consommation_id: format.format_consommation_id,
      label: `${consommation.nom} — ${format.libelle} (${formatPrix(format.prix)})`,
    })),
  )
  const commandeOuverte = commande?.statut === 'OUVERTE'
  const resteZero = commande?.reste_a_payer === '0.00'
  const totalPositif = commande && commande.montant_total !== '0.00'
  const aucunPaiement = commande?.reglements.length === 0

  return (
    <section>
      <h2>Salle</h2>
      <p>Tables, occupations ouvertes, commandes et règlements.</p>

      {loading ? <p>Chargement de la salle…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h3>Gestion des tables</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          const capacite = Number.parseInt(tableForm.capacite, 10)
          runAction(async () => {
            await createTable({
              numero: tableForm.numero,
              capacite,
            })
            setTableForm(emptyTableForm)
          }, 'Table créée.')
        }}
      >
        <label>
          Numéro
          <input
            name="numero"
            value={tableForm.numero}
            maxLength={10}
            onChange={(event) =>
              setTableForm((current) => ({ ...current, numero: event.target.value }))
            }
            required
          />
        </label>
        <label>
          Capacité
          <input
            type="number"
            name="capacite"
            min="1"
            max="255"
            value={tableForm.capacite}
            onChange={(event) =>
              setTableForm((current) => ({ ...current, capacite: event.target.value }))
            }
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Créer la table'}
        </button>
      </form>

      {tables.length === 0 && !loading ? <p>Aucune table.</p> : null}
      <ul className="admin-list">
        {tables.map((table) => {
          const edit = tableEdits[table.table_bar_id] || {
            numero: table.numero,
            capacite: String(table.capacite),
          }
          return (
            <li key={table.table_bar_id} className="game-card">
              <h3>Table {table.numero}</h3>
              <p>
                {table.capacite} places · {table.actif ? 'active' : 'inactive'} ·{' '}
                {table.occupee ? 'occupée' : 'libre'}
              </p>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateTable(table.table_bar_id, {
                        numero: edit.numero,
                        capacite: Number.parseInt(edit.capacite, 10),
                      }),
                    'Table mise à jour.',
                  )
                }}
              >
                <label>
                  Numéro
                  <input
                    value={edit.numero}
                    maxLength={10}
                    disabled={busy}
                    onChange={(event) =>
                      setTableEdits((current) => ({
                        ...current,
                        [table.table_bar_id]: {
                          ...edit,
                          numero: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Capacité
                  <input
                    type="number"
                    min="1"
                    max="255"
                    value={edit.capacite}
                    disabled={busy}
                    onChange={(event) =>
                      setTableEdits((current) => ({
                        ...current,
                        [table.table_bar_id]: {
                          ...edit,
                          capacite: event.target.value,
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
              {pendingTableId === table.table_bar_id ? (
                <div className="filters-actions">
                  <p>
                    {table.actif
                      ? 'Désactiver cette table ?'
                      : 'Réactiver cette table ?'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setPendingTableId(null)
                      runAction(
                        () =>
                          updateTable(table.table_bar_id, {
                            actif: !table.actif,
                          }),
                        table.actif ? 'Table désactivée.' : 'Table activée.',
                      )
                    }}
                  >
                    Confirmer
                  </button>
                  <button type="button" onClick={() => setPendingTableId(null)}>
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingTableId(table.table_bar_id)}
                >
                  {table.actif ? 'Désactiver' : 'Activer'}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <h3>Occupations ouvertes</h3>
      {occupations.length === 0 && !loading ? (
        <p>Aucune table occupée pour le moment.</p>
      ) : null}
      <ul className="admin-list">
        {occupations.map((occupation) => {
          const commandeOccupation = commandesOuvertes.find(
            (item) => item.occupation_table_id === occupation.occupation_table_id,
          )
          return (
            <li key={occupation.occupation_table_id} className="game-card">
              <h3>Table {occupation.table.numero}</h3>
              <p>
                {occupation.nombre_personnes} personne
                {occupation.nombre_personnes > 1 ? 's' : ''}
                {occupation.reservation
                  ? ` · réservation n° ${occupation.reservation.reservation_id}`
                  : ' · walk-in'}
                {commandeOccupation
                  ? ` · commande ${commandeOccupation.statut}`
                  : ' · pas de commande'}
              </p>
              <div className="filters-actions">
                <button
                  type="button"
                  onClick={() => selectOccupation(occupation.occupation_table_id)}
                >
                  Gérer la commande
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      () => fermerOccupation(occupation.occupation_table_id),
                      'Occupation fermée. La table est de nouveau libre.',
                    )
                  }
                  disabled={busy}
                >
                  Fermer l’occupation
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <h3>Arrivée sans réservation</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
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
          runAction(async () => {
            await createOccupation({
              table_bar_id: tableBarId,
              nombre_personnes: nombrePersonnes,
            })
            setWalkIn(emptyWalkIn)
          }, 'Arrivée enregistrée.')
        }}
      >
        <label>
          Table
          <select
            name="table_bar_id"
            value={walkIn.table_bar_id}
            onChange={(event) =>
              setWalkIn((current) => ({ ...current, table_bar_id: event.target.value }))
            }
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
            onChange={(event) =>
              setWalkIn((current) => ({
                ...current,
                nombre_personnes: event.target.value,
              }))
            }
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Installer le groupe'}
        </button>
      </form>

      <h3>Commande</h3>
      {!selectedOccupationId ? (
        <p>Sélectionnez une occupation ouverte pour gérer sa commande.</p>
      ) : null}

      {selectedOccupationId && !commande ? (
        <p>
          Aucune commande sur cette occupation.{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(() => createCommande(selectedOccupationId), 'Commande ouverte.')
            }
          >
            Ouvrir une commande
          </button>
        </p>
      ) : null}

      {commande ? (
        <div className="game-card">
          <h3>
            Commande n° {commande.commande_id} · table {commande.occupation.table_numero} ·{' '}
            {commande.statut}
          </h3>
          <p>
            Total {formatPrix(commande.montant_total)} · payé {formatPrix(commande.total_paye)} ·
            reste {formatPrix(commande.reste_a_payer)}
          </p>

          <h4>Lignes</h4>
          {commande.lignes.length === 0 ? <p>Aucune ligne.</p> : null}
          <ul className="format-list">
            {commande.lignes.map((ligne) => (
              <li key={ligne.ligne_commande_id}>
                <span>
                  {ligne.consommation_nom} — {ligne.format_libelle} ×{' '}
                  <input
                    type="number"
                    min="1"
                    value={quantites[ligne.ligne_commande_id] ?? ligne.quantite}
                    disabled={!commandeOuverte || busy}
                    onChange={(event) =>
                      setQuantites((current) => ({
                        ...current,
                        [ligne.ligne_commande_id]: event.target.value,
                      }))
                    }
                  />{' '}
                  · {formatPrix(ligne.sous_total)}
                </span>
                <span className="filters-actions">
                  <button
                    type="button"
                    disabled={!commandeOuverte || busy}
                    onClick={() =>
                      runAction(() =>
                        updateLigneCommande(
                          commande.commande_id,
                          ligne.ligne_commande_id,
                          Number.parseInt(quantites[ligne.ligne_commande_id], 10),
                        ),
                      )
                    }
                  >
                    Maj.
                  </button>
                  <button
                    type="button"
                    disabled={!commandeOuverte || busy}
                    onClick={() =>
                      runAction(() =>
                        deleteLigneCommande(commande.commande_id, ligne.ligne_commande_id),
                      )
                    }
                  >
                    Retirer
                  </button>
                </span>
              </li>
            ))}
          </ul>

          <form
            className="filters"
            onSubmit={(event) => {
              event.preventDefault()
              const formatId = Number.parseInt(ligneForm.format_consommation_id, 10)
              const quantite = Number.parseInt(ligneForm.quantite, 10)
              runAction(async () => {
                await addLigneCommande(commande.commande_id, {
                  format_consommation_id: formatId,
                  quantite,
                })
                setLigneForm({ format_consommation_id: '', quantite: '1' })
              })
            }}
          >
            <label>
              Consommation
              <select
                value={ligneForm.format_consommation_id}
                disabled={!commandeOuverte || busy}
                onChange={(event) =>
                  setLigneForm((current) => ({
                    ...current,
                    format_consommation_id: event.target.value,
                  }))
                }
                required
              >
                <option value="">Choisir un format</option>
                {formatsVendables.map((format) => (
                  <option
                    key={format.format_consommation_id}
                    value={format.format_consommation_id}
                  >
                    {format.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantité
              <input
                type="number"
                min="1"
                value={ligneForm.quantite}
                disabled={!commandeOuverte || busy}
                onChange={(event) =>
                  setLigneForm((current) => ({
                    ...current,
                    quantite: event.target.value,
                  }))
                }
                required
              />
            </label>
            <button type="submit" disabled={!commandeOuverte || busy}>
              Ajouter
            </button>
          </form>

          <h4>Règlements</h4>
          {commande.reglements.length === 0 ? <p>Aucun règlement.</p> : null}
          <ul className="format-list">
            {commande.reglements.map((reglement) => (
              <li key={reglement.reglement_id}>
                <span>{reglement.mode_libelle}</span>
                <span>{formatPrix(reglement.montant)}</span>
              </li>
            ))}
          </ul>

          <form
            className="filters"
            onSubmit={(event) => {
              event.preventDefault()
              runAction(async () => {
                await addReglement(commande.commande_id, {
                  mode_paiement_id: Number.parseInt(paiementForm.mode_paiement_id, 10),
                  montant: paiementForm.montant,
                })
                setPaiementForm({ mode_paiement_id: '', montant: '' })
              }, 'Règlement enregistré.')
            }}
          >
            <label>
              Mode
              <select
                value={paiementForm.mode_paiement_id}
                disabled={!commandeOuverte || busy || !totalPositif}
                onChange={(event) =>
                  setPaiementForm((current) => ({
                    ...current,
                    mode_paiement_id: event.target.value,
                  }))
                }
                required
              >
                <option value="">Choisir</option>
                {modesActifs.map((mode) => (
                  <option key={mode.mode_paiement_id} value={mode.mode_paiement_id}>
                    {mode.libelle}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Montant
              <input
                type="text"
                inputMode="decimal"
                placeholder={commande.reste_a_payer}
                value={paiementForm.montant}
                disabled={!commandeOuverte || busy || !totalPositif}
                onChange={(event) =>
                  setPaiementForm((current) => ({
                    ...current,
                    montant: event.target.value,
                  }))
                }
                required
              />
            </label>
            <button
              type="submit"
              disabled={!commandeOuverte || busy || !totalPositif || resteZero}
            >
              Encaisser
            </button>
          </form>

          <div className="filters-actions">
            <button
              type="button"
              disabled={!commandeOuverte || busy || !totalPositif || !resteZero}
              onClick={() =>
                runAction(
                  () => patchCommande(commande.commande_id, { action: 'CLOTURER' }),
                  'Commande clôturée.',
                )
              }
            >
              Clôturer
            </button>
            {pendingCommandeCancel ? (
              <>
                <p>Annuler cette commande ?</p>
                <button
                  type="button"
                  disabled={!commandeOuverte || busy || !aucunPaiement}
                  onClick={() => {
                    setPendingCommandeCancel(false)
                    runAction(
                      () => patchCommande(commande.commande_id, { action: 'ANNULER' }),
                      'Commande annulée.',
                    )
                  }}
                >
                  Confirmer l’annulation
                </button>
                <button type="button" onClick={() => setPendingCommandeCancel(false)}>
                  Retour
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!commandeOuverte || busy || !aucunPaiement}
                onClick={() => setPendingCommandeCancel(true)}
              >
                Annuler la commande
              </button>
            )}
          </div>
        </div>
      ) : null}

      <h3>Modes de paiement</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createModePaiement({ libelle: modeForm.libelle })
            setModeForm({ libelle: '' })
          }, 'Mode de paiement créé.')
        }}
      >
        <label>
          Libellé
          <input
            value={modeForm.libelle}
            maxLength={80}
            onChange={(event) => setModeForm({ libelle: event.target.value })}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          Ajouter un mode
        </button>
      </form>
      {modes.length === 0 && !loading ? <p>Aucun mode de paiement.</p> : null}
      <ul className="admin-list">
        {modes.map((mode) => {
          const edit = modeEdits[mode.mode_paiement_id] || { libelle: mode.libelle }
          return (
            <li key={mode.mode_paiement_id} className="game-card">
              <p>
                {mode.libelle} · {mode.actif ? 'actif' : 'inactif'}
              </p>
              <form
                className="filters"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction(
                    () =>
                      updateModePaiement(mode.mode_paiement_id, {
                        libelle: edit.libelle,
                      }),
                    'Mode de paiement mis à jour.',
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
                      setModeEdits((current) => ({
                        ...current,
                        [mode.mode_paiement_id]: { libelle: event.target.value },
                      }))
                    }
                    required
                  />
                </label>
                <button type="submit" disabled={busy}>
                  Enregistrer
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () =>
                        updateModePaiement(mode.mode_paiement_id, {
                          actif: !mode.actif,
                        }),
                      mode.actif ? 'Mode désactivé.' : 'Mode activé.',
                    )
                  }
                >
                  {mode.actif ? 'Désactiver' : 'Activer'}
                </button>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default SalleAdmin
