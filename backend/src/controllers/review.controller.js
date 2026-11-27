import * as reviewService from '../services/review.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const result = await reviewService.listReviews(req.validated.query);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getById = asyncHandler(async (req, res) => {
  const review = await reviewService.getReview(req.validated.params.id);
  res.status(200).json({ success: true, data: review });
});

export const create = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user, req.validated.body);
  res.status(201).json({ success: true, data: review });
});

export const update = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(req.validated.params.id, req.user, req.validated.body);
  res.status(200).json({ success: true, data: review });
});

export const remove = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(req.validated.params.id, req.user);
  res.status(200).json({ success: true, message: 'Отзыв удалён' });
});
