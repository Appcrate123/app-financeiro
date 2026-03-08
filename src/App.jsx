import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard  from './pages/Dashboard'
import Plantoes   from './pages/Plantoes'
import Movimentos from './pages/Movimentos'
import Cemerge    from './pages/Cemerge'
import Config     from './pages/Config'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/"           element={<Dashboard />} />
        <Route path="/plantoes"   element={<Plantoes />} />
        <Route path="/movimentos" element={<Movimentos />} />
        <Route path="/cemerge"    element={<Cemerge />} />
        <Route path="/config"     element={<Config />} />
        <Route path="*"           element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  )
}
