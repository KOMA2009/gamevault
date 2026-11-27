import { api, clearToken, errorText, escapeHtml, formatDate, getToken, roleLabel } from './api.js';
import { mountHeader } from './header.js';

const content = document.querySelector('#admin-content');
const title = document.querySelector('#admin-title');
const titles = {
  dashboard: 'Обзор',
  games: 'Игры',
  genres: 'Жанры',
  users: 'Пользователи',
  reviews: 'Отзывы',
};
const pages = { games: 1, users: 1, reviews: 1 };
let section = 'dashboard';
const search = { games: '', users: '', reviews: '' };
let confirmAction = null;

function toast(message, type = 'ok') {
  const element = document.querySelector('#toast');
  element.hidden = false;
  element.className = `toast ${type}`;
  element.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { element.hidden = true; }, 3200);
}

function closeEditor() {
  document.querySelector('#editor').hidden = true;
}

function openEditor(heading, fieldsHtml, onSubmit) {
  document.querySelector('#editor-title').textContent = heading;
  const form = document.querySelector('#editor-form');
  form.innerHTML = `${fieldsHtml}
    <p class="alert alert-error" data-error hidden></p>
    <div class="row-actions">
      <button class="button button-primary" type="submit">Сохранить</button>
      <button class="button button-ghost" type="button" data-close>Отмена</button>
    </div>`;
  document.querySelector('#editor').hidden = false;
  form.querySelector('[data-close]').addEventListener('click', closeEditor);
  form.onsubmit = async (event) => {
    event.preventDefault();
    try {
      await onSubmit(new FormData(form));
      closeEditor();
    } catch (error) {
      const box = form.querySelector('[data-error]');
      box.hidden = false;
      box.textContent = errorText(error);
    }
  };
}

function askConfirm(text, action) {
  document.querySelector('#confirm-text').textContent = text;
  document.querySelector('#confirm').hidden = false;
  confirmAction = action;
}

function field(name, label, value = '', extra = '') {
  return `<label>${label}<input name="${name}" value="${escapeHtml(value)}" ${extra}></label>`;
}

function genreOptions(genres, selected) {
  return genres.map((genre) => `<option value="${genre.id}" ${Number(selected) === genre.id ? 'selected' : ''}>${escapeHtml(genre.name)}</option>`).join('');
}

async function loadGenres() {
  const response = await api('/genres');
  return response.data;
}

async function renderDashboard() {
  const [stats, activity] = await Promise.all([
    api('/admin/stats', { auth: true }),
    api('/admin/activity', { auth: true }),
  ]);
  const cards = [
    ['Игры', stats.data.games],
    ['Пользователи', stats.data.users],
    ['Жанры', stats.data.genres],
    ['Отзывы', stats.data.reviews],
  ];
  content.innerHTML = `
    <div class="stats">${cards.map(([label, value]) => `<article class="stat-card"><span>${label}</span><strong>${value}</strong></article>`).join('')}</div>
    <div class="activity">
      <section class="panel"><h2>Новые игры</h2>${activity.data.games.map((game) => `<p>${escapeHtml(game.title)}</p>`).join('') || '<p>Нет данных</p>'}</section>
      <section class="panel"><h2>Новые пользователи</h2>${activity.data.users.map((user) => `<p>${escapeHtml(user.name)} · ${escapeHtml(user.email)}</p>`).join('') || '<p>Нет данных</p>'}</section>
      <section class="panel"><h2>Новые отзывы</h2>${activity.data.reviews.map((review) => `<p>${escapeHtml(review.user?.name)} об «${escapeHtml(review.game?.title)}»: ${review.rating}/10</p>`).join('') || '<p>Нет данных</p>'}</section>
    </div>`;
}

function gameForm(genres, game = {}) {
  return `
    ${field('title', 'Название', game.title, 'required maxlength="150"')}
    <label>Описание<textarea name="description" required minlength="10" maxlength="5000">${escapeHtml(game.description || '')}</textarea></label>
    ${field('developer', 'Разработчик', game.developer, 'required')}
    ${field('publisher', 'Издатель', game.publisher, 'required')}
    ${field('releaseYear', 'Год выпуска', game.releaseYear, 'type="number" min="1970" max="2030" required')}
    ${field('platform', 'Платформа', game.platform, 'required placeholder="PC, PlayStation 5"')}
    ${field('imageUrl', 'URL обложки', game.imageUrl, 'type="url" required')}
    <label>Жанр<select name="genreId" required>${genreOptions(genres, game.genreId || game.genre?.id)}</select></label>`;
}

