import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, emptyBoard, parseBoard } from '../public/board.js';

const good = () => ({
  target: 200, bonus: 15, off: [],
  players: [{ id: 'a', name: 'Ann', color: '#ffc62e' }],
  rounds: [{ id: 'r1', scores: { a: 41 } }, { id: 'r2', scores: { a: null } }],
  games: [{ date: '2026-01-02', winner: 'a', finals: [{ id: 'a', name: 'Ann', total: 210 }] }],
});

test('keeps a valid board, busts included', () => assert.deepEqual(parseBoard(good()), good()));
test('drops unknown fields', () => assert.deepEqual(parseBoard({ ...good(), rev: 9, extra: 1 }), good()));
test('refuses bad values', () => {
  for (const v of [null, [], {}, { ...good(), target: 5 }, { ...good(), rounds: [{ id: 'r', scores: { a: -1 } }] },
    { ...good(), rounds: [{ id: 'r', scores: { a: '9' } }] }, { ...good(), players: [{ id: 'a', name: '', color: '#ffc62e' }] },
    { ...good(), players: [{ id: 'a', name: 'Ann', color: 'red;x' }] }, { ...good(), players: Array(21).fill(good().players[0]) }])
    assert.equal(parseBoard(v), null);
});
test('an empty board is valid', () => assert.deepEqual(parseBoard(emptyBoard()), emptyBoard()));
test('older boards get the standard rules', () => {
  const { bonus, off, ...old } = good();
  assert.deepEqual(parseBoard(old), good());
});
test('settings are kept, and bad ones refused', () => {
  assert.deepEqual(parseBoard({ ...good(), bonus: 0, off: ['x2', '0', 'x2'] }).off, ['0', 'x2']);
  assert.equal(CARDS.length, 19);
  for (const v of [{ bonus: -1 }, { bonus: '15' }, { off: ['13'] }, { off: 'x2' }]) assert.equal(parseBoard({ ...good(), ...v }), null);
});
