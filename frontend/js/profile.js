import { api, errorText, escapeHtml, formatDate, ratingLabel, roleLabel } from './api.js';
import { mountFooter, mountHeader } from './auth.js';

const root = document.querySelector('#profile-page');

function reviewCard(review) {
  return `
    <article class="review" data-id="${review.id}">
      <header>
        <a href="game.html?id=${review.gameId}"><strong>${escapeHtml(review.game?.title || 'Игра')}</strong></a>
        <span class="rating">${ratingLabel(review.rating)}</span>
      </header>
      <p data-comment>${escapeHtml(review.comment)}</p>
      <p class="muted">${formatDate(review.createdAt)}</p>
      <form class="review-actions" data-edit-form hidden>
        <input name="rating" type="number" min="1" max="10" value="${review.rating}" required>
        <textarea name="comment" required minlength="3">${escapeHtml(review.comment)}</textarea>
        <button class="button button-primary" type="submit">Сохранить</button>
      </form>
      <div class="review-actions">
        <button class="button button-ghost" type="button" data-edit>Изменить</button>
        <button class="button button-danger" type="button" data-delete>Удалить</button>
      </div>
      <p class="alert alert-error" data-error hidden></p>
    </article>`;
}

async function load() {
  const me = await api('/auth/me', { auth: true });
  const user = me.data;
  const profile = await api(`/users/${user.id}`, { auth: true });
  root.innerHTML = `
    <div class="profile-grid">
      <section class="profile-card">
        <p class="eyebrow">Личный кабинет</p>
        <h1>${escapeHtml(profile.data.name)}</h1>
        <div class="profile-meta">
          <div><span>Email</span><strong>${escapeHtml(profile.data.email)}</strong></div>
          <div><span>Роль</span><strong>${roleLabel(profile.data.role)}</strong></div>
          <div><span>Статус</span><strong>${profile.data.isActive ? 'Активен' : 'Заблокирован'}</strong></div>
          <div><span>Дата регистрации</span><strong>${formatDate(profile.data.createdAt)}</strong></div>
        </div>
      </section>
      <section>
        <div class="section-head"><h2>Мои отзывы</h2></div>
        <div class="review-list" id="own-reviews">
          ${profile.data.reviews.length ? profile.data.reviews.map(reviewCard).join('') : '<p class="empty">Вы ещё не оставляли отзывы.</p>'}
        </div>
      </section>
    </div>`;

  root.querySelectorAll('.review').forEach((card) => {
    const id = card.dataset.id;
    card.querySelector('[data-edit]').addEventListener('click', () => {
      card.querySelector('[data-edit-form]').hidden = false;
    });
    card.querySelector('[data-edit-form]').addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      try {
        await api(`/reviews/${id}`, {
          method: 'PATCH',
          auth: true,
          body: { rating: Number(data.get('rating')), comment: String(data.get('comment')).trim() },
        });
        await load();
      } catch (error) {
        const box = card.querySelector('[data-error]');
        box.hidden = false;
        box.textContent = errorText(error);
      }
    });
    card.querySelector('[data-delete]').addEventListener('click', async () => {
      if (!window.confirm('Удалить отзыв?')) return;
      await api(`/reviews/${id}`, { method: 'DELETE', auth: true });
      await load();
    });
  });
}

const user = await mountHeader('profile.html');
mountFooter();
if (!user) {
  window.location.href = `login.html?next=${encodeURIComponent('profile.html')}`;
} else {
  load().catch((error) => {
    root.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
  });
}
