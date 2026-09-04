import { useState } from 'react'
import CarteAdmin from '../components/admin/CarteAdmin.jsx'
import HorairesAdmin from '../components/admin/HorairesAdmin.jsx'
import LudothequeAdmin from '../components/admin/LudothequeAdmin.jsx'
import ReservationsAdmin from '../components/admin/ReservationsAdmin.jsx'
import SalleAdmin from '../components/admin/SalleAdmin.jsx'
import PersonnelAdmin from '../components/PersonnelAdmin.jsx'
import StatistiquesAdmin from '../components/StatistiquesAdmin.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const SECTIONS_COMMUNES = [
  { id: 'reservations', label: 'Réservations' },
  { id: 'salle', label: 'Salle' },
  { id: 'ludotheque', label: 'Ludothèque' },
  { id: 'carte', label: 'Carte' },
  { id: 'horaires', label: 'Horaires' },
]

const SECTIONS_ADMIN = [
  { id: 'personnel', label: 'Personnel' },
  { id: 'statistiques', label: 'Statistiques' },
]

function roleLabel(role) {
  return role === 'ADMINISTRATEUR' ? 'Administrateur' : 'Employé'
}

function Administration() {
  const { utilisateur, logout } = useAuth()
  const isAdmin = utilisateur?.role === 'ADMINISTRATEUR'
  const [section, setSection] = useState('reservations')
  const sections = isAdmin ? [...SECTIONS_COMMUNES, ...SECTIONS_ADMIN] : SECTIONS_COMMUNES
  const currentSection =
    !isAdmin && (section === 'personnel' || section === 'statistiques')
      ? 'reservations'
      : section

  if (!utilisateur) {
    return null
  }

  return (
    <div className="admin-page">
      <h1>Administration</h1>
      <div className="session-bar">
        <p>
          Connecté : {utilisateur.prenom} {utilisateur.nom} ({utilisateur.email})
          {' · '}
          {roleLabel(utilisateur.role)}
        </p>
        <button type="button" onClick={logout}>
          Déconnexion
        </button>
      </div>

      <nav className="admin-nav" aria-label="Sections d’administration">
        {sections.map((item) => {
          const isCurrent = currentSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={isCurrent ? 'admin-nav-button is-active' : 'admin-nav-button'}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => setSection(item.id)}
            >
              {item.label}
            </button>
          )
        })}
      </nav>

      {currentSection === 'reservations' ? <ReservationsAdmin /> : null}
      {currentSection === 'salle' ? <SalleAdmin /> : null}
      {currentSection === 'ludotheque' ? <LudothequeAdmin /> : null}
      {currentSection === 'carte' ? <CarteAdmin /> : null}
      {currentSection === 'horaires' ? <HorairesAdmin /> : null}
      {currentSection === 'personnel' && isAdmin ? <PersonnelAdmin /> : null}
      {currentSection === 'statistiques' && isAdmin ? <StatistiquesAdmin /> : null}
    </div>
  )
}

export default Administration
