import { NextRequest, NextResponse } from 'next/server';
import { generateRoundId, roundsStore, analyticsStore } from '@/lib/store';
import { Round } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { question, answer, timerDuration = 600, isAIGenerated = false } = body;

    if (!question || answer === undefined || answer === null) {
      return NextResponse.json(
        { error: 'Question and answer are required' },
        { status: 400 }
      );
    }

    const numAnswer = Number(answer);
    if (isNaN(numAnswer)) {
      return NextResponse.json(
        { error: 'Answer must be a valid number' },
        { status: 400 }
      );
    }

    const id = generateRoundId();
    const round: Round = {
      id,
      question: String(question).trim(),
      answer: numAnswer,
      timerDuration: Math.max(30, Number(timerDuration)),
      status: 'waiting',
      createdAt: Date.now(),
      players: [],
      isAIGenerated: Boolean(isAIGenerated),
    };

    roundsStore.set(id, round);

    analyticsStore.totalRounds++;
    analyticsStore.roundTimestamps.push(Date.now());
    if (isAIGenerated) {
      analyticsStore.aiQuestions++;
    } else {
      analyticsStore.manualQuestions++;
    }

    return NextResponse.json({ id });
  } catch {
    return NextResponse.json({ error: 'Failed to create round' }, { status: 500 });
  }
}
