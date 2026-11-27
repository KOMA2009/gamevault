import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(backendRoot, '.env');
dotenv.config({ path: envFile });

const sourceUrl = process.env.DATABASE_URL;
if (!sourceUrl) {
  throw new Error('В backend/.env нет DATABASE_URL. Тесты не запускались.');
}

const testUrl = sourceUrl.replace(/\/([^/?]+)(\?|$)/, '/gamevault_test$2');
process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-value-32chars-min';

function psql(database, sql) {
  const url = new URL(sourceUrl);
  const executable = 'C:\\Program Files\\PostgreSQL\\19\\bin\\psql.exe';
  execFileSync(executable, [
    '-U', url.username,
    '-h', url.hostname,
    '-p', url.port || '5432',
    '-d', database,
    '-v', 'ON_ERROR_STOP=1',
    '-c', sql,
  ], {
    env: { ...process.env, PGPASSWORD: decodeURIComponent(url.password) },
    stdio: 'pipe',
  });
}

try {
  psql('postgres', 'SELECT 1');
} catch (error) {
  const details = error.stderr?.toString() || error.message;
  throw new Error(`Нет подключения к PostgreSQL. Тесты не выполнялись. ${details}`);
}

try {
  psql('postgres', 'CREATE DATABASE gamevault_test');
} catch (error) {
  const details = `${error.stderr || ''}`;
  if (!details.includes('already exists') && !details.includes('уже существует')) {
    throw error;
  }
}

execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
  cwd: backendRoot,
  env: { ...process.env, DATABASE_URL: testUrl },
  stdio: 'inherit',
});

const { default: request } = await import('supertest');
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

const password = 'Userpass1';
const adminPassword = 'Adminpass1';

async function resetDatabase() {
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.game.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.user.deleteMany();
}

async function registerAndLogin(name, email, userPassword = password) {
  const registered = await request(app).post('/api/auth/register').send({ name, email, password: userPassword });
  assert.equal(registered.status, 201);
  const logged = await request(app).post('/api/auth/login').send({ email, password: userPassword });
  assert.equal(logged.status, 200);
  return logged.body.data;
}

