import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { backendRootPath } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

const frontendPath = path.resolve(backendRootPath, '../frontend');

export const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'Маршрут не найден' });
});

const pages = {
  '/': 'index.html',
  '/catalog': 'catalog.html',
  '/collections': 'collections.html',
  '/favorites': 'favorites.html',
  '/game': 'game.html',
  '/login': 'login.html',
  '/register': 'register.html',
  '/profile': 'profile.html',
  '/admin': 'admin.html',
};

for (const [route, file] of Object.entries(pages)) {
  app.get(route, (req, res) => {
    res.sendFile(path.join(frontendPath, file));
  });
}

app.use(express.static(frontendPath));

app.use((req, res) => {
  res.status(404).type('html').send(`<!DOCTYPE html>
<html lang="ru"><head><meta charset="UTF-8"><title>Страница не найдена</title></head>
<body style="font-family:sans-serif;background:#0b0d14;color:#e8eaf2;padding:48px">
<h1>Страница не найдена</h1>
<p><a href="/" style="color:#8ea2ff">Вернуться на главную</a></p>
</body></html>`);
});

app.use(errorHandler);
