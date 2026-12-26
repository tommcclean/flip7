import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_ID, parseBoard } from '../src/board.ts';

const good = () => ({
  target: 200,
  players: [{ id: 'a', name: 'Ann', color: '#ffc62e' }],
  rounds: [{ id: 'r1', scores: { a: 41 as number | null } }, { id: 'r2', scores: { a: null } }],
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
test('board ids are long and plain', () => {
  assert.ok(BOARD_ID.test('abcdefgh23456789'));
  for (const id of ['short', 'ABCDEFGH23456789', 'abcdefgh2345678/']) assert.ok(!BOARD_ID.test(id));
});
