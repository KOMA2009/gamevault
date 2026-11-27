import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { serializeGameDetails, serializeGameSummary } from '../utils/serialize.js';

const gameListSelect = {
  id: true,
  title: true,
  description: true,
  developer: true,
  publisher: true,
  releaseYear: true,
  platform: true,
  imageUrl: true,
  genreId: true,
  createdAt: true,
  updatedAt: true,
  genre: { select: { id: true, name: true } },
  reviews: { select: { rating: true } },
};

function buildWhere(query) {
  const where = {};

  if (query.search) {
    where.title = { contains: query.search, mode: 'insensitive' };
  }

  if (query.platform) {
    where.platform = { contains: query.platform, mode: 'insensitive' };
  }

  if (query.releaseYear) {
    where.releaseYear = query.releaseYear;
  }

  if (query.genre) {
    const asNumber = Number(query.genre);
    const isId = Number.isInteger(asNumber) && String(asNumber) === String(query.genre);
    where.genre = isId
      ? { id: asNumber }
      : { name: { equals: query.genre, mode: 'insensitive' } };
  }

  return where;
}

function buildOrderBy(sortBy, order) {
  if (sortBy === 'rating') {
    return { reviews: { _avg: { rating: order } } };
  }
  if (sortBy === 'popular') {
    return { reviews: { _count: order } };
  }
  return { [sortBy]: order };
}

function uniquePlatforms(rows) {
  const names = new Set();
  for (const row of rows) {
    for (const part of row.platform.split(',')) {
      const name = part.trim();
      if (name) names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'ru'));
}

async function ensureGenre(genreId) {
  const genre = await prisma.genre.findUnique({ where: { id: genreId } });
  if (!genre) {
    throw new AppError(404, 'Жанр не найден');
  }
  return genre;
}

export async function listGames(query) {
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, rows, platformRows] = await Promise.all([
    prisma.game.count({ where }),
    prisma.game.findMany({
      where,
      orderBy: buildOrderBy(query.sortBy, query.order),
      skip,
      take: query.limit,
      select: gameListSelect,
    }),
    prisma.game.findMany({ select: { platform: true } }),
  ]);

  return {
    items: rows.map(serializeGameSummary),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      platforms: uniquePlatforms(platformRows),
    },
  };
}

export async function getGame(id) {
  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      genre: true,
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!game) {
    throw new AppError(404, 'Игра не найдена');
  }

  return serializeGameDetails(game);
}

export async function createGame(data) {
  await ensureGenre(data.genreId);
  const game = await prisma.game.create({
    data,
    include: {
      genre: true,
      reviews: { include: { user: { select: { id: true, name: true } } } },
    },
  });
  return serializeGameDetails(game);
}

export async function updateGame(id, data) {
  if (data.genreId) {
    await ensureGenre(data.genreId);
  }

  try {
    const game = await prisma.game.update({
      where: { id },
      data,
      include: {
        genre: true,
        reviews: { include: { user: { select: { id: true, name: true } } } },
      },
    });
    return serializeGameDetails(game);
  } catch (error) {
    if (error.code === 'P2025') {
      throw new AppError(404, 'Игра не найдена');
    }
    throw error;
  }
}

export async function deleteGame(id) {
  try {
    await prisma.game.delete({ where: { id } });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new AppError(404, 'Игра не найдена');
    }
    throw error;
  }
}
