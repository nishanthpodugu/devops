const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidId, normalizeTitle } = require('../utils/validation');

test('accepts positive safe task IDs', () => {
  assert.equal(isValidId('1'), true);
  assert.equal(isValidId('42'), true);
});
test('rejects invalid task IDs', () => {
  for (const id of ['0', '-1', '1.5', 'abc', '9007199254740992']) {
    assert.equal(isValidId(id), false);
  }
});
test('trims valid task titles', () => {
  assert.equal(normalizeTitle('  Buy milk  '), 'Buy milk');
});
test('rejects invalid task titles', () => {
  assert.equal(normalizeTitle('  '), null);
  assert.equal(normalizeTitle(42), null);
  assert.equal(normalizeTitle('x'.repeat(256)), null);
});
