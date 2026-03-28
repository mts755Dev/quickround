import { NextRequest, NextResponse } from 'next/server';
import { getRound, roundsStore } from '@/lib/store';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const round = getRound(params.id);
  if (!round) {
    return NextResponse.json({ error: 'Round not found' }, { status: 404 });
  }

  if (round.status !== 'active') {
    return NextResponse.json(
      { error: round.status === 'finished' ? 'Round has ended' : 'Round is not active yet' },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { playerName, guess } = body;

  if (!playerName || guess === undefined || guess === null) {
    return NextResponse.json(
      { error: 'Player name and guess are required' },
      { status: 400 }
    );
  }

  const numGuess = Number(guess);
  if (isNaN(numGuess)) {
    return NextResponse.json({ error: 'Guess must be a valid number' }, { status: 400 });
  }

  const player = round.players.find(
    (p) => p.name.toLowerCase() === String(playerName).toLowerCase()
  );
  if (!player) {
    return NextResponse.json(
      { error: 'You are not in this round — please join first' },
      { status: 404 }
    );
  }

  if (player.guess !== undefined) {
    return NextResponse.json(
      { error: 'You have already submitted a guess' },
      { status: 409 }
    );
  }

  player.guess = numGuess;
  player.submittedAt = Date.now();
  roundsStore.set(round.id, round);

  return NextResponse.json({ success: true });
}
