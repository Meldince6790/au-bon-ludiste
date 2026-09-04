import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RequireAuth from './components/RequireAuth.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import Accueil from './pages/Accueil.jsx'
import Administration from './pages/Administration.jsx'
import AnnulationReservation from './pages/AnnulationReservation.jsx'
import Carte from './pages/Carte.jsx'
import Connexion from './pages/Connexion.jsx'
import Ludotheque from './pages/Ludotheque.jsx'
import Reservation from './pages/Reservation.jsx'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Accueil />} />
            <Route path="/ludotheque" element={<Ludotheque />} />
            <Route path="/carte" element={<Carte />} />
            <Route path="/reservation" element={<Reservation />} />
            <Route path="/reservation/annulation" element={<AnnulationReservation />} />
            <Route path="/connexion" element={<Connexion />} />
            <Route
              path="/administration"
              element={
                <RequireAuth>
                  <Administration />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
