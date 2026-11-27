import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const genreSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { games: true } },
};

async function assertUniqueName(name, ignoreId) {
  const existing = await prisma.genre.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'Жанр с таким названием уже существует');
  }
}

export async function listGenres() {
  return prisma.genre.findMany({
    orderBy: { name: 'asc' },
    select: genreSelect,
  });
}

export async function getGenre(id) {
  const genre = await prisma.genre.findUnique({
    where: { id },
    select: {
      ...genreSelect,
      games: {
        orderBy: { title: 'asc' },
        select: {
          id: true,
          title: true,
          releaseYear: true,
          imageUrl: true,
          platform: true,
        },
      },
    },
  });

  if (!genre) {
    throw new AppError(404, 'Жанр не найден');
  }

  return genre;
}

export async function createGenre(data) {
  await assertUniqueName(data.name);
  return prisma.genre.create({
    data: {
      name: data.name,
      description: data.description ?? '',
    },
    select: genreSelect,
  });
}

export async function updateGenre(id, data) {
  const current = await prisma.genre.findUnique({ where: { id }, select: { id: true } });
  if (!current) {
    throw new AppError(404, 'Жанр не найден');
  }

  if (data.name) {
    await assertUniqueName(data.name, id);
  }

  return prisma.genre.update({
    where: { id },
    data,
    select: genreSelect,
  });
}

export async function deleteGenre(id) {
  const genre = await prisma.genre.findUnique({
    where: { id },
    select: { id: true, _count: { select: { games: true } } },
  });

  if (!genre) {
    throw new AppError(404, 'Жанр не найден');
  }

  if (genre._count.games > 0) {
    throw new AppError(409, 'Нельзя удалить жанр, пока с ним связаны игры');
  }

  await prisma.genre.delete({ where: { id } });
}
