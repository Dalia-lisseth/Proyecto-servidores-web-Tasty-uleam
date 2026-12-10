import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../componets/Header';
import { useSession } from '../context/useSession';
import {
  apiRequest,
  mensajeErrorApi,
  type ApiMenuItem,
  type PaginatedMenuResponse,
} from '../services/apiClient';
import './IntegracionApi.css';

const MENU_VACIO: PaginatedMenuResponse = {
  data: [],
  meta: {
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  },
};

export default function CatalogoApi() {
  const { accessToken, role } = useSession();
  const [result, setResult] = useState(MENU_VACIO);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const cargarMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const menu = await apiRequest<PaginatedMenuResponse>(
        '/menu?page=1&limit=100&sortBy=id&order=ASC',
      );
      setResult(menu);
    } catch (requestError) {
      setError(mensajeErrorApi(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<PaginatedMenuResponse>(
      '/menu?page=1&limit=100&sortBy=id&order=ASC',
    )
      .then((menu) => {
        if (active) setResult(menu);
      })
      .catch((requestError: unknown) => {
        if (active) setError(mensajeErrorApi(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return result.data;
    return result.data.filter((item) =>
      `${item.nombre} ${item.categoria} ${item.sede} ${item.descripcion}`
        .toLocaleLowerCase()
        .includes(term),
    );
  }, [result.data, search]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const product = {
      nombre: String(form.get('nombre')).trim(),
      precio: Number(form.get('precio')),
      categoria: String(form.get('categoria')).trim(),
      sede: String(form.get('sede')).trim(),
      descripcion: String(form.get('descripcion')).trim(),
    };

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest<ApiMenuItem>('/menu', {
        method: 'POST',
        token: accessToken,
        body: product,
      });
      formElement.reset();
      setSuccess('Producto creado en la API correctamente.');
      await cargarMenu();
    } catch (requestError) {
      setError(mensajeErrorApi(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header />
      <main className="integration-page">
        <div className="integration-container">
          <div className="integration-heading">
            <p className="section-kicker">INTEGRACIÓN CON LA API</p>
            <h1>Catálogo de Tasty Uleam</h1>
            <p>
              Productos consultados desde NestJS y PostgreSQL. Abre un producto
              para ver su detalle.
            </p>
          </div>

          <label className="integration-search">
            Buscar productos
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre, categoría o sede"
            />
          </label>

          {error && (
            <p className="api-feedback api-feedback-error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="api-feedback api-feedback-success" role="status">
              {success}
            </p>
          )}

          {loading ? (
            <p role="status">Cargando catálogo desde la API…</p>
          ) : filteredItems.length === 0 ? (
            <p className="integration-empty">
              {search
                ? 'No hay productos que coincidan con la búsqueda.'
                : 'La API todavía no tiene productos en el menú.'}
            </p>
          ) : (
            <section className="integration-grid" aria-label="Productos del menú">
              {filteredItems.map((item) => (
                <article className="integration-card" key={item.id}>
                  <p className="integration-card-meta">
                    {item.sede} · {item.categoria}
                  </p>
                  <h2>{item.nombre}</h2>
                  <p>{item.descripcion}</p>
                  <strong>${Number(item.precio).toFixed(2)}</strong>
                  <Link to={`/catalogo/${item.id}`}>Ver detalle</Link>
                </article>
              ))}
            </section>
          )}

          {role === 'admin' && (
            <section className="integration-create">
              <h2>Crear producto (administrador)</h2>
              <p>
                Esta operación escribe en la API y requiere un token con rol
                administrador.
              </p>
              <form onSubmit={handleCreate}>
                <label>
                  Nombre
                  <input name="nombre" required maxLength={120} />
                </label>
                <label>
                  Precio
                  <input
                    name="precio"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>
                <label>
                  Categoría
                  <input name="categoria" required />
                </label>
                <label>
                  Sede
                  <input name="sede" required />
                </label>
                <label className="integration-field-wide">
                  Descripción
                  <textarea name="descripcion" required rows={3} />
                </label>
                <button className="btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Guardando…' : 'Crear producto'}
                </button>
              </form>
            </section>
          )}

          {role !== 'admin' && (
            <p className="integration-role-note">
              La creación de productos está disponible únicamente para el
              administrador.{' '}
              {!accessToken && <Link to="/login">Iniciar sesión</Link>}
            </p>
          )}
          <p className="integration-count">
            {result.meta.total} producto(s) reportado(s) por la API.
          </p>
        </div>
      </main>
    </>
  );
}
