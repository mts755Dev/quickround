import { NextRequest, NextResponse } from 'next/server';
import { getRound } from '@/lib/store';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const round = getRound(params.id);
  if (!round) {
    return NextResponse.json({ error: 'Round not found' }, { status: 404 });
  }

  const playerName = request.nextUrl.searchParams.get('player');
  const player = playerName
    ? round.players.find((p) => p.name.toLowerCase() === playerName.toLowerCase())
    : null;

  const timeLeft =
    round.startedAt
      ? Math.max(0, round.timerDuration - Math.floor((Date.now() - round.startedAt) / 1000))
      : round.timerDuration;

  return NextResponse.json({
    id: round.id,
    question: round.question,
    status: round.status,
    timerDuration: round.timerDuration,
    timeLeft,
    playerCount: round.players.length,
    submittedCount: round.players.filter((p) => p.guess !== undefined).length,
    hasPlayerJoined: !!player,
    hasPlayerGuessed: player ? player.guess !== undefined : false,
    playerGuess: player?.guess,
  });
}
