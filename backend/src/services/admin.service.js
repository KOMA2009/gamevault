import { prisma } from '../config/prisma.js';
import { serializeReview, userSelect } from '../utils/serialize.js';

export async function getStats() {
  const [games, users, genres, reviews] = await Promise.all([
    prisma.game.count(),
    prisma.user.count(),
    prisma.genre.count(),
    prisma.review.count(),
  ]);

  return { games, users, genres, reviews };
}

export async function getActivity() {
  const [games, users, reviews] = await Promise.all([
    prisma.game.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        releaseYear: true,
        createdAt: true,
        genre: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: userSelect,
    }),
    prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: { select: { id: true, name: true } },
        game: { select: { id: true, title: true, imageUrl: true } },
      },
    }),
  ]);

  return {
    games,
    users,
    reviews: reviews.map(serializeReview),
  };
}
