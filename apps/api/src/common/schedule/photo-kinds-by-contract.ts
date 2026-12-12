import type { PhotoKind } from '@motorent/contracts/photos';
import type { Prisma } from '../../generated/prisma/client';

/** The kinds of the photos already on the server for each contract asked. */
export async function photoKindsByContract(
  db: Prisma.TransactionClient,
  contractIds: readonly string[],
): Promise<Map<string, PhotoKind[]>> {
  const photos = await db.photo.findMany({
    where: { ownerType: 'CONTRACT', ownerId: { in: [...contractIds] } },
    select: { ownerId: true, kind: true },
  });
  const kinds = new Map<string, PhotoKind[]>();
  for (const photo of photos)
    kinds.set(photo.ownerId, [...(kinds.get(photo.ownerId) ?? []), photo.kind]);
  return kinds;
}
