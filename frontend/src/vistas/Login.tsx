import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useSession } from '../context/useSession';
import { mensajeErrorApi } from '../services/apiClient';
import '../styles/tasty.css';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn } = useSession();
  const [email, setEmail] = useState(
    () => localStorage.getItem('rememberEmail') ?? '',
  );
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(
    () => localStorage.getItem('rememberEmail') !== null,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
      if (remember) {
        localStorage.setItem('rememberEmail', email.trim().toLowerCase());
      } else {
        localStorage.removeItem('rememberEmail');
      }
      navigate('/catalogo');
    } catch (loginError) {
      setError(mensajeErrorApi(loginError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="container">
        <div className="login-card">
          <div className="login-brand">
            <div className="logo">Tasty Uleam</div>
            <p className="muted">Bienvenido — ingresa para continuar</p>
          </div>

          {searchParams.get('registered') === '1' && (
            <p className="api-feedback api-feedback-success" role="status">
              Registro completado. Inicia sesión con tu cuenta.
            </p>
          )}
          {error && (
            <p className="api-feedback api-feedback-error" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Contraseña</label>
              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  👁
                </button>
              </div>
            </div>

            <div className="form-row">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />{' '}
                Recuérdame
              </label>
            </div>

            <button
              type="submit"
              className="btn-primary login-submit"
              disabled={submitting}
            >
              {submitting ? 'Conectando…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="login-foot">
            <p className="muted">
              ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
