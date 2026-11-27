import * as gameService from '../services/game.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const result = await gameService.listGames(req.validated.query);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getById = asyncHandler(async (req, res) => {
  const game = await gameService.getGame(req.validated.params.id);
  res.status(200).json({ success: true, data: game });
});

export const create = asyncHandler(async (req, res) => {
  const game = await gameService.createGame(req.validated.body);
  res.status(201).json({ success: true, data: game });
});

export const update = asyncHandler(async (req, res) => {
  const game = await gameService.updateGame(req.validated.params.id, req.validated.body);
  res.status(200).json({ success: true, data: game });
});

export const remove = asyncHandler(async (req, res) => {
  await gameService.deleteGame(req.validated.params.id);
  res.status(200).json({ success: true, message: 'Игра удалена' });
});
