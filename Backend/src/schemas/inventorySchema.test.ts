import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { baseStockSchema, stockSchema } from './inventorySchema';

describe('stock schemas', () => {
  it('accepts only positive whole units for paint bases', () => {
    assert.equal(baseStockSchema.safeParse({ cantidad: 2 }).success, true);
    assert.equal(baseStockSchema.safeParse({ cantidad: 0.5 }).success, false);
    assert.equal(baseStockSchema.safeParse({ cantidad: 0 }).success, false);
  });

  it('allows fractional positive milliliters for pigments', () => {
    assert.equal(stockSchema.safeParse({ cantidad: 0.5 }).success, true);
    assert.equal(stockSchema.safeParse({ cantidad: 0 }).success, false);
  });
});
