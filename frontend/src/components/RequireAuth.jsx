import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function RequireAuth({ children }) {
  const { authenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p>Chargement de la session…</p>
  }

  if (!authenticated) {
    return <Navigate to="/connexion" replace state={{ from: location }} />
  }

  return children
}

export default RequireAuth
