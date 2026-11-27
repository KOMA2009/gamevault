import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { userSelect } from '../utils/serialize.js';

async function authenticate(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Требуется авторизация');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new AppError(401, 'Требуется авторизация');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'Токен отсутствует, недействителен или истёк');
  }

  const userId = Number(payload.userId);
  if (!Number.isInteger(userId)) {
    throw new AppError(401, 'Токен отсутствует, недействителен или истёк');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });

  if (!user) {
    throw new AppError(401, 'Пользователь не найден');
  }

  if (!user.isActive) {
    throw new AppError(403, 'Учётная запись заблокирована');
  }

  return user;
}

export async function requireAuth(req, res, next) {
  try {
    req.user = await authenticate(req);
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) {
    next();
    return;
  }

  try {
    req.user = await authenticate(req);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new AppError(403, 'Недостаточно прав'));
      return;
    }
    next();
  };
}
