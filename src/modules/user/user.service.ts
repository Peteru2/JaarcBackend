import type { Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';
import { generateUnusablePasswordHash } from '../../utils/passwordPolicy';
import { authEmails } from '../auth/auth.emails';
import { issueToken } from '../auth/token.service';
import { userRepository } from './user.repository';
import type { InviteUserInput, UpdateUserInput } from './user.validation';

interface Actor {
  id: string;
  name: string;
}

type StoredUser = NonNullable<Awaited<ReturnType<typeof userRepository.findById>>>;

// Never send internal timestamps beyond what the page needs.
const toPublic = (user: StoredUser) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  status: user.status,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const getAll = async () => (await userRepository.findAll()).map(toPublic);

const getExisting = async (id: string): Promise<StoredUser> => {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('Admin user not found.');
  return user;
};

const invite = async (input: InviteUserInput, actor: Actor) => {
  if (await userRepository.emailExists(input.email)) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  const user = await userRepository.create({
    name: input.name,
    email: input.email,
    role: input.role,
    status: 'INVITED',
    password: await generateUnusablePasswordHash(),
  });

  const token = await issueToken(user.id, 'INVITE');
  void authEmails.sendInvite({
    name: user.name,
    email: user.email,
    role: user.role,
    invitedBy: actor.name,
    token,
  });

  logger.info({ actorId: actor.id, targetId: user.id, role: user.role }, 'Admin user invited.');
  return toPublic(user);
};

const resendInvite = async (id: string, actor: Actor): Promise<void> => {
  const user = await getExisting(id);
  if (user.status !== 'INVITED') {
    throw ApiError.badRequest('Only accounts that have not accepted their invitation can be re-invited.');
  }

  const token = await issueToken(user.id, 'INVITE');
  void authEmails.sendInvite({
    name: user.name,
    email: user.email,
    role: user.role,
    invitedBy: actor.name,
    token,
  });
  logger.info({ actorId: actor.id, targetId: user.id }, 'Admin invitation re-sent.');
};

const update = async (id: string, input: UpdateUserInput, actor: Actor) => {
  const target = await getExisting(id);

  // This also means the last super admin can never be demoted or disabled.
  if (target.id === actor.id) {
    throw ApiError.badRequest('You cannot change your own role or status.');
  }

  const data: Prisma.UserUpdateInput = {};

  if (input.role) data.role = input.role;

  if (input.status === 'DISABLED') {
    data.status = 'DISABLED';
  }

  if (input.status === 'ACTIVE') {
    if (target.status !== 'DISABLED') {
      throw ApiError.badRequest('Only disabled accounts can be re-enabled.');
    }
    // Someone who never set a password goes back to "invited".
    data.status = target.passwordChangedAt || target.lastLoginAt ? 'ACTIVE' : 'INVITED';
  }

  const updated = await userRepository.update(id, data);

  logger.info(
    { actorId: actor.id, targetId: id, changes: input },
    'Admin user updated.'
  );
  return toPublic(updated);
};

const remove = async (id: string, actor: Actor): Promise<void> => {
  const target = await getExisting(id);
  if (target.status !== 'INVITED') {
    throw ApiError.badRequest(
      'Only accounts that have not accepted their invitation can be deleted. Disable the account instead.'
    );
  }
  await userRepository.remove(id);
  logger.info({ actorId: actor.id, targetId: id }, 'Pending admin invitation deleted.');
};

export const userService = { getAll, invite, resendInvite, update, remove };