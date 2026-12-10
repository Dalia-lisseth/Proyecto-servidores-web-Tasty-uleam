import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../componets/Header';
import {
  apiRequest,
  mensajeErrorApi,
  type ApiMenuItem,
} from '../services/apiClient';
import './IntegracionApi.css';

export default function DetalleMenuApi() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<ApiMenuItem | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const itemId = Number(id);
  const invalidId = !Number.isInteger(itemId) || itemId < 1;

  useEffect(() => {
    if (invalidId) return;

    let active = true;
    apiRequest<ApiMenuItem>(`/menu/${itemId}`)
      .then((response) => {
        if (active) setItem(response);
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
  }, [id, itemId, invalidId]);

  return (
    <>
      <Header />
      <main className="integration-page">
        <div className="integration-container">
          <Link className="integration-back" to="/catalogo">
            ← Volver al catálogo
          </Link>
          {invalidId && (
            <p className="api-feedback api-feedback-error" role="alert">
              El identificador del producto no es válido.
            </p>
          )}
          {!invalidId && loading && (
            <p role="status">Cargando detalle desde la API…</p>
          )}
          {error && (
            <p className="api-feedback api-feedback-error" role="alert">
              {error}
            </p>
          )}
          {item && (
            <article className="integration-detail">
              <p className="section-kicker">
                {item.sede} · {item.categoria}
              </p>
              <h1>{item.nombre}</h1>
              <p>{item.descripcion}</p>
              {item.ingredientes && <p>Ingredientes: {item.ingredientes}</p>}
              <strong>${Number(item.precio).toFixed(2)}</strong>
            </article>
          )}
        </div>
      </main>
    </>
  );
}
