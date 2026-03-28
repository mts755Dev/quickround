import { Round, Analytics } from './types';

declare global {
  // eslint-disable-next-line no-var
  var __qrRounds: Map<string, Round> | undefined;
  // eslint-disable-next-line no-var
  var __qrAnalytics: Analytics | undefined;
}

export const roundsStore: Map<string, Round> =
  global.__qrRounds ?? (global.__qrRounds = new Map<string, Round>());

export const analyticsStore: Analytics =
  global.__qrAnalytics ??
  (global.__qrAnalytics = {
    totalRounds: 0,
    totalPlayers: 0,
    aiQuestions: 0,
    manualQuestions: 0,
    roundTimestamps: [],
  });

export function generateRoundId(): string {
  // Exclude ambiguous characters like 0/O, 1/I/l
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  if (roundsStore.has(id)) return generateRoundId();
  return id;
}

export function getRound(id: string): Round | undefined {
  const round = roundsStore.get(id.toUpperCase());
  if (!round) return undefined;

  // Auto-transition to finished if timer expired
  if (round.status === 'active' && round.startedAt) {
    const elapsed = Date.now() - round.startedAt;
    if (elapsed >= round.timerDuration * 1000) {
      round.status = 'finished';
      round.finishedAt = round.startedAt + round.timerDuration * 1000;
      roundsStore.set(round.id, round);
    }
  }

  return round;
}
