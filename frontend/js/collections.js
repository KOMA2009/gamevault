import { api, escapeHtml } from './api.js';
import { mountFooter, mountHeader } from './auth.js';
import { paintGameCards } from './cards.js';
import { loadFavoriteIds } from './favorites.js';

function textOf(game) {
  return `${game.title} ${game.description}`;
}

function byRating(left, right) {
  return right.averageRating - left.averageRating || right.reviewCount - left.reviewCount || left.title.localeCompare(right.title, 'ru');
}

function buildCollections(games) {
  const maxYear = games.reduce((year, game) => Math.max(year, game.releaseYear), 0);
  const newest = games.filter((game) => game.releaseYear >= maxYear - 1);
  const newestYears = [...new Set(newest.map((game) => game.releaseYear))].sort((a, b) => b - a);

  const collections = [
    {
      title: 'Высокий рейтинг',
      text: 'Игры со средней оценкой от 8.0. Оценка считается только по отзывам, которые есть в базе.',
      games: games.filter((game) => game.reviewCount > 0 && game.averageRating >= 8).sort(byRating),
    },
    {
      title: 'Новинки',
      text: newestYears.length
        ? `Игры ${newestYears.join(' и ')} года — самые новые годы выпуска в каталоге.`
        : '',
      games: newest.sort((a, b) => b.releaseYear - a.releaseYear || a.title.localeCompare(b.title, 'ru')),
    },
    {
      title: 'Лучшие RPG',
      text: 'Ролевые игры из каталога. Порядок — по средней оценке отзывов.',
      games: games.filter((game) => game.genre?.name?.toLowerCase() === 'rpg').sort(byRating),
    },
    {
      title: 'Экшен и приключения',
      text: 'Игры жанров Action и Adventure.',
      games: games
        .filter((game) => ['action', 'adventure'].includes(game.genre?.name?.toLowerCase()))
        .sort((a, b) => a.title.localeCompare(b.title, 'ru')),
    },
    {
      title: 'Игры с открытым миром',
      text: 'В описании этих игр прямо указан открытый мир.',
      games: games
        .filter((game) => /открыт[а-яё]*\s+мир/i.test(game.description))
        .sort((a, b) => a.title.localeCompare(b.title, 'ru')),
    },
    {
      title: 'Игры для прохождения вдвоём',
      text: 'В описании игры есть кооператив или прохождение вдвоём.',
      games: games
        .filter((game) => /вдвоём|вдвоем|кооперат|для двоих/i.test(textOf(game)))
        .sort((a, b) => a.title.localeCompare(b.title, 'ru')),
    },
  ];

  return collections.filter((collection) => collection.games.length > 0);
}

async function loadAllGames() {
  const games = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const response = await api(`/games?limit=50&page=${page}&sortBy=title&order=asc`);
    games.push(...response.data);
    totalPages = response.meta.totalPages;
    page += 1;
  }
  return games;
}

const root = document.querySelector('#collections');

try {
  const user = await mountHeader('collections.html');
  mountFooter();
  const [games, favoriteIds] = await Promise.all([loadAllGames(), loadFavoriteIds()]);
  const collections = buildCollections(games);
  if (!collections.length) {
    root.innerHTML = '<p class="empty">В каталоге пока нет игр для подборок.</p>';
  } else {
    root.innerHTML = collections.map((collection, index) => `
      <section class="section collection-block">
        <div class="section-head">
          <div>
            <h2>${escapeHtml(collection.title)}</h2>
            <p>${escapeHtml(collection.text)}</p>
          </div>
        </div>
        <div class="grid" id="collection-${index}"></div>
      </section>`).join('');
    collections.forEach((collection, index) => {
      paintGameCards(document.querySelector(`#collection-${index}`), collection.games, { user, favoriteIds });
    });
  }
} catch (error) {
  root.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
}
