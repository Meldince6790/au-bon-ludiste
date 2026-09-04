import { useEffect, useState } from 'react'
import {
  createUtilisateur,
  fetchUtilisateurs,
  updateUtilisateur,
} from '../services/utilisateursApi.js'

const emptyCreate = {
  nom: '',
  prenom: '',
  email: '',
  password: '',
}

function roleLabel(role) {
  return role === 'ADMINISTRATEUR' ? 'Administrateur' : 'Employé'
}

function PersonnelAdmin() {
  const [utilisateurs, setUtilisateurs] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [createForm, setCreateForm] = useState(emptyCreate)
  const [edits, setEdits] = useState({})

  async function loadPersonnel() {
    setLoading(true)
    setError('')
    try {
      const list = await fetchUtilisateurs()
      setUtilisateurs(list)
      const nextEdits = {}
      for (const utilisateur of list) {
        nextEdits[utilisateur.utilisateur_id] = {
          nom: utilisateur.nom,
          prenom: utilisateur.prenom,
          email: utilisateur.email,
          password: '',
        }
      }
      setEdits(nextEdits)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPersonnel()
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
      await loadPersonnel()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="personnel-section">
      <h2>Personnel</h2>
      <p>Gestion des comptes employés. Le rôle n’est pas modifiable ici.</p>

      {loading ? <p>Chargement du personnel…</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {success ? <p className="success-message">{success}</p> : null}

      <h3>Créer un employé</h3>
      <form
        className="reservation-form"
        onSubmit={(event) => {
          event.preventDefault()
          runAction(async () => {
            await createUtilisateur(createForm)
            setCreateForm(emptyCreate)
          }, 'Employé créé.')
        }}
      >
        <label>
          Nom
          <input
            value={createForm.nom}
            onChange={(event) =>
              setCreateForm((current) => ({ ...current, nom: event.target.value }))
            }
            required
          />
        </label>
        <label>
          Prénom
          <input
            value={createForm.prenom}
            onChange={(event) =>
              setCreateForm((current) => ({ ...current, prenom: event.target.value }))
            }
            required
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={createForm.email}
            onChange={(event) =>
              setCreateForm((current) => ({ ...current, email: event.target.value }))
            }
            required
          />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            minLength={8}
            value={createForm.password}
            onChange={(event) =>
              setCreateForm((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Créer l’employé'}
        </button>
      </form>

      <ul className="admin-list">
        {utilisateurs.map((utilisateur) => {
          const edit = edits[utilisateur.utilisateur_id] || {
            nom: utilisateur.nom,
            prenom: utilisateur.prenom,
            email: utilisateur.email,
            password: '',
          }
          return (
            <li key={utilisateur.utilisateur_id} className="game-card">
              <h3>
                {utilisateur.prenom} {utilisateur.nom}
              </h3>
              <p>
                {utilisateur.email} · {roleLabel(utilisateur.role)} ·{' '}
                {utilisateur.actif ? 'actif' : 'inactif'}
              </p>
              <form
                className="reservation-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  const payload = {
                    nom: edit.nom,
                    prenom: edit.prenom,
                    email: edit.email,
                  }
                  if (edit.password) {
                    payload.password = edit.password
                  }
                  runAction(
                    () => updateUtilisateur(utilisateur.utilisateur_id, payload),
                    'Employé mis à jour.',
                  )
                }}
              >
                <label>
                  Nom
                  <input
                    value={edit.nom}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [utilisateur.utilisateur_id]: {
                          ...edit,
                          nom: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Prénom
                  <input
                    value={edit.prenom}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [utilisateur.utilisateur_id]: {
                          ...edit,
                          prenom: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={edit.email}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [utilisateur.utilisateur_id]: {
                          ...edit,
                          email: event.target.value,
                        },
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Nouveau mot de passe
                  <input
                    type="password"
                    minLength={8}
                    value={edit.password}
                    onChange={(event) =>
                      setEdits((current) => ({
                        ...current,
                        [utilisateur.utilisateur_id]: {
                          ...edit,
                          password: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
                <div className="filters-actions">
                  <button type="submit" disabled={busy}>
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () =>
                          updateUtilisateur(utilisateur.utilisateur_id, {
                            actif: !utilisateur.actif,
                          }),
                        utilisateur.actif ? 'Compte désactivé.' : 'Compte réactivé.',
                      )
                    }
                  >
                    {utilisateur.actif ? 'Désactiver' : 'Réactiver'}
                  </button>
                </div>
              </form>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default PersonnelAdmin
