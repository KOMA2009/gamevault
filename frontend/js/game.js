import { api, errorText, escapeHtml, formatDate, reviewCountLabel } from './api.js';
import { currentUser, mountFooter, mountHeader } from './auth.js';
import { bindFavoriteButtons } from './cards.js';
import { loadFavoriteIds } from './favorites.js';

const root = document.querySelector('#game-page');
const params = new URLSearchParams(window.location.search);
const gameId = Number(params.get('id'));

function fact(label, value) {
  return `<div class="fact"><span>${label}</span><strong>${escapeHtml(value || '—')}</strong></div>`;
}

function reviewView(review, user) {
  const own = user && review.userId === user.id;
  return `
    <article class="review" data-review="${review.id}">
      <header>
        <strong>${escapeHtml(review.user?.name || 'Игрок')}</strong>
        <span class="rating">${review.rating}/10</span>
      </header>
      <p>${escapeHtml(review.comment)}</p>
      <p class="muted">${formatDate(review.createdAt)}</p>
      ${own ? `<div class="review-actions">
        <button class="button button-ghost" type="button" data-edit="${review.id}">Изменить</button>
        <button class="button button-danger" type="button" data-delete="${review.id}">Удалить</button>
      </div>` : ''}
    </article>`;
}

function scoreBlock(game) {
  if (!game.reviewCount) {
    return '<p class="score">0</p><p class="muted">Нет оценок · 0 отзывов</p>';
  }
  return `<p class="score">${Number(game.averageRating).toFixed(1)}</p><p class="muted">${reviewCountLabel(game.reviewCount)}</p>`;
}

function render(game, user, favoriteIds) {
  const ownReview = user ? game.reviews.find((review) => review.userId === user.id) : null;
  const form = user ? `
    <form id="review-form" class="form-card">
      <h2>${ownReview ? 'Ваш отзыв' : 'Оставить отзыв'}</h2>
      <div class="alert alert-error" data-form-error hidden></div>
      <label>Оценка от 1 до 10
        <input name="rating" type="number" min="1" max="10" required value="${ownReview?.rating || ''}">
      </label>
      <label>Комментарий
        <textarea name="comment" required minlength="3" maxlength="2000">${escapeHtml(ownReview?.comment || '')}</textarea>
      </label>
      <button class="button button-primary" type="submit">${ownReview ? 'Сохранить' : 'Опубликовать'}</button>
    </form>` : `<p class="alert">Чтобы оставить оценку, <a href="login.html?next=${encodeURIComponent(`game.html?id=${game.id}`)}">войдите</a>.</p>`;

  root.innerHTML = `
    <div class="game-layout">
      <div class="game-hero-cover"><img src="${escapeHtml(game.imageUrl)}" alt="Обложка ${escapeHtml(game.title)}"></div>
      <div>
        <p class="eyebrow">${escapeHtml(game.genre?.name || '')}</p>
        <h1 class="game-title">${escapeHtml(game.title)}</h1>
        ${scoreBlock(game)}
        <button class="button button-ghost favorite-inline" type="button" data-favorite="${game.id}" aria-pressed="${favoriteIds.has(game.id) ? 'true' : 'false'}" aria-label="${favoriteIds.has(game.id) ? 'Убрать из избранного' : 'Добавить в избранное'}">
          <span data-heart aria-hidden="true">${favoriteIds.has(game.id) ? '♥' : '♡'}</span>
          <span data-favorite-caption>${favoriteIds.has(game.id) ? 'В избранном' : 'В избранное'}</span>
        </button>
        <p class="description">${escapeHtml(game.description)}</p>
        <div class="game-facts">
          ${fact('Разработчик', game.developer)}
          ${fact('Издатель', game.publisher)}
          ${fact('Год', game.releaseYear)}
          ${fact('Платформа', game.platform)}
        </div>
      </div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Отзывы</h2></div>
      ${form}
      <div class="review-list" id="reviews">${game.reviews.map((review) => reviewView(review, user)).join('') || '<p class="empty">Отзывов пока нет.</p>'}</div>
    </section>`;

  root.querySelector('.game-hero-cover img')?.addEventListener('error', (event) => {
    event.currentTarget.remove();
  });

  const reviewForm = root.querySelector('#review-form');
  reviewForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(reviewForm));
    const payload = { rating: Number(data.rating), comment: data.comment.trim() };
    try {
      if (ownReview) {
        await api(`/reviews/${ownReview.id}`, { method: 'PATCH', auth: true, body: payload });
      } else {
        await api('/reviews', { method: 'POST', auth: true, body: { ...payload, gameId: game.id } });
      }
      await load();
    } catch (error) {
      const box = reviewForm.querySelector('[data-form-error]');
      box.hidden = false;
      box.textContent = errorText(error);
    }
  });

  root.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!window.confirm('Удалить отзыв?')) return;
      try {
        await api(`/reviews/${button.dataset.delete}`, { method: 'DELETE', auth: true });
        await load();
      } catch (error) {
        window.alert(error.message);
      }
    });
  });

  root.querySelectorAll('[data-edit]').forEach((button) => {
    button.addEventListener('click', () => reviewForm?.scrollIntoView({ behavior: 'smooth' }));
  });

  bindFavoriteButtons(root, { user, favoriteIds });
}

async function load() {
  const [user, response, favoriteIds] = await Promise.all([
    currentUser(),
    api(`/games/${gameId}`),
    loadFavoriteIds(),
  ]);
  document.title = `${response.data.title} — GameVault`;
  render(response.data, user, favoriteIds);
}

await mountHeader('catalog.html');
mountFooter();

if (!Number.isInteger(gameId) || gameId < 1) {
  root.innerHTML = '<p class="alert alert-error">Не указана игра. Откройте карточку из каталога.</p>';
} else {
  load().catch((error) => {
    root.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
  });
}
