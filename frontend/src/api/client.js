// Client API centralisé : URL de base, header Authorization, gestion du 401.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch(path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // token expiré ou invalide sur une route protégée : déclenche la déconnexion
  // (mais pas sur /api/login lui-même, où un 401 veut juste dire "mauvais mot de passe")
 const publicAuthRoutes = [
  '/api/login',
  '/api/login/verification',
  '/api/login/verification/renvoyer',
];

if (res.status === 401 && !publicAuthRoutes.includes(path)) {
  onUnauthorized();
}

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(data?.message || 'Erreur réseau', res.status);
  }

  return data;
}
