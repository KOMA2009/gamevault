import { api, clearToken, escapeHtml, getToken } from './api.js';

export async function currentUser() {
  if (!getToken()) return null;
  try {
    const response = await api('/auth/me', { auth: true });
    return response.data;
  } catch (error) {
    if (error.status === 401 || error.status === 403) clearToken();
    return null;
  }
}

export function currentSection() {
  const path = window.location.pathname;
  const file = path.split('/').pop() || '';
  if (path === '/' || file === '' || file === 'index.html') return 'index.html';
  if (file.startsWith('catalog') || file.startsWith('game')) return 'catalog.html';
  if (file.startsWith('collections')) return 'collections.html';
  if (file.startsWith('favorites')) return 'favorites.html';
  if (file.startsWith('profile')) return 'profile.html';
  if (file.startsWith('admin')) return 'admin.html';
  if (file.startsWith('login')) return 'login.html';
  if (file.startsWith('register')) return 'register.html';
  return file;
}

function navLink(href, label, active) {
  const current = active === href ? ' is-active' : '';
  return `<a class="nav-link${current}" href="${href}">${label}</a>`;
}

function ensureHeader() {
  let header = document.querySelector('[data-header]');
  if (!header) {
    header = document.createElement('header');
    header.className = 'header';
    header.dataset.header = '';
    document.body.prepend(header);
  }
  return header;
}

export async function mountHeader(active = currentSection()) {
  const header = ensureHeader();
  const user = await currentUser();
  const links = [
    navLink('index.html', 'Главная', active),
    navLink('catalog.html', 'Каталог', active),
    navLink('collections.html', 'Подборки', active),
    navLink('favorites.html', 'Избранное', active),
  ];
  if (user) links.push(navLink('profile.html', 'Профиль', active));
  if (user?.role === 'ADMIN') links.push(navLink('admin.html', 'Админ-панель', active));

  const loginClass = active === 'login.html' ? ' is-active' : '';
  const registerClass = active === 'register.html' ? ' is-active' : '';
  const actions = user
    ? `<button class="button button-quiet" type="button" data-logout>Выйти</button>`
    : `<a class="button button-ghost${loginClass}" href="login.html">Войти</a>
       <a class="button button-primary${registerClass}" href="register.html">Регистрация</a>`;

  header.innerHTML = `
    <a class="logo" href="index.html">
      <span class="logo-mark" aria-hidden="true"></span>
      <span>GameVault</span>
    </a>
    <button class="nav-toggle" type="button" aria-label="Открыть меню" aria-expanded="false" data-nav-toggle>
      <span></span>
    </button>
    <nav class="nav" data-nav>${links.join('')}</nav>
    <div class="header-actions">${actions}</div>`;

  header.querySelector('[data-logout]')?.addEventListener('click', () => {
    clearToken();
    const onHome = location.pathname === '/' || location.pathname.endsWith('/index.html');
    if (onHome) location.reload();
    else window.location.href = 'index.html';
  });

  const toggle = header.querySelector('[data-nav-toggle]');
  toggle?.addEventListener('click', () => {
    const open = header.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });

  header.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => header.classList.remove('is-open'));
  });

  return user;
}
