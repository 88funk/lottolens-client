import type { Game } from './tickets';

export type BoardVerdict = {
  winningNumberAndBonus: string;
  board: string;
  result: string;
  matchCount: number;
  matchedNumbers: string;
  payout: string | null;
};

function isVerdict(value: unknown): value is BoardVerdict {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.winningNumberAndBonus === 'string' &&
    typeof row.board === 'string' && typeof row.result === 'string' &&
    Number.isInteger(row.matchCount) && typeof row.matchedNumbers === 'string' &&
    (row.payout === null || (typeof row.payout === 'string' && /^\d+(?:\.\d+)?$/.test(row.payout)));
}

export async function checkTicket(baseUrl: string | undefined, game: Game, ticket: string): Promise<BoardVerdict[]> {
  const base = baseUrl?.trim().replace(/\/+$/, '');
  if (!base) throw new Error('Set EXPO_PUBLIC_LOTTO_API_URL and restart the app.');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35_000);
  try {
    const response = await fetch(`${base}/api/lotto-results/check-ticket/?game=${encodeURIComponent(game)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=UTF-8', Accept: 'application/json' },
      body: ticket,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`The results service returned HTTP ${response.status}. Try again.`);

    const data: unknown = await response.json().catch(() => undefined);
    if (!Array.isArray(data) || data.length !== ticket.split('|').length || !data.every(isVerdict)) {
      throw new Error('The results service returned an unexpected response.');
    }
    const unavailable = data.find(row => !row.winningNumberAndBonus.trim());
    if (unavailable) throw new Error(unavailable.result || 'Draw results are unavailable.');
    return data;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('The results service took too long. Try again.');
    if (error instanceof TypeError) throw new Error('Could not reach the results service. Check your connection and try again.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
