import { prisma } from '../database/prisma';

const COUNTER_KEYS = {
  INV: 'investment',
  DON: 'donation',
  PTN: 'partnership',
} as const;

export type ReferencePrefix = keyof typeof COUNTER_KEYS;

// Atomic in PostgreSQL, so simultaneous submissions never share a number.
export const generateReferenceNumber = async (prefix: ReferencePrefix): Promise<string> => {
  const year = new Date().getFullYear();
  const key = `${COUNTER_KEYS[prefix]}-${year}`;

  const counter = await prisma.referenceCounter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });

  return `JAARC-${prefix}-${year}-${String(counter.value).padStart(4, '0')}`;
};