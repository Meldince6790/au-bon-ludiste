import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const publicLinks = [
  { to: '/', label: 'Accueil' },
  { to: '/ludotheque', label: 'Ludothèque' },
  { to: '/carte', label: 'Carte' },
  { to: '/reservation', label: 'Réservation' },
]

function Header() {
  const { authenticated, loading } = useAuth()

  const links = [
    ...publicLinks,
    authenticated
      ? { to: '/administration', label: 'Administration' }
      : { to: '/connexion', label: 'Connexion' },
  ]

  return (
    <header className="app-header">
      <p className="app-brand">Au Bon Ludiste</p>
      <nav aria-label="Navigation principale">
        <ul className="app-nav">
          {loading
            ? publicLinks.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      isActive ? 'app-nav-link is-active' : 'app-nav-link'
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))
            : links.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      isActive ? 'app-nav-link is-active' : 'app-nav-link'
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
        </ul>
      </nav>
    </header>
  )
}

export default Header
