'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface RoundResult {
  rank: number;
  playerName: string;
  guess: number;
  difference: number;
  submittedAt: number;
  isWinner: boolean;
  isLoser: boolean;
}

interface ResultsData {
  id: string;
  question: string;
  answer: number;
  status: string;
  playerCount: number;
  results: RoundResult[];
}

const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function ResultsPage() {
  const params = useParams();
  const roundId = (params.id as string).toUpperCase();

  const [data, setData] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedResults, setCopiedResults] = useState(false);
  const [myName, setMyName] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem(`qr_player_${roundId}`);
    if (stored) setMyName(stored);
  }, [roundId]);

  const fetchResults = useCallback(async () => {
    try {
      const res = await fetch(`/api/rounds/${roundId}/results`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'Failed to load results');
      }
      setData(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load results');
    } finally {
      setLoading(false);
    }
  }, [roundId]);

  // Poll until round is finished
  useEffect(() => {
    fetchResults();
    const interval = setInterval(() => {
      if (data?.status === 'finished') return;
      fetchResults();
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchResults, data?.status]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/round/${roundId}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch { /* ignore */ }
  };

  const buildResultsText = () => {
    if (!data) return '';
    const lines = [
      `⚡ Quikround Results`,
      `"${data.question}"`,
      `Answer: ${data.answer.toLocaleString()}`,
      '',
      'Leaderboard:',
      ...data.results.map(
        (r) =>
          `${r.rank}. ${r.playerName} — guessed ${r.guess.toLocaleString()}` +
          (r.difference === 0 ? ' (exact! 🎯)' : ` (off by ${r.difference.toLocaleString()})`) +
          (r.isWinner ? ' 🏆' : r.isLoser ? ' 💀' : '')
      ),
      '',
      `Play at: ${window.location.origin}`,
    ];
    return lines.join('\n');
  };

  const handleShareResults = async () => {
    const text = buildResultsText();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Quikround Results', text });
        return;
      } catch { /* user cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedResults(true);
      setTimeout(() => setCopiedResults(false), 2500);
    } catch { /* ignore */ }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">⚡</div>
          <p className="text-slate-400">Loading results…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center px-4 text-center">
        <div className="text-6xl mb-4">😕</div>
        <h2 className="text-2xl font-black mb-2">Couldn&apos;t Load Results</h2>
        <p className="text-slate-400 mb-6">{error}</p>
        <Link href="/" className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl">
          Go Home
        </Link>
      </div>
    );
  }

  const winner = data.results.find((r) => r.isWinner);
  const loser = data.results.length > 1 ? data.results.find((r) => r.isLoser) : null;
  const myResult = myName ? data.results.find((r) => r.playerName.toLowerCase() === myName.toLowerCase()) : null;

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <header className="px-6 py-5 text-center border-b border-slate-800">
        <Link href="/" className="inline-flex items-center gap-2 text-xl font-black">
          <span>⚡</span>
          <span>Quikround</span>
        </Link>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 pb-16">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🏆</div>
          <h1 className="text-4xl font-black mb-2">Round Over!</h1>

          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mt-5 mb-5 text-left">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">The Question</p>
            <p className="font-bold text-lg">{data.question}</p>
          </div>

          <div className="inline-flex flex-col items-center bg-orange-500 text-white font-black px-8 py-4 rounded-2xl shadow-lg shadow-orange-500/25">
            <span className="text-sm font-semibold tracking-wider uppercase opacity-90">The Answer</span>
            <span className="text-4xl">{data.answer.toLocaleString()}</span>
          </div>
        </div>

        {/* My result callout */}
        {myResult && (
          <div className={`border rounded-2xl p-5 mb-5 text-center ${
            myResult.isWinner
              ? 'bg-yellow-500/10 border-yellow-500/30'
              : myResult.isLoser
              ? 'bg-red-500/10 border-red-500/30'
              : 'bg-slate-800 border-slate-700'
          }`}>
            <p className="text-sm font-semibold mb-1 text-slate-300">Your result</p>
            <p className="font-black text-xl">{myResult.playerName}</p>
            <p className="text-slate-300 text-sm">
              Guessed <span className="font-bold text-white">{myResult.guess.toLocaleString()}</span>
              {' — '}
              {myResult.difference === 0
                ? '🎯 Exact!'
                : `off by ${myResult.difference.toLocaleString()}`}
              {' · '}Rank #{myResult.rank}
            </p>
          </div>
        )}

        {/* Winner / Loser callouts */}
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          {winner && (
            <div className="bg-gradient-to-br from-yellow-500/15 to-amber-500/10 border border-yellow-500/30 rounded-2xl p-5 text-center">
              <p className="text-yellow-400 text-xs font-bold tracking-wider uppercase mb-1">🏆 Winner</p>
              <p className="text-xl font-black">{winner.playerName}</p>
              <p className="text-slate-300 text-sm">
                Guessed {winner.guess.toLocaleString()}
                {winner.difference === 0 ? ' — Exact! 🎯' : ` — off by ${winner.difference.toLocaleString()}`}
              </p>
            </div>
          )}
          {loser && (
            <div className="bg-gradient-to-br from-red-500/10 to-red-900/10 border border-red-500/25 rounded-2xl p-5 text-center">
              <p className="text-red-400 text-xs font-bold tracking-wider uppercase mb-1">💀 Furthest</p>
              <p className="text-xl font-black">{loser.playerName}</p>
              <p className="text-slate-300 text-sm">
                Guessed {loser.guess.toLocaleString()} — off by {loser.difference.toLocaleString()}
              </p>
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
            <h2 className="font-black text-sm text-slate-300 uppercase tracking-wider">
              Leaderboard
            </h2>
            <span className="text-slate-500 text-sm">{data.results.length} player{data.results.length !== 1 ? 's' : ''}</span>
          </div>

          {data.results.length === 0 ? (
            <div className="px-6 py-10 text-center text-slate-400">
              No guesses were submitted this round.
            </div>
          ) : (
            <div className="divide-y divide-slate-700/60">
              {data.results.map((result) => {
                const isMe = myName && result.playerName.toLowerCase() === myName.toLowerCase();
                return (
                  <div
                    key={result.playerName}
                    className={`flex items-center px-5 py-4 gap-4 transition-colors ${
                      result.isWinner
                        ? 'bg-yellow-500/8'
                        : result.isLoser
                        ? 'bg-red-500/8'
                        : isMe
                        ? 'bg-orange-500/5'
                        : ''
                    }`}
                  >
                    {/* Rank badge */}
                    <div
                      className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center font-black text-sm ${
                        result.isWinner
                          ? 'bg-yellow-500 text-black'
                          : result.isLoser
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-700 text-white'
                      }`}
                    >
                      {RANK_ICONS[result.rank] ?? result.rank}
                    </div>

                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold truncate flex items-center gap-2">
                        {result.playerName}
                        {isMe && (
                          <span className="text-orange-400 text-xs font-semibold">(you)</span>
                        )}
                        {result.isWinner && (
                          <span className="text-yellow-400 text-xs font-semibold hidden sm:inline">Winner!</span>
                        )}
                        {result.isLoser && (
                          <span className="text-red-400 text-xs font-semibold hidden sm:inline">Furthest</span>
                        )}
                      </div>
                      <div className="text-slate-400 text-sm">
                        Guessed{' '}
                        <span className="text-white font-semibold">
                          {result.guess.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Diff */}
                    <div
                      className={`text-right font-black text-lg flex-shrink-0 ${
                        result.difference === 0
                          ? 'text-green-400'
                          : result.isWinner
                          ? 'text-yellow-400'
                          : result.isLoser
                          ? 'text-red-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {result.difference === 0 ? '🎯' : `±${result.difference.toLocaleString()}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="space-y-3">
          <Link
            href="/create"
            className="block w-full bg-orange-500 hover:bg-orange-600 text-white font-black text-xl py-4 rounded-2xl text-center transition-all hover:scale-[1.02] active:scale-100 shadow-lg shadow-orange-500/20"
          >
            Start Another Round →
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleShareResults}
              className={`font-bold py-3.5 rounded-xl transition-all hover:scale-[1.02] ${
                copiedResults
                  ? 'bg-green-500 text-white'
                  : 'bg-slate-700 hover:bg-slate-600 text-white'
              }`}
            >
              {copiedResults ? '✓ Copied!' : '📤 Share Results'}
            </button>
            <button
              onClick={handleCopyLink}
              className={`font-bold py-3.5 rounded-xl transition-all hover:scale-[1.02] ${
                copiedLink
                  ? 'bg-green-500 text-white'
                  : 'bg-slate-700 hover:bg-slate-600 text-white'
              }`}
            >
              {copiedLink ? '✓ Copied!' : '🔗 Copy Link'}
            </button>
          </div>
        </div>

        <p className="text-center text-slate-600 text-xs mt-8">
          Round ID: <span className="font-mono tracking-widest text-slate-500">{roundId}</span>
        </p>
      </div>
    </div>
  );
}
