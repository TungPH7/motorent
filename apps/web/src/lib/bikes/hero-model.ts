import type { PublicBikeModel } from '@motorent/contracts/public-site';

/**
 * The model whose photo stands in for the 3D bike on the home page (§6.6.1, Phase 1b): the first
 * electric model with a photo, else the first model with one, else none (a text-only hero).
 */
export function heroModel(models: readonly PublicBikeModel[]): PublicBikeModel | null {
  const withPhoto = models.filter((model) => model.photos.length > 0);
  return withPhoto.find((model) => model.type === 'ELECTRIC') ?? withPhoto[0] ?? null;
}
