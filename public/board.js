/* The board's shape: { target, bonus, off, players, rounds, games }. A score of null is a bust; a player missing from a round was not playing. */
/* Every card that scores. `off` lists the ones taken out of the deck. */
export const NUMBERS = Array.from({ length: 13 }, (_, i) => String(i));
export const BONUSES = ['+2', '+4', '+6', '+8', '+10', 'x2'];
export const CARDS = [...NUMBERS, ...BONUSES];

export const emptyBoard = () => ({ target: 200, bonus: 15, off: [], players: [], rounds: [], games: [] });

const obj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const count = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const list = (v, max) => Array.isArray(v) && v.length <= max;

/** Returns a clean copy holding only known fields, or null when anything is wrong. */
export function parseBoard(v) {
  if (!obj(v) || !count(v.target, 9999) || v.target < 10) return null;
  if (!list(v.players, 20) || !list(v.rounds, 500) || !list(v.games, 1000)) return null;

  const players = [];
  for (const p of v.players) {
    if (!obj(p) || !text(p.id, 32) || !text(p.name, 40) || typeof p.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(p.color)) return null;
    players.push({ id: p.id, name: p.name, color: p.color });
  }

  const rounds = [];
  for (const r of v.rounds) {
    if (!obj(r) || !text(r.id, 32) || !obj(r.scores)) return null;
    const scores = Object.entries(r.scores);
    if (scores.length > 40 || !scores.every(([k, s]) => text(k, 32) && (s === null || count(s, 999)))) return null;
    rounds.push({ id: r.id, scores: Object.fromEntries(scores) });
  }

  const games = [];
  for (const g of v.games) {
    if (!obj(g) || typeof g.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(g.date) || !text(g.winner, 32) || !list(g.finals, 40)) return null;
    const finals = [];
    for (const f of g.finals) {
      if (!obj(f) || !text(f.id, 32) || !text(f.name, 40) || !count(f.total, 99999)) return null;
      finals.push({ id: f.id, name: f.name, total: f.total });
    }
    games.push({ date: g.date, winner: g.winner, finals });
  }
  // Settings came later, so boards and backups without them get the standard rules.
  const bonus = v.bonus === undefined ? 15 : v.bonus, off = v.off === undefined ? [] : v.off;
  if (!count(bonus, 999) || !list(off, 40) || !off.every(c => CARDS.includes(c))) return null;
  return { target: v.target, bonus, off: CARDS.filter(c => off.includes(c)), players, rounds, games };
}
