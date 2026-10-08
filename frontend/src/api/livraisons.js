import { apiFetch } from './client';

export async function list(
  token,
  {
    page = 1,
    limit = 12,
    statut = '',
    date = '',
    startDate = '',
    endDate = '',
    sortOrder = 'desc',
  } = {}
) {
  const params = new URLSearchParams();

  params.append('page', String(page));
  params.append('limit', String(limit));

  if (statut) {
    params.append('statut', statut);
  }

  // Rétrocompatibilité avec l'ancien filtre "date"
  if (date) {
    params.append('date', date);
  }

  if (startDate) {
    params.append('startDate', startDate);
  }

  if (endDate) {
    params.append('endDate', endDate);
  }

  params.append('sortOrder', sortOrder);

  return apiFetch(
    `/api/livraisons?${params.toString()}`,
    {
      token,
      method: 'GET',
    }
  );
}

export async function create(data, token) {
  return apiFetch('/api/livraisons', {
    token,
    method: 'POST',
    body: data,
  });
}

export async function listChauffeurs(token) {
  return apiFetch('/api/livraisons/chauffeurs', {
    token,
    method: 'GET',
  });
}

export async function updateStatut(
  id,
  statut,
  token
) {
  return apiFetch(
    `/api/livraisons/${id}/statut`,
    {
      token,
      method: 'PATCH',
      body: { statut },
    }
  );
}

export async function signalerIncident(
  id,
  data,
  token
) {
  return apiFetch(
    `/api/livraisons/${id}/incident`,
    {
      token,
      method: 'POST',
      body: data,
    }
  );
}

export async function resoudreIncident(
  id,
  resolution,
  token
) {
  return apiFetch(
    `/api/livraisons/${id}/incident/resoudre`,
    {
      token,
      method: 'PATCH',
      body: { resolution },
    }
  );
}