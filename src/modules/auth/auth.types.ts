import type { Role } from '../../generated/prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface JwtPayload {
  sub: string;
  email: string;
}

export interface LoginResult {
  user: AuthenticatedUser;
  token: string;
  expiresIn: string;
}