function readGame(formData) {
  return {
    title: String(formData.get('title')).trim(),
    description: String(formData.get('description')).trim(),
    developer: String(formData.get('developer')).trim(),
    publisher: String(formData.get('publisher')).trim(),
    releaseYear: Number(formData.get('releaseYear')),
    platform: String(formData.get('platform')).trim(),
    imageUrl: String(formData.get('imageUrl')).trim(),
    genreId: Number(formData.get('genreId')),
  };
}

async function renderGames() {
  const genres = await loadGenres();
  const params = new URLSearchParams({ page: String(pages.games), limit: '8', search: search.games, sortBy: 'createdAt', order: 'desc' });
  const response = await api(`/games?${params}`, { auth: true });
  content.innerHTML = `
    <div class="toolbar">
      <input id="game-search" placeholder="Поиск по названию" value="${escapeHtml(search.games)}">
      <button class="button button-primary" type="button" id="add-game">Добавить игру</button>
    </div>
    <div class="table-wrap panel"><table>
      <thead><tr><th>Название</th><th>Жанр</th><th>Год</th><th>Платформа</th><th></th></tr></thead>
      <tbody>${response.data.map((game) => `<tr>
        <td>${escapeHtml(game.title)}</td>
        <td>${escapeHtml(game.genre?.name)}</td>
        <td>${game.releaseYear}</td>
        <td>${escapeHtml(game.platform)}</td>
        <td class="row-actions">
          <button class="button button-ghost" type="button" data-edit-game="${game.id}">Изменить</button>
          <button class="button button-danger" type="button" data-delete-game="${game.id}" data-title="${escapeHtml(game.title)}">Удалить</button>
        </td>
      </tr>`).join('') || '<tr><td colspan="5">Игр нет</td></tr>'}</tbody>
    </table></div>
    <div class="pager" id="game-pager"></div>`;

  document.querySelector('#game-search').addEventListener('change', (event) => {
    search.games = event.target.value.trim();
    pages.games = 1;
    openSection('games');
  });
  document.querySelector('#add-game').addEventListener('click', () => {
    openEditor('Новая игра', gameForm(genres), async (formData) => {
      await api('/games', { method: 'POST', auth: true, body: readGame(formData) });
      toast('Игра добавлена');
      await openSection('games');
    });
  });
  content.querySelectorAll('[data-edit-game]').forEach((button) => {
    button.addEventListener('click', async () => {
      const game = await api(`/games/${button.dataset.editGame}`);
      openEditor('Редактирование игры', gameForm(genres, game.data), async (formData) => {
        await api(`/games/${game.data.id}`, { method: 'PATCH', auth: true, body: readGame(formData) });
        toast('Игра обновлена');
        await openSection('games');
      });
    });
  });
  content.querySelectorAll('[data-delete-game]').forEach((button) => {
    button.addEventListener('click', () => {
      askConfirm(`Удалить игру «${button.dataset.title}»? Отзывы этой игры тоже будут удалены.`, async () => {
        await api(`/games/${button.dataset.deleteGame}`, { method: 'DELETE', auth: true });
        toast('Игра удалена');
        await openSection('games');
      });
    });
  });
  renderPager('game-pager', response.meta, 'games');
}

