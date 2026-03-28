import { NextRequest, NextResponse } from 'next/server';
import { getRound, roundsStore, analyticsStore } from '@/lib/store';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const round = getRound(params.id);
  if (!round) {
    return NextResponse.json({ error: 'Round not found' }, { status: 404 });
  }

  if (round.status === 'finished') {
    return NextResponse.json({ error: 'Round has already finished' }, { status: 400 });
  }

  const body = await request.json();
  const { playerName } = body;

  if (!playerName || typeof playerName !== 'string') {
    return NextResponse.json({ error: 'Player name is required' }, { status: 400 });
  }

  const name = playerName.trim();
  if (name.length < 1 || name.length > 20) {
    return NextResponse.json(
      { error: 'Name must be between 1 and 20 characters' },
      { status: 400 }
    );
  }

  if (round.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return NextResponse.json(
      { error: 'That name is already taken in this round' },
      { status: 409 }
    );
  }

  round.players.push({ name, joinedAt: Date.now() });

  // First player joining starts the timer
  if (round.status === 'waiting') {
    round.status = 'active';
    round.startedAt = Date.now();
  }

  roundsStore.set(round.id, round);
  analyticsStore.totalPlayers++;

  return NextResponse.json({ success: true, playerName: name });
}
