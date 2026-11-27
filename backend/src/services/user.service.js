import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { serializeReview, userSelect } from '../utils/serialize.js';

const reviewInclude = {
  user: { select: { id: true, name: true } },
  game: { select: { id: true, title: true, imageUrl: true } },
};

export async function listUsers(query) {
  const where = query.search
    ? {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
        ],
      }
    : {};

  const skip = (query.page - 1) * query.limit;
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: userSelect,
    }),
  ]);

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getUser(id, actor) {
  if (actor.role !== 'ADMIN' && actor.id !== id) {
    throw new AppError(403, 'Недостаточно прав');
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...userSelect,
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: reviewInclude,
      },
    },
  });

  if (!user) {
    throw new AppError(404, 'Пользователь не найден');
  }

  return {
    ...user,
    reviews: user.reviews.map(serializeReview),
  };
}

export async function updateUserRole(id, role, actor) {
  if (actor.id === id) {
    throw new AppError(403, 'Нельзя изменить собственную роль');
  }

  const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
  if (!user) {
    throw new AppError(404, 'Пользователь не найден');
  }

  if (user.role === 'ADMIN' && role !== 'ADMIN') {
    const otherAdmins = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true, NOT: { id } },
    });
    if (otherAdmins === 0) {
      throw new AppError(409, 'Нельзя снять роль с последнего активного администратора');
    }
  }

  return prisma.user.update({
    where: { id },
    data: { role },
    select: userSelect,
  });
}

export async function updateUserStatus(id, isActive, actor) {
  if (actor.id === id) {
    throw new AppError(403, 'Нельзя изменить статус собственной учётной записи');
  }

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!user) {
    throw new AppError(404, 'Пользователь не найден');
  }

  if (!isActive && user.role === 'ADMIN') {
    const otherAdmins = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true, NOT: { id } },
    });
    if (otherAdmins === 0) {
      throw new AppError(409, 'Нельзя заблокировать последнего активного администратора');
    }
  }

  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: userSelect,
  });
}
