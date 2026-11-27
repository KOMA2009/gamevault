import * as favoriteService from '../services/favorite.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const favorites = await favoriteService.listFavorites(req.user.id);
  res.status(200).json({ success: true, data: favorites });
});

export const create = asyncHandler(async (req, res) => {
  const result = await favoriteService.addFavorite(req.user.id, req.validated.body.gameId);
  res.status(result.created ? 201 : 200).json({ success: true, data: result.favorite });
});

export const remove = asyncHandler(async (req, res) => {
  await favoriteService.removeFavorite(req.user.id, req.validated.params.gameId);
  res.status(200).json({ success: true, message: 'Игра убрана из избранного' });
});
