'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface RoundData {
  id: string;
  question: string;
  status: 'waiting' | 'active' | 'finished';
  timerDuration: number;
  timeLeft: number;
  playerCount: number;
  submittedCount: number;
  hasPlayerJoined: boolean;
  hasPlayerGuessed: boolean;
  playerGuess?: number;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function RoundPage() {
  const params = useParams();
  const router = useRouter();
  const roundId = (params.id as string).toUpperCase();

  const [round, setRound] = useState<RoundData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [localPlayer, setLocalPlayer] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [guessError, setGuessError] = useState('');
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Countdown tick (client-side, between polls)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback((initial: number) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(initial);
    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  // Restore player name from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`qr_player_${roundId}`);
    if (stored) {
      setLocalPlayer(stored);
      setNameInput(stored);
    }
  }, [roundId]);

  const fetchRound = useCallback(async () => {
    try {
      const player = localStorage.getItem(`qr_player_${roundId}`);
      const qs = player ? `?player=${encodeURIComponent(player)}` : '';
      const res = await fetch(`/api/rounds/${roundId}${qs}`, { cache: 'no-store' });

      if (res.status === 404) {
        setLoadError('Round not found');
        setLoading(false);
        return;
      }

      const data: RoundData = await res.json();
      setRound(data);
      setLoading(false);

      // Sync countdown with server value (corrects drift)
      if (data.status === 'active') {
        startCountdown(data.timeLeft);
      }

      if (data.status === 'finished') {
        if (countdownRef.current) clearInterval(countdownRef.current);
        router.push(`/round/${roundId}/results`);
      }
    } catch {
      setLoadError('Failed to connect. Please refresh.');
      setLoading(false);
    }
  }, [roundId, router, startCountdown]);

  // Initial load + poll every 2 s
  useEffect(() => {
    fetchRound();
    const pollInterval = setInterval(fetchRound, 2000);
    return () => clearInterval(pollInterval);
  }, [fetchRound]);

  const handleJoin = async () => {
    const name = nameInput.trim();
    if (!name) {
      setJoinError('Please enter your name');
      return;
    }
    setJoining(true);
    setJoinError('');
    try {
      const res = await fetch(`/api/rounds/${roundId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 && data.error?.includes('finished')) {
          router.push(`/round/${roundId}/results`);
          return;
        }
        throw new Error(data.error ?? 'Failed to join round');
      }
      localStorage.setItem(`qr_player_${roundId}`, data.playerName);
      setLocalPlayer(data.playerName);
      await fetchRound();
    } catch (err: unknown) {
      setJoinError(err instanceof Error ? err.message : 'Failed to join round');
    } finally {
      setJoining(false);
    }
  };

  const handleGuess = async () => {
    if (!guessInput) {
      setGuessError('Please enter a number');
      return;
    }
    if (isNaN(Number(guessInput))) {
      setGuessError('Please enter a valid number');
      return;
    }
    setSubmitting(true);
    setGuessError('');
    try {
      const res = await fetch(`/api/rounds/${roundId}/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: localPlayer, guess: Number(guessInput) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to submit guess');
      await fetchRound();
    } catch (err: unknown) {
      setGuessError(err instanceof Error ? err.message : 'Failed to submit guess');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">⚡</div>
          <p className="text-slate-400">Loading round…</p>
        </div>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center px-4 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h2 className="text-2xl font-black mb-2">Round Not Found</h2>
        <p className="text-slate-400 mb-6">{loadError}</p>
        <Link
          href="/"
          className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl transition-colors"
        >
          Go Home
        </Link>
      </div>
    );
  }

  if (!round) return null;

  // ── Join screen (not yet joined, or round waiting) ─────────────────────────
  if (!round.hasPlayerJoined && round.status !== 'finished') {
    const isFirst = round.status === 'waiting';
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center px-4">
        <Link href="/" className="flex items-center gap-2 text-xl font-black mb-8 text-white">
          <span>⚡</span>
          <span>Quikround</span>
        </Link>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            {isFirst ? (
              <>
                <div className="text-4xl mb-2">🎮</div>
                <h2 className="text-xl font-black mb-1">Ready to play?</h2>
                <p className="text-slate-400 text-sm">
                  You&apos;ll be the first player — joining starts the timer!
                </p>
              </>
            ) : (
              <>
                <div className="text-4xl mb-2">🏃</div>
                <h2 className="text-xl font-black mb-1">Round in Progress!</h2>
                <p className="text-slate-400 text-sm">
                  {round.playerCount} player{round.playerCount !== 1 ? 's' : ''} joined
                  {' · '}
                  {formatTime(timeLeft ?? round.timeLeft)} left
                </p>
              </>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-6">
            <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase mb-1">
              The Question
            </p>
            <p className="font-bold">{round.question}</p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-bold text-slate-300 mb-2">
              Your name
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              placeholder="Enter your name…"
              maxLength={20}
              autoFocus
              className="w-full bg-slate-900 border border-slate-600 hover:border-slate-500 focus:border-orange-500 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>

          {joinError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-2.5 mb-4 text-sm">
              {joinError}
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={joining}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black text-lg py-4 rounded-xl transition-all hover:scale-[1.02] active:scale-100"
          >
            {joining ? 'Joining…' : isFirst ? 'Start the Round →' : 'Join Round →'}
          </button>
        </div>
      </div>
    );
  }

  // ── Waiting screen (joined & guessed, waiting for timer) ──────────────────
  if (round.hasPlayerGuessed) {
    const tl = timeLeft ?? 0;
    const isUrgent = tl <= 30 && tl > 0;
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center px-4">
        <Link href="/" className="flex items-center gap-2 text-xl font-black mb-8 text-white">
          <span>⚡</span>
          <span>Quikround</span>
        </Link>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-2xl font-black mb-1">Guess Locked In!</h2>
          <p className="text-slate-400 text-sm mb-6">
            Hi <span className="text-white font-bold">{localPlayer}</span> — your answer is submitted.
          </p>

          <div className="mb-2 text-slate-400 text-sm">Your guess</div>
          <div className="text-4xl font-black text-orange-400 mb-6">
            {round.playerGuess?.toLocaleString()}
          </div>

          <div className={`bg-slate-900 border rounded-2xl p-6 mb-6 transition-colors ${isUrgent ? 'border-red-500/50' : 'border-slate-700'}`}>
            <p className="text-slate-400 text-sm mb-1">Time remaining</p>
            <div className={`text-5xl font-black font-mono tabular-nums ${isUrgent ? 'text-red-400' : 'text-white'}`}>
              {formatTime(tl)}
            </div>
            {isUrgent && <p className="text-red-400 text-xs mt-2 animate-pulse">Results coming soon…</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
              <div className="text-2xl font-black">{round.playerCount}</div>
              <div className="text-slate-400 text-sm">Players</div>
            </div>
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
              <div className="text-2xl font-black">{round.submittedCount}</div>
              <div className="text-slate-400 text-sm">Guesses In</div>
            </div>
          </div>

          <p className="text-slate-600 text-xs mt-6">
            Page updates automatically when time ends
          </p>
        </div>
      </div>
    );
  }

  // ── Active: submit guess ───────────────────────────────────────────────────
  const tl = timeLeft ?? 0;
  const isUrgent = tl <= 30 && tl > 0;
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      {/* Timer header */}
      <div className={`px-6 py-4 border-b text-center transition-colors ${isUrgent ? 'border-red-500/30 bg-red-950/20' : 'border-slate-800'}`}>
        <Link href="/" className="inline-flex items-center gap-2 font-black text-lg mb-1">
          <span>⚡</span>
          <span>Quikround</span>
        </Link>
        <div className={`text-5xl font-black font-mono tabular-nums ${isUrgent ? 'text-red-400' : 'text-white'}`}>
          {formatTime(tl)}
        </div>
        <p className="text-slate-400 text-sm mt-1">
          {round.playerCount} player{round.playerCount !== 1 ? 's' : ''} joined
          {' · '}
          {round.submittedCount} guess{round.submittedCount !== 1 ? 'es' : ''} in
        </p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="max-w-md w-full space-y-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase mb-2">
              The Question
            </p>
            <p className="text-lg font-bold leading-snug">{round.question}</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <p className="text-slate-400 text-sm mb-3">
              <span className="text-white font-bold">{localPlayer}</span>, your best guess:
            </p>
            <input
              type="number"
              value={guessInput}
              onChange={(e) => setGuessInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleGuess()}
              placeholder="Enter a number…"
              autoFocus
              className="w-full bg-slate-900 border border-slate-600 hover:border-slate-500 focus:border-orange-500 rounded-xl px-4 py-4 text-3xl font-black text-white placeholder-slate-600 focus:outline-none text-center transition-colors mb-4"
            />

            {guessError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-2.5 mb-4 text-sm">
                {guessError}
              </div>
            )}

            <button
              onClick={handleGuess}
              disabled={submitting}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black text-xl py-4 rounded-xl transition-all hover:scale-[1.02] active:scale-100"
            >
              {submitting ? 'Submitting…' : 'Submit Guess →'}
            </button>
          </div>

          <p className="text-center text-slate-600 text-xs">
            You can only submit one guess. Make it count!
          </p>
        </div>
      </div>
    </div>
  );
}