describe('GameVault API', { concurrency: 1 }, () => {
  let genre;
  let admin;
  let user;
  let other;
  let game;

  before(async () => {
    await resetDatabase();
    genre = await prisma.genre.create({
      data: { name: 'RPG', description: 'Ролевые игры' },
    });

    const adminLogin = await registerAndLogin('Админ Тест', 'admin-test@gamevault.local', adminPassword);
    await prisma.user.update({ where: { id: adminLogin.user.id }, data: { role: 'ADMIN' } });
    const refreshed = await request(app).post('/api/auth/login').send({
      email: 'admin-test@gamevault.local',
      password: adminPassword,
    });
    admin = refreshed.body.data;

    user = await registerAndLogin('Игрок Тест', 'user-test@gamevault.local');
    other = await registerAndLogin('Второй Игрок', 'other-test@gamevault.local');

    const created = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'The Witcher 3',
        description: 'Ведьмак Геральт ищет Цири в огромном мире.',
        developer: 'CD PROJEKT RED',
        publisher: 'CD PROJEKT RED',
        releaseYear: 2015,
        platform: 'PC',
        imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/292030/header.jpg',
        genreId: genre.id,
      });
    assert.equal(created.status, 201);
    game = created.body.data;
  });

  after(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('повторная регистрация с тем же email возвращает 409', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Игрок Тест',
      email: 'user-test@gamevault.local',
      password,
    });
    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
  });

  it('неправильный пароль возвращает 401', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'user-test@gamevault.local',
      password: 'Wrongpass1',
    });
    assert.equal(response.status, 401);
  });

  it('возвращает профиль без passwordHash', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(response.status, 200);
    assert.equal(response.body.data.email, 'user-test@gamevault.local');
    assert.equal(response.body.data.role, 'USER');
    assert.equal(Object.hasOwn(response.body.data, 'passwordHash'), false);
  });

  it('показывает каталог без JWT', async () => {
    const response = await request(app).get('/api/games');
    assert.equal(response.status, 200);
    const item = response.body.data.find((entry) => entry.id === game.id);
    assert.ok(item);
    assert.equal(item.reviewCount, 0);
    assert.equal(item.averageRating, 0);
  });

  it('получает игру вместе с жанром через связанный запрос', async () => {
    const response = await request(app).get(`/api/games/${game.id}`);
    assert.equal(response.status, 200);
    assert.equal(response.body.data.genre.name, 'RPG');
    assert.ok(Array.isArray(response.body.data.reviews));
    assert.equal(response.body.data.reviewCount, 0);
    assert.equal(response.body.data.averageRating, 0);
    assert.equal(Object.hasOwn(response.body.data, 'passwordHash'), false);
  });

  it('запрещает обычному пользователю создавать игру', async () => {
    const response = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        title: 'Запрещённая игра',
        description: 'Эту игру не должен создать обычный пользователь.',
        developer: 'Test',
        publisher: 'Test',
        releaseYear: 2024,
        platform: 'PC',
        imageUrl: 'https://example.com/cover.jpg',
        genreId: genre.id,
      });
    assert.equal(response.status, 403);
  });

  it('защищённый маршрут без JWT возвращает 401', async () => {
    const response = await request(app).get('/api/admin/stats');
    assert.equal(response.status, 401);
  });

  it('администратор изменяет и удаляет игру', async () => {
    const updated = await request(app)
      .patch(`/api/games/${game.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'The Witcher 3: Wild Hunt' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.title, 'The Witcher 3: Wild Hunt');
    assert.equal(updated.body.data.genre.id, genre.id);

    const temp = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Временная игра',
        description: 'Игра создана только для проверки удаления.',
        developer: 'Test',
        publisher: 'Test',
        releaseYear: 2022,
        platform: 'PC',
        imageUrl: 'https://example.com/temp.jpg',
        genreId: genre.id,
      });
    assert.equal(temp.status, 201);

    const removed = await request(app)
      .delete(`/api/games/${temp.body.data.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(removed.status, 200);

    const missing = await request(app).get(`/api/games/${temp.body.data.id}`);
    assert.equal(missing.status, 404);
  });

  it('создаёт отзыв, запрещает чужое изменение и удаляет свой', async () => {
    const created = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ gameId: game.id, rating: 9, comment: 'Отличная ролевая игра.' });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.userId, user.user.id);
    assert.notEqual(created.body.data.userId, other.user.id);

    const viewed = await request(app).get(`/api/games/${game.id}`);
    assert.equal(viewed.status, 200);
    assert.equal(viewed.body.data.reviewCount, 1);
    assert.equal(viewed.body.data.averageRating, 9);

    const foreign = await request(app)
      .patch(`/api/reviews/${created.body.data.id}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ rating: 1, comment: 'Чужой отзыв' });
    assert.equal(foreign.status, 403);

    const removed = await request(app)
      .delete(`/api/reviews/${created.body.data.id}`)
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(removed.status, 200);

    const afterDelete = await request(app).get(`/api/games/${game.id}`);
    assert.equal(afterDelete.body.data.reviewCount, 0);
    assert.equal(afterDelete.body.data.averageRating, 0);
  });

  it('блокировка запрещает защищённые запросы', async () => {
    const blocked = await request(app)
      .patch(`/api/users/${user.user.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    assert.equal(blocked.status, 200);
    assert.equal(blocked.body.data.isActive, false);
    assert.equal(Object.hasOwn(blocked.body.data, 'passwordHash'), false);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(me.status, 403);

    const restored = await request(app)
      .patch(`/api/users/${user.user.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: true });
    assert.equal(restored.status, 200);
  });

  it('статистика доступна только администратору и берётся из базы', async () => {
    const denied = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(denied.status, 403);

    const stats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.data.games, await prisma.game.count());
    assert.equal(stats.body.data.users, await prisma.user.count());
    assert.equal(stats.body.data.genres, await prisma.genre.count());
    assert.equal(stats.body.data.reviews, await prisma.review.count());

    const activity = await request(app)
      .get('/api/admin/activity')
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(activity.status, 200);
    assert.ok(Array.isArray(activity.body.data.games));
    assert.ok(Array.isArray(activity.body.data.users));
    assert.equal(Object.hasOwn(activity.body.data.users[0], 'passwordHash'), false);
  });

  it('избранное хранится только у текущего пользователя', async () => {
    const guest = await request(app).post('/api/favorites').send({ gameId: game.id });
    assert.equal(guest.status, 401);

    const created = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ gameId: game.id });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.gameId, game.id);
    assert.equal(created.body.data.game.reviewCount, 0);
    assert.equal(created.body.data.game.averageRating, 0);

    const duplicate = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ gameId: game.id });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.data.id, created.body.data.id);

    const mine = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.data.length, 1);

    const foreignList = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${other.token}`);
    assert.equal(foreignList.status, 200);
    assert.equal(foreignList.body.data.length, 0);

    const foreignDelete = await request(app)
      .delete(`/api/favorites/${game.id}`)
      .set('Authorization', `Bearer ${other.token}`);
    assert.equal(foreignDelete.status, 404);

    const removed = await request(app)
      .delete(`/api/favorites/${game.id}`)
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(removed.status, 200);

    const after = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${user.token}`);
    assert.equal(after.body.data.length, 0);
  });

  it('не удаляет жанр, связанный с играми', async () => {
    const response = await request(app)
      .delete(`/api/genres/${genre.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(response.status, 409);
  });
});
