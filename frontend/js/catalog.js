import { api, escapeHtml } from './api.js';
import { mountFooter, mountHeader } from './auth.js';
import { paintGameCards } from './cards.js';
import { loadFavoriteIds } from './favorites.js';

const form = document.querySelector('#filters');
const catalog = document.querySelector('#catalog');
const pager = document.querySelector('#pager');
const resultLine = document.querySelector('#result-line');
const state = { page: 1 };
const initialParams = new URLSearchParams(window.location.search);
let pendingGenre = initialParams.get('genre') || '';

function readParams() {
  if (initialParams.get('search')) form.search.value = initialParams.get('search');
  if (initialParams.get('sortBy')) {
    const order = initialParams.get('order') || 'desc';
    form.sort.value = `${initialParams.get('sortBy')}:${order}`;
  }
}

function queryString() {
  const data = new FormData(form);
  const [sortBy, order] = String(data.get('sort') || 'createdAt:desc').split(':');
  const params = new URLSearchParams();
  params.set('page', String(state.page));
  params.set('limit', '9');
  params.set('sortBy', sortBy);
  params.set('order', order);
  for (const key of ['search', 'genre', 'platform', 'releaseYear']) {
    const value = String(data.get(key) || '').trim();
    if (value) params.set(key, value);
  }
  return params.toString();
}

function fillSelect(select, values, current) {
  const selected = current ?? select.value;
  const options = ['<option value="">Все</option>']
    .concat(values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`));
  if (select.name === 'genre') options[0] = '<option value="">Все жанры</option>';
  if (select.name === 'platform') options[0] = '<option value="">Все платформы</option>';
  select.innerHTML = options.join('');
  select.value = values.includes(selected) ? selected : '';
}

async function loadCatalog() {
  const currentRequest = ++requestId;
  catalog.innerHTML = '<p class="empty">Загрузка каталога…</p>';
  try {
    const response = await api(`/games?${queryString()}`);
    if (currentRequest !== requestId) return;
    const genres = await api('/genres');
    if (currentRequest !== requestId) return;
    applyingFilters = true;
    fillSelect(form.genre, genres.data.map((genre) => genre.name), form.genre.value || pendingGenre);
    pendingGenre = '';
    fillSelect(form.platform, response.meta.platforms, form.platform.value);
    applyingFilters = false;
    resultLine.textContent = `Найдено: ${response.meta.total}`;
    paintGameCards(catalog, response.data, {
      user,
      favoriteIds,
      emptyHtml: '<p class="empty">Ничего не найдено. Измените фильтры.</p>',
    });
    renderPager(response.meta);
  } catch (error) {
    catalog.innerHTML = `<p class="alert alert-error">${escapeHtml(error.message)}</p>`;
  }
}

function renderPager(meta) {
  pager.innerHTML = '';
  if (meta.totalPages <= 1) return;
  const prev = document.createElement('button');
  prev.className = 'button button-ghost';
  prev.type = 'button';
  prev.textContent = 'Назад';
  prev.disabled = meta.page <= 1;
  prev.addEventListener('click', () => { state.page -= 1; loadCatalog(); });
  const label = document.createElement('span');
  label.textContent = `${meta.page} / ${meta.totalPages}`;
  const next = document.createElement('button');
  next.className = 'button button-ghost';
  next.type = 'button';
  next.textContent = 'Дальше';
  next.disabled = meta.page >= meta.totalPages;
  next.addEventListener('click', () => { state.page += 1; loadCatalog(); });
  pager.append(prev, label, next);
}

let timer = 0;
let requestId = 0;
let applyingFilters = false;
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', () => {
  if (applyingFilters) return;
  state.page = 1;
  clearTimeout(timer);
  timer = setTimeout(loadCatalog, 250);
});

const user = await mountHeader('catalog.html');
mountFooter();
const favoriteIds = await loadFavoriteIds();
readParams();
loadCatalog();
