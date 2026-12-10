import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../context/useSession';
import '../styles/tasty.css';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, signOut } = useSession();

  const handleLogout = () => {
    if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
      signOut();
      navigate('/');
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="main-header">
      <div className="container header-inner">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          Tasty Uleam
        </div>
        <nav className="navbar">
          <Link to="/" className={isActive('/') ? 'active' : ''}>
            INICIO
          </Link>
          <Link to="/registro" className={isActive('/registro') ? 'active' : ''}>
            REGÍSTRATE
          </Link>
          <Link
            to="/catalogo"
            className={location.pathname.startsWith('/catalogo') ? 'active' : ''}
          >
            MENÚ API
          </Link>
          {!user ? (
            <Link to="/login" className={isActive('/login') ? 'active' : ''}>
              INICIAR SESIÓN
            </Link>
          ) : (
            <div className="header-session">
              <span>{user.nombre} ({role})</span>
              <button type="button" className="header-logout" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
