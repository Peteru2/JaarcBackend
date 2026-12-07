import { prisma } from '../../database/prisma';
import type { Prisma, Role, UserStatus, UserTokenType } from '../../generated/prisma/client';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  password: string;
  role: Role;
  status: UserStatus;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  passwordChangedAt: Date | null;
  lastLoginAt: Date | null;
}

const userSelect = {
  id: true,
  email: true,
  name: true,
  password: true,
  role: true,
  status: true,
  failedLoginAttempts: true,
  lockedUntil: true,
  passwordChangedAt: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;

const findByEmail = async (email: string): Promise<UserRecord | null> =>
  prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: userSelect,
  });

const findById = async (id: string): Promise<UserRecord | null> =>
  prisma.user.findUnique({ where: { id }, select: userSelect });

const recordFailedLogin = async (id: string, attempts: number, lockedUntil: Date | null) =>
  prisma.user.update({
    where: { id },
    data: { failedLoginAttempts: attempts, lockedUntil },
  });

const recordSuccessfulLogin = async (id: string) =>
  prisma.user.update({
    where: { id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

const setPassword = async (id: string, passwordHash: string) =>
  prisma.user.update({
    where: { id },
    data: {
      password: passwordHash,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });

const createToken = async (data: {
  userId: string;
  type: UserTokenType;
  tokenHash: string;
  expiresAt: Date;
}) => prisma.userToken.create({ data });

const findValidToken = async (tokenHash: string, type: UserTokenType) =>
  prisma.userToken.findFirst({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } },
    include: { user: { select: userSelect } },
  });

const invalidateUserTokens = async (userId: string, type: UserTokenType) =>
  prisma.userToken.updateMany({
    where: { userId, type, usedAt: null },
    data: { usedAt: new Date() },
  });

const countRecentTokens = async (userId: string, type: UserTokenType, since: Date) =>
  prisma.userToken.count({ where: { userId, type, createdAt: { gte: since } } });

// Uses the token and sets the password in one step, so a link cannot be used twice.
const consumeTokenAndSetPassword = async (
  tokenId: string,
  userId: string,
  passwordHash: string,
  activate: boolean
): Promise<boolean> =>
  prisma.$transaction(async (tx) => {
    const used = await tx.userToken.updateMany({
      where: { id: tokenId, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (used.count !== 1) return false;

    await tx.user.update({
      where: { id: userId },
      data: {
        password: passwordHash,
        passwordChangedAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
        ...(activate ? { status: 'ACTIVE' as const } : {}),
      },
    });

    await tx.userToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    return true;
  });

export const authRepository = {
  findByEmail,
  findById,
  recordFailedLogin,
  recordSuccessfulLogin,
  setPassword,
  createToken,
  findValidToken,
  invalidateUserTokens,
  countRecentTokens,
  consumeTokenAndSetPassword,
};