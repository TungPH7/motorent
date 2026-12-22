import { describe, expect, it } from 'vitest';
import { shopValueId, shopValueRefSchema } from './shop-values.js';

describe('shopValueRefSchema', () => {
  it('needs a model for a model price', () => {
    expect(shopValueRefSchema.safeParse({ key: 'MODEL_DAY', modelId: null }).success).toBe(false);
    expect(shopValueRefSchema.safeParse({ key: 'MODEL_DAY', modelId: 'm1' }).success).toBe(true);
  });

  it('refuses a model on a shop-wide number', () => {
    expect(shopValueRefSchema.safeParse({ key: 'OPENING_HOURS', modelId: 'm1' }).success).toBe(
      false,
    );
    expect(shopValueRefSchema.safeParse({ key: 'OPENING_HOURS', modelId: null }).success).toBe(
      true,
    );
  });
});

describe('shopValueId', () => {
  it('has a form with the model and one without', () => {
    expect(shopValueId({ key: 'MODEL_DAY', modelId: 'm1' })).toBe('MODEL_DAY:m1');
    expect(shopValueId({ key: 'OPENING_HOURS', modelId: null })).toBe('OPENING_HOURS');
  });
});
