import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

function uniqueMessage(err) {
  const target = err.meta?.target;
  const fields = Array.isArray(target) ? target.join(', ') : String(target || '');
  if (fields.includes('email')) return 'Пользователь с таким email уже существует';
  if (fields.includes('name')) return 'Жанр с таким названием уже существует';
  if (fields.includes('userId') || fields.includes('gameId')) {
    return 'Вы уже оставили отзыв на эту игру';
  }
  return 'Такая запись уже существует';
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    res.status(400).json({ success: false, message: 'Некорректный JSON' });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Проверьте введённые данные',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }

  if (err?.code === 'P2002') {
    res.status(409).json({ success: false, message: uniqueMessage(err) });
    return;
  }

  if (err?.code === 'P2003') {
    res.status(409).json({
      success: false,
      message: 'Операция нарушает связь с существующими данными',
    });
    return;
  }

  if (err?.code === 'P2025') {
    res.status(404).json({ success: false, message: 'Запись не найдена' });
    return;
  }

  if (err?.code === 'P1001' || err?.code === 'P1000') {
    res.status(500).json({ success: false, message: 'База данных недоступна' });
    return;
  }

  console.error(err);
  res.status(500).json({ success: false, message: 'Внутренняя ошибка сервера' });
}
