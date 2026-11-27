import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import favoriteRoutes from './favorite.routes.js';
import gameRoutes from './game.routes.js';
import genreRoutes from './genre.routes.js';
import reviewRoutes from './review.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/games', gameRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/genres', genreRoutes);
router.use('/reviews', reviewRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);

export default router;