async function renderGenres() {
  const response = await api('/genres');
  content.innerHTML = `
    <div class="toolbar"><button class="button button-primary" type="button" id="add-genre">Добавить жанр</button></div>
    <div class="table-wrap panel"><table>
      <thead><tr><th>Название</th><th>Описание</th><th>Игр</th><th></th></tr></thead>
      <tbody>${response.data.map((genre) => `<tr>
        <td>${escapeHtml(genre.name)}</td>
        <td>${escapeHtml(genre.description)}</td>
        <td>${genre._count.games}</td>
        <td class="row-actions">
          <button class="button button-ghost" type="button" data-edit-genre="${genre.id}">Изменить</button>
          <button class="button button-danger" type="button" data-delete-genre="${genre.id}" data-name="${escapeHtml(genre.name)}">Удалить</button>
        </td>
      </tr>`).join('') || '<tr><td colspan="4">Жанров нет</td></tr>'}</tbody>
    </table></div>`;

  const formHtml = (genre = {}) => `
    ${field('name', 'Название', genre.name, 'required minlength="2" maxlength="40"')}
    <label>Описание<textarea name="description" maxlength="500">${escapeHtml(genre.description || '')}</textarea></label>`;

  document.querySelector('#add-genre').addEventListener('click', () => {
    openEditor('Новый жанр', formHtml(), async (formData) => {
      await api('/genres', {
        method: 'POST',
        auth: true,
        body: { name: String(formData.get('name')).trim(), description: String(formData.get('description') || '').trim() },
      });
      toast('Жанр добавлен');
      await openSection('genres');
    });
  });
  content.querySelectorAll('[data-edit-genre]').forEach((button) => {
    button.addEventListener('click', () => {
      const genre = response.data.find((item) => item.id === Number(button.dataset.editGenre));
      openEditor('Редактирование жанра', formHtml(genre), async (formData) => {
        await api(`/genres/${genre.id}`, {
          method: 'PATCH',
          auth: true,
          body: { name: String(formData.get('name')).trim(), description: String(formData.get('description') || '').trim() },
        });
        toast('Жанр обновлён');
        await openSection('genres');
      });
    });
  });
  content.querySelectorAll('[data-delete-genre]').forEach((button) => {
    button.addEventListener('click', () => {
      askConfirm(`Удалить жанр «${button.dataset.name}»?`, async () => {
        await api(`/genres/${button.dataset.deleteGenre}`, { method: 'DELETE', auth: true });
        toast('Жанр удалён');
        await openSection('genres');
      });
    });
  });
}

async function renderUsers() {
  const params = new URLSearchParams({ page: String(pages.users), limit: '10', search: search.users });
  const response = await api(`/users?${params}`, { auth: true });
  content.innerHTML = `
    <div class="toolbar"><input id="user-search" placeholder="Имя или email" value="${escapeHtml(search.users)}"></div>
    <div class="table-wrap panel"><table>
      <thead><tr><th>Имя</th><th>Email</th><th>Роль</th><th>Статус</th><th>Регистрация</th><th></th></tr></thead>
      <tbody>${response.data.map((user) => `<tr>
        <td>${escapeHtml(user.name)}</td>
        <td>${escapeHtml(user.email)}</td>
        <td>
          <select data-role="${user.id}">
            <option value="USER" ${user.role === 'USER' ? 'selected' : ''}>Пользователь</option>
            <option value="ADMIN" ${user.role === 'ADMIN' ? 'selected' : ''}>Администратор</option>
          </select>
        </td>
        <td class="${user.isActive ? 'status-on' : 'status-off'}">${user.isActive ? 'Активен' : 'Заблокирован'}</td>
        <td>${formatDate(user.createdAt)}</td>
        <td class="row-actions">
          <button class="button button-ghost" type="button" data-view-user="${user.id}">Профиль</button>
          <button class="button ${user.isActive ? 'button-danger' : 'button-primary'}" type="button" data-status="${user.id}" data-active="${user.isActive}">
            ${user.isActive ? 'Заблокировать' : 'Разблокировать'}
          </button>
        </td>
      </tr>`).join('') || '<tr><td colspan="6">Пользователи не найдены</td></tr>'}</tbody>
    </table></div>
    <div class="pager" id="user-pager"></div>`;

  document.querySelector('#user-search').addEventListener('change', (event) => {
    search.users = event.target.value.trim();
    pages.users = 1;
    openSection('users');
  });
  content.querySelectorAll('[data-role]').forEach((select) => {
    select.addEventListener('change', async () => {
      try {
        await api(`/users/${select.dataset.role}/role`, { method: 'PATCH', auth: true, body: { role: select.value } });
        toast('Роль обновлена');
        await openSection('users');
      } catch (error) {
        toast(errorText(error), 'err');
        await openSection('users');
      }
    });
  });
  content.querySelectorAll('[data-status]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        const isActive = button.dataset.active !== 'true';
        await api(`/users/${button.dataset.status}/status`, { method: 'PATCH', auth: true, body: { isActive } });
        toast(isActive ? 'Пользователь разблокирован' : 'Пользователь заблокирован');
        await openSection('users');
      } catch (error) {
        toast(errorText(error), 'err');
      }
    });
  });
  content.querySelectorAll('[data-view-user]').forEach((button) => {
    button.addEventListener('click', async () => {
      const profile = await api(`/users/${button.dataset.viewUser}`, { auth: true });
      const user = profile.data;
      openEditor('Профиль пользователя', `
        <p><strong>${escapeHtml(user.name)}</strong></p>
        <p>${escapeHtml(user.email)}</p>
        <p>Роль: ${roleLabel(user.role)}</p>
        <p>Регистрация: ${formatDate(user.createdAt)}</p>
        <p>Отзывов: ${user.reviews.length}</p>`, async () => {});
      document.querySelector('#editor-form button[type="submit"]')?.remove();
    });
  });
  renderPager('user-pager', response.meta, 'users');
}

