import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import { sendSuccess } from '../utils/response.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const filter = {};
  if (role) filter.role = role;
  // Return only non-sensitive fields needed for assignment UI.
  const users = await User.find(filter).select('name role').sort({ name: 1 });
  return sendSuccess(res, 200, 'Users fetched', { users });
});
