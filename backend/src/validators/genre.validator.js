import { z } from 'zod';
import { idParamSchema } from './common.js';

export const genreBodySchema = z.object({
  name: z.string().trim().min(2, 'Название жанра слишком короткое').max(40, 'Название жанра слишком длинное'),
  description: z.string().trim().max(500, 'Описание слишком длинное').optional(),
});

export const createGenreSchema = z.object({
  body: genreBodySchema,
});

export const updateGenreSchema = z.object({
  params: idParamSchema.shape.params,
  body: genreBodySchema.partial().refine((value) => Object.keys(value).length > 0, {
    message: 'Нет данных для обновления',
  }),
});

export const genreIdSchema = idParamSchema;
