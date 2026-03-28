import { NextRequest, NextResponse } from 'next/server';
import { getRound } from '@/lib/store';
import { RoundResult } from '@/lib/types';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const round = getRound(params.id);
  if (!round) {
    return NextResponse.json({ error: 'Round not found' }, { status: 404 });
  }

  const playersWithGuesses = round.players.filter((p) => p.guess !== undefined);

  const sorted = [...playersWithGuesses].sort((a, b) => {
    const diffA = Math.abs(a.guess! - round.answer);
    const diffB = Math.abs(b.guess! - round.answer);
    if (diffA !== diffB) return diffA - diffB;
    // Tie-breaker: earlier submission wins
    return (a.submittedAt ?? Infinity) - (b.submittedAt ?? Infinity);
  });

  const results: RoundResult[] = sorted.map((p, index) => ({
    rank: index + 1,
    playerName: p.name,
    guess: p.guess!,
    difference: Math.abs(p.guess! - round.answer),
    submittedAt: p.submittedAt!,
    isWinner: index === 0,
    isLoser: index === sorted.length - 1 && sorted.length > 1,
  }));

  return NextResponse.json({
    id: round.id,
    question: round.question,
    answer: round.answer,
    status: round.status,
    playerCount: round.players.length,
    results,
  });
}
