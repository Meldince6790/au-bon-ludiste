import { Link } from 'react-router-dom'
import HorairesPublic from '../components/HorairesPublic.jsx'

function Accueil() {
  return (
    <section>
      <h1>Au Bon Ludiste</h1>
      <p>
        Bar à jeux : on s’installe, on choisit une table, et on joue sur place
        parmi les jeux de la ludothèque, avec boissons et snacks à la carte.
      </p>
      <p>
        La réservation se fait en ligne. Le personnel confirme ensuite la
        demande selon les places disponibles.
      </p>

      <ul className="home-cta">
        <li className="game-card">
          <h2>Ludothèque</h2>
          <p>Parcourir les jeux disponibles en salle, avec filtres par type, âge ou durée.</p>
          <Link className="cta-link" to="/ludotheque">
            Découvrir la ludothèque
          </Link>
        </li>
        <li className="game-card">
          <h2>Carte</h2>
          <p>Consulter les consommations proposées. La commande se fait auprès du personnel.</p>
          <Link className="cta-link" to="/carte">
            Voir la carte
          </Link>
        </li>
        <li className="game-card">
          <h2>Réservation</h2>
          <p>Demander une table pour un créneau d’ouverture. La demande est enregistrée en attente.</p>
          <Link className="cta-link" to="/reservation">
            Réserver une table
          </Link>
        </li>
      </ul>

      <HorairesPublic />
    </section>
  )
}

export default Accueil
