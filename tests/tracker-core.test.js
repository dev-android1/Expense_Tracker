const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../tracker-core.js');

const sample = [
  { id: 'a', amount: 12.5, category: 'Food', description: 'Lunch', date: '2026-12-02' },
  { id: 'b', amount: 35, category: 'Travel', description: 'Train', date: '2026-11-28' },
  { id: 'c', amount: 7.5, category: 'Food', description: 'Coffee', date: '2026-12-06' }
];

test('adding, editing, and deleting expenses works by id', () => {
  const added = core.upsertExpense([], sample[0]);
  assert.equal(added.length, 1);
  const edited = core.upsertExpense(added, { ...sample[0], amount: 19, description: 'Dinner' });
  assert.equal(edited.length, 1);
  assert.equal(edited[0].amount, 19);
  assert.equal(edited[0].description, 'Dinner');
  const deleted = core.removeExpense(edited, 'a');
  assert.equal(deleted.length, 0);
  assert.equal(edited.length, 1, 'operations do not mutate the prior list');
});

test('dashboard calculations include totals, month spend, count, and category totals', () => {
  const summary = core.summarizeExpenses(sample, new Date(2026, 11, 8));
  assert.equal(summary.total, 55);
  assert.equal(summary.monthTotal, 20);
  assert.equal(summary.transactionCount, 3);
  assert.equal(summary.categoryTotals.Food, 20);
  assert.equal(summary.categoryTotals.Travel, 35);
});

test('category filtering and date sorting work without mutating the source', () => {
  const filtered = core.filterAndSortExpenses(sample, 'Food', true);
  assert.deepEqual(filtered.map((item) => item.id), ['c', 'a']);
  assert.deepEqual(core.filterAndSortExpenses(sample, 'all', false).map((item) => item.id), ['b', 'a', 'c']);
  assert.deepEqual(sample.map((item) => item.id), ['a', 'b', 'c']);
});

test('validation rejects empty, nonpositive, and malformed fields', () => {
  const errors = core.validateExpense({ amount: '0', description: '   ', category: 'Invalid', date: '2026-02-31' });
  assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date', 'description']);
  assert.deepEqual(core.validateExpense({ amount: '3.25', description: 'Coffee', category: 'Food', date: '2026-12-08' }), {});
});

test('date validation rejects impossible calendar dates', () => {
  assert.equal(core.isValidDate('2024-02-29'), true);
  assert.equal(core.isValidDate('2025-02-29'), false);
  assert.equal(core.isValidDate('2026-13-01'), false);
});
