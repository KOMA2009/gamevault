import { z } from 'zod';
import { idParamSchema, paginationQuery } from './common.js';

const currentYear = new Date().getFullYear();

export const gameBodySchema = z.object({
  title: z.string().trim().min(1, 'Укажите название').max(150),
  description: z.string().trim().min(10, 'Описание должно содержать минимум 10 символов').max(5000),
  developer: z.string().trim().min(1, 'Укажите разработчика').max(120),
  publisher: z.string().trim().min(1, 'Укажите издателя').max(120),
  releaseYear: z.coerce.number().int().min(1970, 'Год не раньше 1970').max(currentYear + 1, 'Год слишком большой'),
  platform: z.string().trim().min(1, 'Укажите платформу').max(200),
  imageUrl: z.string().trim().url('Укажите корректный URL обложки').max(500),
  genreId: z.coerce.number().int().positive('Укажите жанр'),
});

const emptyToUndefined = (value) => (value === '' || value === undefined || value === null ? undefined : value);

export const listGamesSchema = z.object({
  query: z.object({
    ...paginationQuery,
    genre: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
    platform: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
    releaseYear: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1970).max(currentYear + 1).optional(),
    ),
    sortBy: z.enum(['title', 'releaseYear', 'createdAt', 'rating', 'popular']).default('createdAt'),
    order: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export const createGameSchema = z.object({
  body: gameBodySchema,
});

export const updateGameSchema = z.object({
  params: idParamSchema.shape.params,
  body: gameBodySchema.partial().refine((value) => Object.keys(value).length > 0, {
    message: 'Нет данных для обновления',
  }),
});

export const gameIdSchema = idParamSchema;
