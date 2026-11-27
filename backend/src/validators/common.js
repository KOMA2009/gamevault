import { z } from 'zod';

export const idParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive('Некорректный идентификатор'),
  }),
});

const emptyToUndefined = (value) => (value === '' || value === undefined || value === null ? undefined : value);

export const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
};
