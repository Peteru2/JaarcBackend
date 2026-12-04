import { prisma } from '../../database/prisma';
import type { Role } from '../../generated/prisma/client';

interface UserRecord {
  id: string;
  email: string;
  name: string;
  password: string;
  role: Role;
}

const userSelect = {
  id: true,
  email: true,
  name: true,
  password: true,
  role: true,
} as const;

const findByEmail = async (email: string): Promise<UserRecord | null> =>
  prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: userSelect,
  });

const findById = async (id: string): Promise<UserRecord | null> =>
  prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

export const authRepository = {
  findByEmail,
  findById,
};