import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReviewSchema, listReviewsSchema, reviewIdSchema, updateReviewSchema } from '../validators/review.validator.js';

const router = Router();

router.get('/', validate(listReviewsSchema), reviewController.list);
router.get('/:id', validate(reviewIdSchema), reviewController.getById);
router.post('/', requireAuth, validate(createReviewSchema), reviewController.create);
router.patch('/:id', requireAuth, validate(updateReviewSchema), reviewController.update);
router.delete('/:id', requireAuth, validate(reviewIdSchema), reviewController.remove);

export default router;
