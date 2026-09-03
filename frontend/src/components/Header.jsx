import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/ludotheque', label: 'Ludothèque' },
  { to: '/carte', label: 'Carte' },
  { to: '/reservation', label: 'Réservation' },
  { to: '/administration', label: 'Administration' },
]

function Header() {
  return (
    <header className="app-header">
      <p className="app-brand">Au Bon Ludiste</p>
      <nav aria-label="Navigation principale">
        <ul className="app-nav">
          {links.map((link) => (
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
