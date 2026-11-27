import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { serializeGameSummary } from '../utils/serialize.js';

const favoriteGameSelect = {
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

function serializeFavorite(row) {
  return {
    id: row.id,
    gameId: row.gameId,
    createdAt: row.createdAt,
    game: serializeGameSummary(row.game),
  };
}

export async function listFavorites(userId) {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { game: { select: favoriteGameSelect } },
  });
  return rows.map(serializeFavorite);
}

export async function addFavorite(userId, gameId) {
  const game = await prisma.game.findUnique({ where: { id: gameId }, select: { id: true } });
  if (!game) {
    throw new AppError(404, 'Игра не найдена');
  }

  try {
    const created = await prisma.favorite.create({
      data: { userId, gameId },
      include: { game: { select: favoriteGameSelect } },
    });
    return { created: true, favorite: serializeFavorite(created) };
  } catch (error) {
    if (error.code !== 'P2002') throw error;
    const existing = await prisma.favorite.findUnique({
      where: { userId_gameId: { userId, gameId } },
      include: { game: { select: favoriteGameSelect } },
    });
    return { created: false, favorite: serializeFavorite(existing) };
  }
}

export async function removeFavorite(userId, gameId) {
  const removed = await prisma.favorite.deleteMany({ where: { userId, gameId } });
  if (removed.count === 0) {
    throw new AppError(404, 'Этой игры нет в вашем избранном');
  }
}
