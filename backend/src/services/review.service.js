import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { serializeReview } from '../utils/serialize.js';

const reviewInclude = {
  user: { select: { id: true, name: true } },
  game: { select: { id: true, title: true, imageUrl: true } },
};

export async function listReviews(query) {
  const where = {};

  if (query.gameId) where.gameId = query.gameId;
  if (query.userId) where.userId = query.userId;
  if (query.search) {
    where.OR = [
      { comment: { contains: query.search, mode: 'insensitive' } },
      { user: { name: { contains: query.search, mode: 'insensitive' } } },
      { game: { title: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [total, rows] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      include: reviewInclude,
    }),
  ]);

  return {
    items: rows.map(serializeReview),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getReview(id) {
  const review = await prisma.review.findUnique({
    where: { id },
    include: reviewInclude,
  });

  if (!review) {
    throw new AppError(404, 'Отзыв не найден');
  }

  return serializeReview(review);
}

export async function createReview(actor, data) {
  const game = await prisma.game.findUnique({
    where: { id: data.gameId },
    select: { id: true },
  });

  if (!game) {
    throw new AppError(404, 'Игра не найдена');
  }

  const existing = await prisma.review.findUnique({
    where: { userId_gameId: { userId: actor.id, gameId: data.gameId } },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'Вы уже оставили отзыв на эту игру');
  }

  const review = await prisma.review.create({
    data: {
      rating: data.rating,
      comment: data.comment,
      gameId: data.gameId,
      userId: actor.id,
    },
    include: reviewInclude,
  });

  return serializeReview(review);
}

async function getManagedReview(id, actor) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) {
    throw new AppError(404, 'Отзыв не найден');
  }
  if (actor.role !== 'ADMIN' && review.userId !== actor.id) {
    throw new AppError(403, 'Недостаточно прав для изменения этого отзыва');
  }
  return review;
}

export async function updateReview(id, actor, data) {
  await getManagedReview(id, actor);
  const review = await prisma.review.update({
    where: { id },
    data,
    include: reviewInclude,
  });
  return serializeReview(review);
}

export async function deleteReview(id, actor) {
  await getManagedReview(id, actor);
  await prisma.review.delete({ where: { id } });
}
