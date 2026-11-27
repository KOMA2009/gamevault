import * as genreService from '../services/genre.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const genres = await genreService.listGenres();
  res.status(200).json({ success: true, data: genres });
});

export const getById = asyncHandler(async (req, res) => {
  const genre = await genreService.getGenre(req.validated.params.id);
  res.status(200).json({ success: true, data: genre });
});

export const create = asyncHandler(async (req, res) => {
  const genre = await genreService.createGenre(req.validated.body);
  res.status(201).json({ success: true, data: genre });
});

export const update = asyncHandler(async (req, res) => {
  const genre = await genreService.updateGenre(req.validated.params.id, req.validated.body);
  res.status(200).json({ success: true, data: genre });
});

export const remove = asyncHandler(async (req, res) => {
  await genreService.deleteGenre(req.validated.params.id);
  res.status(200).json({ success: true, message: 'Жанр удалён' });
});
