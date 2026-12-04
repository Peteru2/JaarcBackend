// utils/getAdminId.ts
import type { Request } from 'express';
import { ApiError } from './ApiError';
import { Messages } from '../constants/messages';

export const getAdminId = (req: Request): string => {
  const adminId = req.user?.id;
  if (!adminId) {
    throw ApiError.unauthorized(Messages.UNAUTHORIZED);
  }
  return adminId;
};