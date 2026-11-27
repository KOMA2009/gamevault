import { escapeHtml, reviewCountLabel } from './api.js';
import { toggleFavorite } from './favorites.js';

function scoreLabel(game) {
  if (!game.reviewCount) return '0';
  return Number(game.averageRating).toFixed(1);
}

function reviewLine(game) {
  if (!game.reviewCount) return 'Нет оценок · 0 отзывов';
  return reviewCountLabel(game.reviewCount);
}

export function gameCard(game, favoriteIds = new Set()) {
  const saved = favoriteIds.has(game.id);
  const label = saved ? 'Убрать из избранного' : 'Добавить в избранное';
  return `
    <article class="game-card">
      <a class="game-card-link" href="game.html?id=${game.id}">
        <div class="game-cover">
          <img src="${escapeHtml(game.imageUrl)}" alt="Обложка: ${escapeHtml(game.title)}">
        </div>
        <div class="game-card-body">
          <div class="game-card-top">
            <span class="chip">${escapeHtml(game.genre?.name || 'Жанр')}</span>
            <span class="rating">${scoreLabel(game)}</span>
          </div>
          <h3>${escapeHtml(game.title)}</h3>
          <p class="game-card-meta">${game.releaseYear} · ${escapeHtml(game.platform)}</p>
          <p class="game-card-reviews">${reviewLine(game)}</p>
        </div>
      </a>
      <button class="favorite-toggle" type="button" data-favorite="${game.id}" aria-pressed="${saved ? 'true' : 'false'}" aria-label="${label}">
        <span data-heart aria-hidden="true">${saved ? '♥' : '♡'}</span>
      </button>
    </article>`;
}

export function bindBrokenCovers(root = document) {
  root.querySelectorAll('.game-cover img').forEach((image) => {
    image.addEventListener('error', () => image.parentElement.classList.add('is-empty'));
  });
}

function showNotice(message) {
  let notice = document.querySelector('#app-notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'app-notice';
    notice.className = 'notice';
    notice.hidden = true;
    document.body.append(notice);
  }
  notice.innerHTML = message;
  notice.hidden = false;
  clearTimeout(showNotice.timer);
  showNotice.timer = setTimeout(() => {
    notice.hidden = true;
  }, 4500);
}

function paintButton(button, saved) {
  button.setAttribute('aria-pressed', saved ? 'true' : 'false');
  button.setAttribute('aria-label', saved ? 'Убрать из избранного' : 'Добавить в избранное');
  const icon = button.querySelector('[data-heart]');
  if (icon) icon.textContent = saved ? '♥' : '♡';
  const caption = button.querySelector('[data-favorite-caption]');
  if (caption) caption.textContent = saved ? 'В избранном' : 'В избранное';
}

export function bindFavoriteButtons(root, { user, favoriteIds, onChange } = {}) {
  root.querySelectorAll('[data-favorite]').forEach((button) => {
    if (button.dataset.bound === 'true') return;
    button.dataset.bound = 'true';
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const gameId = Number(button.dataset.favorite);
      if (!user) {
        const next = `${window.location.pathname.split('/').pop() || 'index.html'}${window.location.search}`;
        showNotice(`Чтобы добавить игру в избранное, <a href="login.html?next=${encodeURIComponent(next)}">войдите в аккаунт</a>.`);
        return;
      }
      const saved = favoriteIds.has(gameId);
      button.disabled = true;
      try {
        const nowSaved = await toggleFavorite(gameId, !saved);
        if (nowSaved) favoriteIds.add(gameId);
        else favoriteIds.delete(gameId);
        paintButton(button, nowSaved);
        onChange?.(gameId, nowSaved);
      } catch (error) {
        showNotice(escapeHtml(error.message || 'Не удалось обновить избранное'));
      } finally {
        button.disabled = false;
      }
    });
  });
}

export function paintGameCards(root, games, { user, favoriteIds, emptyHtml, onChange } = {}) {
  if (!games.length) {
    root.innerHTML = emptyHtml || '<p class="empty">Пока нет игр.</p>';
    return;
  }
  root.innerHTML = games.map((game) => gameCard(game, favoriteIds)).join('');
  bindBrokenCovers(root);
  bindFavoriteButtons(root, { user, favoriteIds, onChange });
}
