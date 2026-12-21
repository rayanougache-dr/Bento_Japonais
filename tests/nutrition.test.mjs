import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildDefaultSelection,
  buildOrderItem,
  computeTotals,
  countFilledSlots,
  createEmptySelection,
  filterCategoryGroups,
  formatPriceDa,
} from '../src/lib/nutrition.js';

const ingredients = JSON.parse(
  readFileSync(new URL('../src/data/ingredients.json', import.meta.url), 'utf8'),
);

test('buildDefaultSelection picks one available item per slot', () => {
  const selection = buildDefaultSelection(ingredients);
  assert.equal(countFilledSlots(selection), 5);
  assert.equal(selection.legumes.slug, 'salade-pommes-de-terre');
  assert.equal(selection.proteines.slug, 'saumon-grille');
  assert.equal(selection.feculents.slug, 'riz-basmati');
  assert.equal(selection.petits_ing.slug, 'tsukemono');
  assert.equal(selection.extras.slug, 'poulet-karaage');
});

test('computeTotals and buildOrderItem aggregate price, calories, and macros accurately', () => {
  const selection = buildDefaultSelection(ingredients);
  const totals = computeTotals(selection);
  assert.equal(totals.price_da, 1280);
  assert.equal(totals.calories, 735);
  assert.equal(totals.protein, 45.5);
  assert.equal(totals.carbs, 61);
  assert.equal(totals.fat, 33.5);

  const order = buildOrderItem(selection, 1);
  assert.equal(order.type, 'bento');
  assert.equal(order.unit_price_da, 1280);
  assert.equal(order.details.ingredients.length, 5);
});

test('createEmptySelection resets all 5 slots to null', () => {
  const empty = createEmptySelection();
  assert.equal(countFilledSlots(empty), 0);
  assert.deepEqual(computeTotals(empty), {
    price_da: 0,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
  });
});

test('filterCategoryGroups shows single category by default and searches across all categories', () => {
  const single = filterCategoryGroups(ingredients, 'legumes', '');
  assert.equal(single.length, 1);
  assert.equal(single[0].slotMeta.key, 'legumes');
  assert.equal(single[0].items.length, 5);

  const all = filterCategoryGroups(ingredients, 'all', '');
  assert.equal(all.length, 5);

  const searchResult = filterCategoryGroups(ingredients, 'legumes', 'gyoza');
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].slotMeta.key, 'extras');
  assert.equal(searchResult[0].items[0].slug, 'gyoza');
});

test('formatPriceDa formats integer amounts cleanly', () => {
  assert.match(formatPriceDa(1280), /1[\s\u202f\u00a0]?280 DA/);
});
