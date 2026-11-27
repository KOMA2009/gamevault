import { api, escapeHtml } from './api.js';
import { mountFooter, mountHeader } from './auth.js';
import { paintGameCards } from './cards.js';
import { loadFavoriteIds } from './favorites.js';

function paint(id, games, context) {
  paintGameCards(document.querySelector(id), games, context);
}

async function loadHome() {
  const user = await mountHeader('index.html');
  mountFooter();
  const favoriteIds = await loadFavoriteIds();
  const cardContext = { user, favoriteIds };

  const [popular, latest, genres, reviews] = await Promise.all([
    api('/games?sortBy=popular&order=desc&limit=4'),
    api('/games?sortBy=createdAt&order=desc&limit=4'),
    api('/genres'),
    api('/reviews?limit=1'),
  ]);

  document.querySelector('#stat-games').textContent = popular.meta.total;
  document.querySelector('#stat-genres').textContent = genres.data.length;
  document.querySelector('#stat-reviews').textContent = reviews.meta.total;
  paint('#popular', popular.data, cardContext);
  paint('#latest', latest.data, cardContext);

  const genreRoot = document.querySelector('#genres');
  const sorted = [...genres.data].sort((a, b) => b._count.games - a._count.games);
  genreRoot.innerHTML = sorted.map((genre) => `
    <a class="genre-card" href="catalog.html?genre=${encodeURIComponent(genre.name)}">
      <strong>${escapeHtml(genre.name)}</strong>
      <span>${genre._count.games} игр</span>
      <p>${escapeHtml(genre.description || '')}</p>
    </a>`).join('') || '<p class="empty">Жанры ещё не добавлены.</p>';
}

loadHome().catch((error) => {
  document.querySelector('#popular').innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
});
