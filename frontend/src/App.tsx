import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import CatalogoPage from './pages/CatalogoPage';
import MisLotesPage from './pages/MisLotesPage';
import PedidosPage from './pages/PedidosPage';
import PreciosPage from './pages/PreciosPage';
import TrazabilidadPage from './pages/TrazabilidadPage';
import SimuladorPage from './pages/SimuladorPage';
import PrivacidadPage from './pages/PrivacidadPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      {/* Públicas */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />
      <Route path="/no-autorizado" element={<UnauthorizedPage />} />
      <Route path="/t/:codigo" element={<TrazabilidadPage />} />
      <Route path="/privacidad" element={<PrivacidadPage />} />

      {/* Privadas: cualquier usuario autenticado */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="perfil" element={<ProfilePage />} />
          <Route path="precios" element={<PreciosPage />} />

          <Route element={<ProtectedRoute roles={['comprador', 'admin']} />}>
            <Route path="catalogo" element={<CatalogoPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['productor']} />}>
            <Route path="mis-lotes" element={<MisLotesPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['productor', 'comprador']} />}>
            <Route path="pedidos" element={<PedidosPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['productor', 'admin']} />}>
            <Route path="simulador" element={<SimuladorPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
