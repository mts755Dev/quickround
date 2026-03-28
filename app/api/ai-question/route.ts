import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: NextRequest) {
  let body: { apiKey?: string } = {};
  try {
    body = await request.json();
  } catch { /* no body is fine */ }

  // Server env key takes priority; fall back to key supplied by the client
  const apiKey = process.env.OPENAI_API_KEY ?? body.apiKey?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: 'No OpenAI API key found. Enter your key in the ✨ AI settings panel.' },
      { status: 503 }
    );
  }

  try {
    const openai = new OpenAI({ apiKey });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You generate fun numerical trivia questions for group guessing games. Always respond with valid JSON only, no markdown, no extra text.',
        },
        {
          role: 'user',
          content: `Generate a fun, interesting numerical trivia question for a group guessing game. The answer must be a specific whole number or simple integer. Topics can include history, science, sports, pop culture, geography, world records, etc.

Return ONLY a JSON object in this exact format:
{"question": "Your engaging question here?", "answer": 42}

Rules:
- Make the question engaging and specific
- The answer must be a whole number
- Not too easy (not "How many days in a week?") and not impossibly obscure
- Suitable for mixed groups of adults`,
        },
      ],
      temperature: 0.9,
      max_tokens: 200,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) throw new Error('Empty response from AI');

    // Strip markdown code fences if present
    const cleaned = content.replace(/^```json?\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.question || parsed.answer === undefined) {
      throw new Error('Invalid response format from AI');
    }

    return NextResponse.json({
      question: String(parsed.question).trim(),
      answer: Number(parsed.answer),
    });
  } catch (error) {
    console.error('AI question generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate question. Please try again or enter one manually.' },
      { status: 500 }
    );
  }
}
