import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError } from '../services/apiClient.js'

function Connexion() {
  const { authenticated, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (loading) {
    return <p>Chargement de la session…</p>
  }

  if (authenticated) {
    return <Navigate to="/administration" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      const next = location.state?.from?.pathname || '/administration'
      navigate(next, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        setError(err.message)
      } else {
        setError('Identifiants invalides')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h1>Connexion du personnel</h1>
      <p>Accès réservé aux employés et administrateurs. Pas d’inscription.</p>

      {error ? <p className="error-message">{error}</p> : null}

      <form className="reservation-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </section>
  )
}

export default Connexion
