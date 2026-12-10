import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Inicio from './vistas/Inicio';
import Login from './vistas/Login';
import Registro from './vistas/Registro';
import Sede from './vistas/Sede';
import CatalogoApi from './vistas/CatalogoApi';
import DetalleMenuApi from './vistas/DetalleMenuApi';
import { SessionProvider } from './context/SessionContext';
import { useSession } from './context/useSession';
import './styles/tasty.css';
import './vistas/IntegracionApi.css';

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { accessToken, role } = useSession();
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  if (role !== 'admin') return <Navigate to="/catalogo" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/sede/:sedeId" element={<Sede />} />
          <Route path="/catalogo" element={<CatalogoApi />} />
          <Route path="/catalogo/:id" element={<DetalleMenuApi />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route
            path="/admin/panel"
            element={
              <ProtectedAdminRoute>
                <Navigate to="/catalogo" replace />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  );
}

export default App;
