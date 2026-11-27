import { z } from 'zod';
import { idParamSchema, paginationQuery } from './common.js';

const emptyToUndefined = (value) => (value === '' || value === undefined || value === null ? undefined : value);

const reviewBody = z.object({
  rating: z.coerce.number().int().min(1, 'Оценка от 1 до 10').max(10, 'Оценка от 1 до 10'),
  comment: z.string().trim().min(3, 'Комментарий слишком короткий').max(2000, 'Комментарий слишком длинный'),
  gameId: z.coerce.number().int().positive('Укажите игру'),
});

export const listReviewsSchema = z.object({
  query: z.object({
    ...paginationQuery,
    limit: z.coerce.number().int().min(1).max(50).default(20),
    gameId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    userId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  }),
});

export const createReviewSchema = z.object({
  body: reviewBody,
});

export const updateReviewSchema = z.object({
  params: idParamSchema.shape.params,
  body: reviewBody.omit({ gameId: true }).partial().refine((value) => Object.keys(value).length > 0, {
    message: 'Нет данных для обновления',
  }),
});

export const reviewIdSchema = idParamSchema;
