import { prisma } from '../../database/prisma';
import type { Prisma } from '../../generated/prisma/client';

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
  lastLoginAt: true,
  passwordChangedAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const findAll = async () =>
  prisma.user.findMany({ orderBy: { createdAt: 'asc' }, select: userSelect });

const findById = async (id: string) =>
  prisma.user.findUnique({ where: { id }, select: userSelect });

const emailExists = async (email: string): Promise<boolean> =>
  (await prisma.user.count({ where: { email } })) > 0;

const create = async (data: Prisma.UserCreateInput) =>
  prisma.user.create({ data, select: userSelect });

const update = async (id: string, data: Prisma.UserUpdateInput) =>
  prisma.user.update({ where: { id }, data, select: userSelect });

const remove = async (id: string) => prisma.user.delete({ where: { id } });

export const userRepository = { findAll, findById, emailExists, create, update, remove };