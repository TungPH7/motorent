/**
 * Sets a new password for one account and signs it out everywhere. For an owner who forgot the password:
 * the owner is the only one who can reset passwords in A2, so without this the shop is locked out.
 *   RESET_USERNAME=chu RESET_PASSWORD=… pnpm --filter @motorent/api user:reset-password
 * Exits with 1 when the account does not exist or the input is invalid. Writes a USER_PASSWORD_RESET
 * audit row whose actor is the account itself (nobody is signed in to do it).
 */
import 'dotenv/config';
import { usernameSchema } from '@motorent/contracts/auth';
import { newPasswordSchema } from '@motorent/contracts/users';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { z } from 'zod';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';

const inputSchema = z.object({
  RESET_USERNAME: usernameSchema,
  RESET_PASSWORD: newPasswordSchema,
});

async function main(): Promise<number> {
  const parsed = inputSchema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    console.error(`Invalid variables: ${fields}`);
    return 1;
  }
  const { RESET_USERNAME: username, RESET_PASSWORD: password } = parsed.data;
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' }),
  });
  try {
    const passwordHash = await argon2.hash(password);
    const reset = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { username } });
      if (!target) return false;
      await tx.user.update({ where: { id: target.id }, data: { passwordHash } });
      await tx.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      const summary: Prisma.InputJsonObject = {
        id: target.id,
        username: target.username,
        displayName: target.displayName,
        role: target.role,
        isActive: target.isActive,
        lastLoginAt: target.lastLoginAt?.toISOString() ?? null,
        createdAt: target.createdAt.toISOString(),
      };
      await tx.auditLog.create({
        data: {
          actorId: target.id,
          action: 'USER_PASSWORD_RESET',
          entityType: 'User',
          entityId: target.id,
          before: summary,
          after: summary,
        },
      });
      return true;
    });
    if (!reset) {
      console.error(`No account "${username}"`);
      return 1;
    }
    console.log(`Password of "${username}" reset; every session signed out`);
    return 0;
  } finally {
    await prisma.$disconnect();
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  },
);
