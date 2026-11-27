import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listUsersSchema, updateRoleSchema, updateStatusSchema, userIdSchema } from '../validators/user.validator.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/', ...adminOnly, validate(listUsersSchema), userController.list);
router.get('/:id', requireAuth, validate(userIdSchema), userController.getById);
router.patch('/:id/role', ...adminOnly, validate(updateRoleSchema), userController.updateRole);
router.patch('/:id/status', ...adminOnly, validate(updateStatusSchema), userController.updateStatus);

export default router;
