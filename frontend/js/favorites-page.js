import { api, escapeHtml } from './api.js';
import { mountFooter, mountHeader } from './auth.js';
import { paintGameCards } from './cards.js';

const root = document.querySelector('#favorites');

function emptyHtml() {
  return '<p class="empty">В избранном пока нет игр. <a href="catalog.html">Перейти в каталог</a></p>';
}

function paint(user, games, favoriteIds) {
  paintGameCards(root, games, {
    user,
    favoriteIds,
    emptyHtml: emptyHtml(),
    onChange(gameId, saved) {
      if (saved) return;
      const card = root.querySelector(`[data-favorite="${gameId}"]`)?.closest('.game-card');
      card?.remove();
      if (!root.querySelector('.game-card')) root.innerHTML = emptyHtml();
    },
  });
}

try {
  const user = await mountHeader('favorites.html');
  mountFooter();
  if (!user) {
    const next = encodeURIComponent('favorites.html');
    root.innerHTML = `<p class="empty">Избранное сохраняется в вашем аккаунте. <a href="login.html?next=${next}">Войдите</a>, чтобы добавлять игры.</p>`;
  } else {
    const response = await api('/favorites', { auth: true });
    const favoriteIds = new Set(response.data.map((item) => item.gameId));
    paint(user, response.data.map((item) => item.game), favoriteIds);
  }
} catch (error) {
  root.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
}
