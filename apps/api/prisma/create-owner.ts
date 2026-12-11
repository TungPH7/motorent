/**
 * Creates the first owner account, once (spec §6.2: there is no sign-up).
 *   OWNER_USERNAME=chu OWNER_DISPLAY_NAME="Chủ tiệm" OWNER_PASSWORD=… pnpm --filter @motorent/api user:create-owner
 * Exits with 1 when an owner already exists or the input is invalid. Writes a USER_CREATED audit row
 * whose actor is the new owner.
 */
import 'dotenv/config';
import { createUserRequestSchema } from '@motorent/contracts/users';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';

async function main(): Promise<number> {
  const parsed = createUserRequestSchema.safeParse({
    username: process.env.OWNER_USERNAME,
    displayName: process.env.OWNER_DISPLAY_NAME,
    password: process.env.OWNER_PASSWORD,
    role: 'OWNER',
  });
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    console.error(`Invalid OWNER_* variables: ${fields}`);
    return 1;
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' }),
  });
  try {
    const passwordHash = await argon2.hash(parsed.data.password);
    const created = await prisma.$transaction(async (tx) => {
      if ((await tx.user.count({ where: { role: 'OWNER' } })) > 0) return null;
      const user = await tx.user.create({
        data: {
          username: parsed.data.username,
          displayName: parsed.data.displayName,
          passwordHash,
          role: 'OWNER',
        },
      });
      const after: Prisma.InputJsonObject = {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: null,
        createdAt: user.createdAt.toISOString(),
      };
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'USER_CREATED',
          entityType: 'User',
          entityId: user.id,
          before: Prisma.DbNull,
          after,
        },
      });
      return user;
    });
    if (!created) {
      console.error('An owner already exists');
      return 1;
    }
    console.log(`Owner "${created.username}" created`);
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
