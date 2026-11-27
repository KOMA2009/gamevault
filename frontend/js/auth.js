import { api, errorText, setToken } from './api.js';
import { currentUser, mountHeader } from './header.js';

export { currentUser, mountHeader };

export function mountFooter() {
  const footer = document.querySelector('[data-footer]');
  if (!footer) return;
  footer.innerHTML = `
    <div>
      <strong>GameVault</strong>
      <p>Каталог компьютерных игр: поиск, оценки и управление коллекцией.</p>
    </div>
    <div class="footer-links">
      <a href="catalog.html">Каталог</a>
      <a href="collections.html">Подборки</a>
      <a href="favorites.html">Избранное</a>
      <a href="login.html">Вход</a>
      <a href="register.html">Регистрация</a>
    </div>
    <p class="footer-copy">Учебный проект по разработке браузерных приложений.</p>`;
}

export function requireUserPage() {
  return currentUser().then((user) => {
    if (!user) {
      const next = `${window.location.pathname.split('/').pop()}${window.location.search}`;
      window.location.href = `login.html?next=${encodeURIComponent(next)}`;
    }
    return user;
  });
}

export function safeNext(value, fallback = 'index.html') {
  if (!value || value.includes('://') || value.startsWith('//') || value.includes('..')) return fallback;
  return value;
}

export function showFormError(form, error) {
  const box = form.querySelector('[data-form-error]');
  if (!box) return;
  box.hidden = false;
  box.textContent = error;
}

function redirectAfterLogin(user) {
  const next = safeNext(new URLSearchParams(window.location.search).get('next'), '');
  if (next) {
    window.location.href = next;
    return;
  }
  window.location.href = user.role === 'ADMIN' ? 'admin.html' : 'index.html';
}

const loginForm = document.querySelector('#login-form');
if (loginForm) {
  mountHeader('login.html');
  mountFooter();
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    const data = Object.fromEntries(new FormData(loginForm));
    try {
      const response = await api('/auth/login', { method: 'POST', body: { email: data.email.trim(), password: data.password } });
      setToken(response.data.token);
      redirectAfterLogin(response.data.user);
    } catch (error) {
      showFormError(loginForm, errorText(error));
      button.disabled = false;
    }
  });
}

const registerForm = document.querySelector('#register-form');
if (registerForm) {
  mountHeader('register.html');
  mountFooter();
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(registerForm));
    if (data.password !== data.passwordRepeat) {
      showFormError(registerForm, 'Пароли не совпадают');
      return;
    }
    const button = registerForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api('/auth/register', {
        method: 'POST',
        body: { name: data.name.trim(), email: data.email.trim(), password: data.password },
      });
      const response = await api('/auth/login', { method: 'POST', body: { email: data.email.trim(), password: data.password } });
      setToken(response.data.token);
      redirectAfterLogin(response.data.user);
    } catch (error) {
      showFormError(registerForm, errorText(error));
      button.disabled = false;
    }
  });
}
