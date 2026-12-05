import { apiFetch } from './client';

export function login(email, password) {
  return apiFetch('/api/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function verifyLoginCode(challengeToken, code) {
  return apiFetch('/api/login/verification', {
    method: 'POST',
    body: { challengeToken, code },
  });
}

export function resendLoginCode(challengeToken) {
  return apiFetch('/api/login/verification/renvoyer', {
    method: 'POST',
    body: { challengeToken },
  });
}

export function fetchMe(token) {
  return apiFetch('/api/me', { token });
}

export function updateMe(token, data) {
  return apiFetch('/api/me', {
    method: 'PATCH',
    token,
    body: data,
  });
}