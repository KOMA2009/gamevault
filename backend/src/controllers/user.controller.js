import * as userService from '../services/user.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.validated.query);
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
});

export const getById = asyncHandler(async (req, res) => {
  const user = await userService.getUser(req.validated.params.id, req.user);
  res.status(200).json({ success: true, data: user });
});

export const updateRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(
    req.validated.params.id,
    req.validated.body.role,
    req.user,
  );
  res.status(200).json({ success: true, data: user });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(
    req.validated.params.id,
    req.validated.body.isActive,
    req.user,
  );
  res.status(200).json({ success: true, data: user });
});
