import { z } from 'zod';

export const createFavoriteSchema = z.object({
  body: z.object({
    gameId: z.coerce.number().int().positive('Укажите игру'),
  }).strict(),
});

export const favoriteGameParamSchema = z.object({
  params: z.object({
    gameId: z.coerce.number().int().positive('Некорректный идентификатор игры'),
  }),
});
