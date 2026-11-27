import { Router } from 'express';
import * as gameController from '../controllers/game.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGameSchema, gameIdSchema, listGamesSchema, updateGameSchema } from '../validators/game.validator.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/', validate(listGamesSchema), gameController.list);
router.get('/:id', validate(gameIdSchema), gameController.getById);
router.post('/', ...adminOnly, validate(createGameSchema), gameController.create);
router.patch('/:id', ...adminOnly, validate(updateGameSchema), gameController.update);
router.delete('/:id', ...adminOnly, validate(gameIdSchema), gameController.remove);

export default router;
