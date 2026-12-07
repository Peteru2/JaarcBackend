import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { Messages } from '../../constants/messages';
import { HttpStatus } from '../../constants/httpStatus';
import { userService } from './user.service';
import type { InviteUserInput, UpdateUserInput } from './user.validation';

const getActor = (req: Request): { id: string; name: string } => {
  if (!req.user) throw ApiError.unauthorized(Messages.UNAUTHORIZED);
  return { id: req.user.id, name: req.user.name };
};

const list = asyncHandler(async (_req: Request, res: Response) => {
  sendSuccess(res, await userService.getAll(), 'Admin users retrieved successfully.');
});

const invite = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.invite(req.body as InviteUserInput, getActor(req));
  sendSuccess(res, user, 'Invitation sent.', HttpStatus.CREATED);
});

const resendInvite = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await userService.resendInvite(id, getActor(req));
  sendSuccess(res, null, 'Invitation sent again.');
});

const update = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const user = await userService.update(id, req.body as UpdateUserInput, getActor(req));
  sendSuccess(res, user, 'Admin user updated.');
});

const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  await userService.remove(id, getActor(req));
  sendSuccess(res, null, 'Invitation deleted.');
});

export const userController = { list, invite, resendInvite, update, remove };