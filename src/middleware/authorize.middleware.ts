import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../generated/prisma/client';
import { ApiError } from '../utils/ApiError';
import { Messages } from '../constants/messages';

export const authorize =
  (...allowedRoles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized(Messages.UNAUTHORIZED));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('You do not have permission to perform this action.'));
      return;
    }

    next();
  };