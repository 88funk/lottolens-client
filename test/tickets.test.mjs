import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectGame, extractBoards, formatTicket } from '../src/tickets.ts';
import { checkTicket } from '../src/api.ts';

test('extracts printed boards without including date and ticket metadata', () => {
  const text = 'NATIONAL LOTTERY\nLOTTO 5 MAX\nDRAW DATE: 25/11/2026\nA: 07 08 28 35 38 51\nBoard B: 06 17 26 33 43 45\nTICKET ID 123456';
  const game = detectGame(text);
  assert.equal(game, 'lotto2');
  assert.equal(formatTicket(extractBoards(text).join('\n'), game), '7,8,28,35,38,51|6,17,26,33,43,45');
});

test('keeps the PowerBall last and can match a main number', () => {
  const text = 'POWERBALL XTRA\nA. 06 17 26 33 43 PB: 06';
  assert.equal(detectGame(text), 'powerball1');
  assert.equal(formatTicket(extractBoards(text).join('\n'), 'powerball1'), '6,17,26,33,43,6');
});

test('leaves conflicting game names for user review', () => {
  assert.equal(detectGame('LOTTO\nLOTTO PLUS 1'), undefined);
});

test('rejects invalid, repeated and missing selections', () => {
  for (const input of ['', '1 2 3 4 5', '1 1 3 4 5 6', '1 2 3 4 5 53']) {
    assert.throws(() => formatTicket(input, 'lotto'));
  }
  assert.throws(() => formatTicket('1 2 3 4 5 21', 'powerball'));
  assert.throws(() => formatTicket('1 2 3 4 51 1', 'powerball'));
});

test('POSTs the exact backend contract and preserves nullable payouts', async t => {
  const row = { winningNumberAndBonus: '1,2,3,4,5,6 + 7', board: '1,2,3,4,5,6',
    result: '6 matches', matchCount: 6, matchedNumbers: '1,2,3,4,5,6', payout: null };
  const mockedFetch = t.mock.method(globalThis, 'fetch', async () => Response.json([row]));
  assert.deepEqual(await checkTicket('http://10.0.2.2:8080/', 'lotto', row.board), [row]);
  const [url, options] = mockedFetch.mock.calls[0].arguments;
  assert.equal(url, 'http://10.0.2.2:8080/api/lotto-results/check-ticket/?game=lotto');
  assert.equal(options.method, 'POST');
  assert.match(options.headers['Content-Type'], /^text\/plain/);
  assert.equal(options.body, row.board);
});

test('surfaces upstream draw errors instead of presenting a losing result', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([{
    winningNumberAndBonus: '', board: '1,2,3,4,5,6', result: 'Draw feed unavailable',
    matchCount: 0, matchedNumbers: '', payout: null,
  }]));
  await assert.rejects(checkTicket('http://10.0.2.2:8080', 'lotto', '1,2,3,4,5,6'), /Draw feed unavailable/);
});

test('reads and formats Daily Lotto boards without a bonus ball', () => {
  const text = 'NATIONAL LOTTERY\nDAILY LOTTO\nA: 01 12 22 30 36\nBoard B: 03 07 15 21 32';
  assert.equal(detectGame(text), 'daily-lotto');
  assert.equal(formatTicket(extractBoards(text).join('\n'), 'daily-lotto'), '1,12,22,30,36|3,7,15,21,32');
  for (const invalid of ['1 12 22 30 37', '1 12 22 30 36 38', '1 12 12 30 36', '1 12 22 30 + 36']) {
    assert.throws(() => formatTicket(invalid, 'daily-lotto'), /five distinct numbers from 1–36/);
  }
});
