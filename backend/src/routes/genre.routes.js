import { Router } from 'express';
import * as genreController from '../controllers/genre.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGenreSchema, genreIdSchema, updateGenreSchema } from '../validators/genre.validator.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/', genreController.list);
router.get('/:id', validate(genreIdSchema), genreController.getById);
router.post('/', ...adminOnly, validate(createGenreSchema), genreController.create);
router.patch('/:id', ...adminOnly, validate(updateGenreSchema), genreController.update);
router.delete('/:id', ...adminOnly, validate(genreIdSchema), genreController.remove);

export default router;
