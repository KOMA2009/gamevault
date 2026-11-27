import { Router } from 'express';
import * as favoriteController from '../controllers/favorite.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createFavoriteSchema, favoriteGameParamSchema } from '../validators/favorite.validator.js';

const router = Router();

router.get('/', requireAuth, favoriteController.list);
router.post('/', requireAuth, validate(createFavoriteSchema), favoriteController.create);
router.delete('/:gameId', requireAuth, validate(favoriteGameParamSchema), favoriteController.remove);

export default router;
