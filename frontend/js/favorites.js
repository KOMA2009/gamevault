import { api, getToken } from './api.js';

export async function loadFavoriteIds() {
  if (!getToken()) return new Set();
  const response = await api('/favorites', { auth: true });
  return new Set(response.data.map((item) => item.gameId));
}

export async function toggleFavorite(gameId, shouldSave) {
  if (shouldSave) {
    await api('/favorites', { method: 'POST', auth: true, body: { gameId } });
    return true;
  }
  await api(`/favorites/${gameId}`, { method: 'DELETE', auth: true });
  return false;
}
