import { z } from 'zod';

const nameSchema = z
  .string({ required_error: 'Укажите имя' })
  .trim()
  .min(2, 'Имя должно содержать минимум 2 символа')
  .max(60, 'Имя не длиннее 60 символов');

const emailSchema = z
  .string({ required_error: 'Укажите email' })
  .trim()
  .email('Укажите корректный email')
  .max(120);

const passwordSchema = z
  .string({ required_error: 'Укажите пароль' })
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .max(72, 'Пароль не длиннее 72 символов')
  .regex(/[A-Za-zА-Яа-яЁё]/, 'Пароль должен содержать букву')
  .regex(/\d/, 'Пароль должен содержать цифру');

export const registerSchema = z.object({
  body: z.object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: emailSchema,
    password: z.string({ required_error: 'Укажите пароль' }).min(1, 'Укажите пароль').max(72),
  }),
});