async function renderReviews() {
  const params = new URLSearchParams({ page: String(pages.reviews), limit: '10', search: search.reviews });
  const response = await api(`/reviews?${params}`, { auth: true });
  content.innerHTML = `
    <div class="toolbar"><input id="review-search" placeholder="Автор, игра или текст" value="${escapeHtml(search.reviews)}"></div>
    <div class="table-wrap panel"><table>
      <thead><tr><th>Автор</th><th>Игра</th><th>Оценка</th><th>Комментарий</th><th></th></tr></thead>
      <tbody>${response.data.map((review) => `<tr>
        <td>${escapeHtml(review.user?.name)}</td>
        <td>${escapeHtml(review.game?.title)}</td>
        <td>${review.rating}</td>
        <td>${escapeHtml(review.comment)}</td>
        <td><button class="button button-danger" type="button" data-delete-review="${review.id}">Удалить</button></td>
      </tr>`).join('') || '<tr><td colspan="5">Отзывов нет</td></tr>'}</tbody>
    </table></div>
    <div class="pager" id="review-pager"></div>`;

  document.querySelector('#review-search').addEventListener('change', (event) => {
    search.reviews = event.target.value.trim();
    pages.reviews = 1;
    openSection('reviews');
  });
  content.querySelectorAll('[data-delete-review]').forEach((button) => {
    button.addEventListener('click', () => {
      askConfirm('Удалить этот отзыв?', async () => {
        await api(`/reviews/${button.dataset.deleteReview}`, { method: 'DELETE', auth: true });
        toast('Отзыв удалён');
        await openSection('reviews');
      });
    });
  });
  renderPager('review-pager', response.meta, 'reviews');
}

function renderPager(id, meta, key) {
  const pager = document.querySelector(`#${id}`);
  if (!pager || meta.totalPages <= 1) return;
  pager.innerHTML = `<button class="button button-ghost" type="button" id="${id}-prev">Назад</button><span>${meta.page} / ${meta.totalPages}</span><button class="button button-ghost" type="button" id="${id}-next">Дальше</button>`;
  pager.querySelector(`#${id}-prev`).disabled = meta.page <= 1;
  pager.querySelector(`#${id}-next`).disabled = meta.page >= meta.totalPages;
  pager.querySelector(`#${id}-prev`).addEventListener('click', () => { pages[key] -= 1; openSection(key); });
  pager.querySelector(`#${id}-next`).addEventListener('click', () => { pages[key] += 1; openSection(key); });
}

async function openSection(name) {
  section = name;
  title.textContent = titles[name];
  document.querySelectorAll('[data-section]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.section === name);
  });
  content.innerHTML = '<p class="empty">Загрузка…</p>';
  try {
    if (name === 'dashboard') await renderDashboard();
    if (name === 'games') await renderGames();
    if (name === 'genres') await renderGenres();
    if (name === 'users') await renderUsers();
    if (name === 'reviews') await renderReviews();
  } catch (error) {
    content.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
  }
}

document.querySelector('#confirm-no').addEventListener('click', () => {
  document.querySelector('#confirm').hidden = true;
});
document.querySelector('#confirm-yes').addEventListener('click', async () => {
  try {
    await confirmAction?.();
    document.querySelector('#confirm').hidden = true;
  } catch (error) {
    toast(errorText(error), 'err');
  }
});

await mountHeader();

if (!getToken()) {
  window.location.href = 'login.html?next=admin.html';
} else {
  try {
    const me = await api('/auth/me', { auth: true });
    if (me.data.role !== 'ADMIN') {
      content.innerHTML = '<p class="alert alert-error">Недостаточно прав. Сейчас вы будете возвращены на главную.</p>';
      setTimeout(() => { window.location.href = 'index.html'; }, 1800);
    } else {
      document.querySelectorAll('[data-section]').forEach((button) => {
        button.addEventListener('click', () => openSection(button.dataset.section));
      });
      await openSection(section);
    }
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      clearToken();
      window.location.href = 'login.html?next=admin.html';
    } else {
      content.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
    }
  }
}
