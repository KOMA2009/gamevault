const API_BASE = window.location.port === '3000' ? '/api' : 'http://localhost:3000/api';

export function getToken() {
  return sessionStorage.getItem('token');
}

export function setToken(token) {
  sessionStorage.setItem('token', token);
}

export function clearToken() {
  sessionStorage.removeItem('token');
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' }).format(new Date(value));
}

export function roleLabel(role) {
  return role === 'ADMIN' ? 'Администратор' : 'Пользователь';
}

export function ratingLabel(value) {
  if (value == null) return 'Нет оценок';
  return Number(value).toFixed(1);
}

export function reviewCountLabel(count) {
  const abs = Math.abs(Number(count)) % 100;
  const last = abs % 10;
  let word = 'отзывов';
  if (abs < 11 || abs > 14) {
    if (last === 1) word = 'отзыв';
    else if (last >= 2 && last <= 4) word = 'отзыва';
  }
  return `${count} ${word}`;
}

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    const error = new Error('Сервер недоступен. Запустите backend и проверьте PostgreSQL.');
    error.status = 0;
    throw error;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || 'Запрос не выполнен');
    error.status = response.status;
    error.details = payload.errors || [];
    throw error;
  }
  return payload;
}

export function errorText(error) {
  if (error.details?.length) {
    return error.details.map((item) => item.message).join('. ');
  }
  return error.message || 'Неизвестная ошибка';
}
