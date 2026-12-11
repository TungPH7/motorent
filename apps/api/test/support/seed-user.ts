import type { Role } from '@motorent/contracts/roles';
import * as argon2 from 'argon2';
import type { PrismaService } from '../../src/database/prisma.service';

export interface SeedUserInput {
  username: string;
  password: string;
  role: Role;
  displayName?: string;
  isActive?: boolean;
}

/** Inserts an account straight into the database (no audit row), for e2e setup. */
export async function seedUser(
  prisma: PrismaService,
  input: SeedUserInput,
): Promise<{ id: string }> {
  return prisma.user.create({
    data: {
      username: input.username,
      displayName: input.displayName ?? input.username,
      passwordHash: await argon2.hash(input.password),
      role: input.role,
      isActive: input.isActive ?? true,
    },
    select: { id: true },
  });
}
