import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeTags, readTags } from '../src/lib/tags.ts';

test('legacy JSON string and unquoted text both produce tag lists', () => {
  for (const value of ['a, b,,c-d', '"a, b,,c-d"']) {
    assert.deepEqual(readTags(value), ['a', 'b', 'c-d']);
  }
});
test('preserve existing tag arrays and punctuation', () => {
  const original = ['one, two', 'three-four'];
  assert.deepEqual(readTags(JSON.stringify(original)), original);
  assert.deepEqual(readTags(original), original);
});
test('empty and invalid entries never reach React as objects', () => {
  for (const value of [null, '', 'null', '{}', '[1,{},null," "]']) assert.deepEqual(readTags(value), []);
});
test('new CSV input round trips through the array storage format', () => {
  assert.deepEqual(readTags(JSON.stringify(normalizeTags('apple, pear'))), ['apple', 'pear']);
});
