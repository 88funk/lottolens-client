export const games = [
  { id: 'lotto', label: 'Lotto' },
  { id: 'lotto1', label: 'Lotto Plus 1' },
  { id: 'lotto2', label: 'Lotto 5 Max' },
  { id: 'daily-lotto', label: 'Daily Lotto' },
  { id: 'powerball', label: 'PowerBall' },
  { id: 'powerball1', label: 'PowerBall Xtra' },
] as const;

export type Game = typeof games[number]['id'];
export const isPowerBall = (game: Game) => game === 'powerball' || game === 'powerball1';

export function detectGame(text: string): Game | undefined {
  const header = text.split(/\r?\n/).map(line => line.trim()).slice(0, 12);
  const detected = new Set<Game>();

  for (const line of header) {
    if (/^(?:SA\s+)?DAILY[\s-]+LOTTO\b(?!\s+PLUS\b)/i.test(line)) detected.add('daily-lotto');
    else if (/^(?:SA\s+)?POWER\s*BALL\s+(?:XTRA|PLUS)\b/i.test(line)) detected.add('powerball1');
    else if (/^(?:SA\s+)?POWER\s*BALL\b/i.test(line)) detected.add('powerball');
    else if (/^(?:SA\s+)?LOTTO\s+(?:5\s*MAX|PLUS\s*2)\b/i.test(line)) detected.add('lotto2');
    else if (/^(?:SA\s+)?LOTTO\s+PLUS\s*1\b/i.test(line)) detected.add('lotto1');
    else if (/^(?:SA\s+)?LOTTO\b/i.test(line)) detected.add('lotto');
  }

  return detected.size === 1 ? [...detected][0] : undefined;
}

const fiveNumbers = /^\d{1,2}(?:[\s,]+\d{1,2}){4}$/;
const sixNumbers = /^\d{1,2}(?:[\s,]+\d{1,2}){4}(?:[\s,]+|\s*\+\s*)\d{1,2}$/;

export function parseBoard(input: string, game: Game): number[] | null {
  const line = input.trim();
  if (!(game === 'daily-lotto' ? fiveNumbers : sixNumbers).test(line)) return null;

  const powerBall = isPowerBall(game);
  const numbers = line.match(/\d+/g)!.map(Number);
  const main = powerBall ? numbers.slice(0, 5) : numbers;
  if (new Set(main).size !== main.length) return null;
  const maxMain = game === 'daily-lotto' ? 36 : powerBall ? 50 : 52;
  if (main.some(n => n < 1 || n > maxMain)) return null;
  if (powerBall && (numbers[5] < 1 || numbers[5] > 20)) return null;
  return numbers;
}

export function extractBoards(text: string, game?: Game): string[] {
  return text.split(/\r?\n/).map(line => line.trim()
    .replace(/^(?:BOARD\s+[A-Z0-9]+\s*[:.)-]?\s*|[A-Z][.)\s:-]+|\d{1,2}[.):]\s*)/i, '')
    .replace(/\s+P(?:OWER\s*BALL|B)\s*:?\s*(?=\d{1,2}$)/i, ' + '))
    .filter(line => game ? parseBoard(line, game) : fiveNumbers.test(line) || sixNumbers.test(line));
}

export function formatTicket(input: string, game: Game): string {
  const lines = input.split(/[\n|]/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one board.');
  return lines.map((line, index) => {
    const numbers = parseBoard(line, game);
    if (!numbers) {
      const rule = isPowerBall(game)
        ? 'Use five distinct numbers from 1–50, followed by a PowerBall from 1–20.'
        : game === 'daily-lotto' ? 'Use five distinct numbers from 1–36.' : 'Use six distinct numbers from 1–52.';
      throw new Error(`Check board ${index + 1}. ${rule}`);
    }
    return numbers.join(',');
  }).join('|');
}
