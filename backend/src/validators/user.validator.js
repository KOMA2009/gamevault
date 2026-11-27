import { z } from 'zod';
import { idParamSchema, paginationQuery } from './common.js';

export const listUsersSchema = z.object({
  query: z.object({
    ...paginationQuery,
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
});

export const userIdSchema = idParamSchema;

export const updateRoleSchema = z.object({
  params: idParamSchema.shape.params,
  body: z.object({
    role: z.enum(['USER', 'ADMIN'], { required_error: 'Укажите роль USER или ADMIN' }),
  }),
});

export const updateStatusSchema = z.object({
  params: idParamSchema.shape.params,
  body: z.object({
    isActive: z.boolean({ required_error: 'Укажите статус isActive' }),
  }),
});
