import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Accueil from './pages/Accueil.jsx'
import Administration from './pages/Administration.jsx'
import Carte from './pages/Carte.jsx'
import Ludotheque from './pages/Ludotheque.jsx'
import Reservation from './pages/Reservation.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Accueil />} />
          <Route path="/ludotheque" element={<Ludotheque />} />
          <Route path="/carte" element={<Carte />} />
          <Route path="/reservation" element={<Reservation />} />
          <Route path="/administration" element={<Administration />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
