import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true
});

// Spring Security CSRF: el token se entrega en una cookie legible por Axios.
api.interceptors.request.use(async config => {
  const method = String(config.method || 'get').toLowerCase();
  const changesState = !['get', 'head', 'options', 'trace'].includes(method);
  const hasCsrfCookie = typeof document !== 'undefined' && document.cookie
    .split(';')
    .some(cookie => cookie.trim().startsWith('XSRF-TOKEN='));

  if (changesState && !hasCsrfCookie) {
    await axios.get('/api/csrf', { withCredentials: true });
  }
  return config;
});

export function getError(err) {
  if (!err.response || err.response.status >= 500) {
    return 'No se pudo conectar con el servidor. Comprueba que el sistema esté iniciado e inténtalo nuevamente.';
  }
  return err.response?.data?.message || err.message || 'Ocurrió un error';
}
