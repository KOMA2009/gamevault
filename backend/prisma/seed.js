import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/prisma.js';
import { env } from '../src/config/env.js';

const BCRYPT_ROUNDS = 10;

const genres = [
  { name: 'RPG', description: 'Ролевые игры с развитием персонажа и выбором сюжета.' },
  { name: 'Action', description: 'Динамичные игры, где важны реакция и боевые сцены.' },
  { name: 'Shooter', description: 'Шутеры от первого и третьего лица.' },
  { name: 'Racing', description: 'Гонки и автомобильные аркады.' },
  { name: 'Adventure', description: 'Приключенческие игры с исследованием мира.' },
  { name: 'Survival', description: 'Выживание, крафт и освоение опасного мира.' },
];

const games = [
  {
    title: 'Cyberpunk 2077',
    description: 'Ролевый экшен в Найт-Сити: мегаполисе будущего, где наёмник Ви ищет путь к бессмертию.',
    developer: 'CD PROJEKT RED',
    publisher: 'CD PROJEKT RED',
    releaseYear: 2020,
    platform: 'PC, PlayStation 5, Xbox Series X|S',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/header.jpg',
    genre: 'RPG',
  },
  {
    title: 'The Witcher 3: Wild Hunt',
    description: 'Ведьмак Геральт из Ривии ищет Цири и сталкивается с Дикой Охотой в огромном фэнтезийном мире.',
    developer: 'CD PROJEKT RED',
    publisher: 'CD PROJEKT RED',
    releaseYear: 2015,
    platform: 'PC, PlayStation 5, Xbox Series X|S, Nintendo Switch',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/292030/header.jpg',
    genre: 'RPG',
  },
  {
    title: 'Red Dead Redemption 2',
    description: 'История банды Ван дер Линде на закате Дикого Запада. Артур Морган проходит путь от верности к искуплению.',
    developer: 'Rockstar Games',
    publisher: 'Rockstar Games',
    releaseYear: 2019,
    platform: 'PC, PlayStation 4, Xbox One',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1174180/header.jpg',
    genre: 'Adventure',
  },
  {
    title: 'Grand Theft Auto V',
    description: 'Три героя, один город и криминальные истории Лос-Сантоса. Одиночная кампания и открытый мир.',
    developer: 'Rockstar North',
    publisher: 'Rockstar Games',
    releaseYear: 2013,
    platform: 'PC, PlayStation 5, Xbox Series X|S',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/271590/header.jpg',
    genre: 'Action',
  },
  {
    title: 'Minecraft',
    description: 'Песочница, в которой можно строить, добывать ресурсы и выживать в процедурно созданном мире.',
    developer: 'Mojang Studios',
    publisher: 'Xbox Game Studios',
    releaseYear: 2011,
    platform: 'PC, PlayStation, Xbox, Nintendo Switch',
    imageUrl: 'https://www.minecraft.net/content/dam/games/minecraft/key-art/Games_Subnav_Minecraft-300x465.jpg',
    genre: 'Survival',
  },
  {
    title: 'Elden Ring',
    description: 'Экшен-RPG от FromSoftware в Междуземье: сложные бои, открытый мир и наследие Кольца Элден.',
    developer: 'FromSoftware',
    publisher: 'Bandai Namco Entertainment',
    releaseYear: 2022,
    platform: 'PC, PlayStation 5, Xbox Series X|S',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg',
    genre: 'RPG',
  },
  {
    title: 'Counter-Strike 2',
    description: 'Командный тактический шутер. Две стороны, точная стрельба и соревновательные матчи 5 на 5.',
    developer: 'Valve',
    publisher: 'Valve',
    releaseYear: 2023,
    platform: 'PC',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/730/header.jpg',
    genre: 'Shooter',
  },
  {
    title: 'Forza Horizon 5',
    description: 'Открытые гонки по Мексике: сотни машин, фестивали и сезоны в ярком аркадном симуляторе.',
    developer: 'Playground Games',
    publisher: 'Xbox Game Studios',
    releaseYear: 2021,
    platform: 'PC, Xbox Series X|S',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1551360/header.jpg',
    genre: 'Racing',
  },
  {
    title: 'DOOM Eternal',
    description: 'Палач Рока возвращается, чтобы остановить вторжение демонов. Быстрый бой и агрессивный стиль.',
    developer: 'id Software',
    publisher: 'Bethesda Softworks',
    releaseYear: 2020,
    platform: 'PC, PlayStation 5, Xbox Series X|S, Nintendo Switch',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/782330/header.jpg',
    genre: 'Shooter',
  },
  {
    title: 'Resident Evil 4',
    description: 'Ремейк истории Леона Кеннеди: спасение дочери президента в европейской деревне, полной заражённых.',
    developer: 'Capcom',
    publisher: 'Capcom',
    releaseYear: 2023,
    platform: 'PC, PlayStation 5, Xbox Series X|S',
    imageUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/2050650/header.jpg',
    genre: 'Action',
  },
];

const demoUsers = [
  { name: 'Анна Соколова', email: 'anna@gamevault.local' },
  { name: 'Иван Петров', email: 'ivan@gamevault.local' },
  { name: 'Мария Орлова', email: 'maria@gamevault.local' },
];

async function upsertGenre(item) {
  return prisma.genre.upsert({
    where: { name: item.name },
    update: { description: item.description },
    create: item,
  });
}

async function upsertUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role, isActive: true },
    create: { name, email, passwordHash, role, isActive: true },
  });
}

async function upsertGame(item, genreId) {
  const data = {
    title: item.title,
    description: item.description,
    developer: item.developer,
    publisher: item.publisher,
    releaseYear: item.releaseYear,
    platform: item.platform,
    imageUrl: item.imageUrl,
    genreId,
  };

  const existing = await prisma.game.findFirst({ where: { title: item.title }, select: { id: true } });
  if (existing) {
    return prisma.game.update({ where: { id: existing.id }, data });
  }
  return prisma.game.create({ data });
}

async function main() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.SEED_USER_PASSWORD) {
    throw new Error('Для seed нужны ADMIN_EMAIL, ADMIN_PASSWORD и SEED_USER_PASSWORD в backend/.env');
  }

  const genreByName = new Map();
  for (const genre of genres) {
    const saved = await upsertGenre(genre);
    genreByName.set(saved.name, saved);
  }

  await upsertUser({
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
    role: 'ADMIN',
  });

  for (const user of demoUsers) {
    await upsertUser({
      ...user,
      password: env.SEED_USER_PASSWORD,
      role: 'USER',
    });
  }

  for (const game of games) {
    const genre = genreByName.get(game.genre);
    await upsertGame(game, genre.id);
  }

  const [userCount, gameCount, genreCount, reviewCount] = await Promise.all([
    prisma.user.count(),
    prisma.game.count(),
    prisma.genre.count(),
    prisma.review.count(),
  ]);

  console.log(`Seed завершён: пользователей ${userCount}, игр ${gameCount}, жанров ${genreCount}, отзывов ${reviewCount}.`);
  console.log(`Администратор: ${env.ADMIN_EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
