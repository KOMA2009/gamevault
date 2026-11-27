import * as adminService from '../services/admin.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const stats = asyncHandler(async (req, res) => {
  const data = await adminService.getStats();
  res.status(200).json({ success: true, data });
});

export const activity = asyncHandler(async (req, res) => {
  const data = await adminService.getActivity();
  res.status(200).json({ success: true, data });
});
