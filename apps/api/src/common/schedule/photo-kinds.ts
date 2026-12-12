import { missingPhotoKinds, type PhotoKind, type PhotoOwnerType } from '@motorent/contracts/photos';
import type { Prisma } from '../../generated/prisma/client';

/** The kinds of the photos already on the server for each owner asked, of one occasion. */
export async function photoKindsByOwner(
  db: Prisma.TransactionClient,
  ownerType: PhotoOwnerType,
  ownerIds: readonly string[],
): Promise<Map<string, PhotoKind[]>> {
  const photos = await db.photo.findMany({
    where: { ownerType, ownerId: { in: [...ownerIds] } },
    select: { ownerId: true, kind: true },
  });
  const kinds = new Map<string, PhotoKind[]>();
  for (const photo of photos) {
    kinds.set(photo.ownerId, [...(kinds.get(photo.ownerId) ?? []), photo.kind]);
  }
  return kinds;
}

/** The photos of a contract on the server, occasion by occasion. */
export interface ContractPhotoKinds {
  handover: PhotoKind[];
  return: PhotoKind[];
  /** By swap id: the bike taken back, and the bike handed over. */
  swaps: Map<string, { old: PhotoKind[]; new: PhotoKind[] }>;
}

/** The photos of each contract asked: its handover, its return and both sides of its swaps. */
export async function contractPhotoKinds(
  db: Prisma.TransactionClient,
  contracts: readonly { id: string; swaps: readonly { id: string }[] }[],
): Promise<Map<string, ContractPhotoKinds>> {
  const ids = contracts.map((contract) => contract.id);
  const swapIds = contracts.flatMap((contract) => contract.swaps.map((swap) => swap.id));
  const [handover, returned, swapOld, swapNew] = await Promise.all([
    photoKindsByOwner(db, 'CONTRACT', ids),
    photoKindsByOwner(db, 'RETURN', ids),
    photoKindsByOwner(db, 'SWAP_OLD', swapIds),
    photoKindsByOwner(db, 'SWAP_NEW', swapIds),
  ]);
  return new Map(
    contracts.map((contract) => [
      contract.id,
      {
        handover: handover.get(contract.id) ?? [],
        return: returned.get(contract.id) ?? [],
        swaps: new Map(
          contract.swaps.map((swap) => [
            swap.id,
            { old: swapOld.get(swap.id) ?? [], new: swapNew.get(swap.id) ?? [] },
          ]),
        ),
      },
    ]),
  );
}

export const NO_PHOTOS: ContractPhotoKinds = { handover: [], return: [], swaps: new Map() };

/** Some required photo of the rental is not on the server yet: at handover, a swap or the return. */
export function photosMissing(contract: { return: unknown }, kinds: ContractPhotoKinds): boolean {
  const swaps = [...kinds.swaps.values()];
  return (
    missingPhotoKinds('CONTRACT', kinds.handover).length > 0 ||
    swaps.some(
      (swap) =>
        missingPhotoKinds('SWAP_OLD', swap.old).length > 0 ||
        missingPhotoKinds('SWAP_NEW', swap.new).length > 0,
    ) ||
    (contract.return !== null && missingPhotoKinds('RETURN', kinds.return).length > 0)
  );
}
