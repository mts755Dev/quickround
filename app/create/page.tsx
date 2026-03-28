'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const TIMER_OPTIONS = [
  { value: '60', label: '1 minute' },
  { value: '120', label: '2 minutes' },
  { value: '300', label: '5 minutes' },
  { value: '600', label: '10 minutes (default)' },
  { value: '900', label: '15 minutes' },
  { value: '1800', label: '30 minutes' },
];

const LS_KEY = 'qr_openai_key';

export default function CreatePage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [timerDuration, setTimerDuration] = useState('600');
  const [isAIGenerated, setIsAIGenerated] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [roundId, setRoundId] = useState('');
  const [copied, setCopied] = useState(false);

  // API key panel
  const [keyPanelOpen, setKeyPanelOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savedKey, setSavedKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(LS_KEY) ?? '';
    setSavedKey(stored);
    setApiKeyInput(stored);
  }, []);

  const handleSaveKey = () => {
    const trimmed = apiKeyInput.trim();
    localStorage.setItem(LS_KEY, trimmed);
    setSavedKey(trimmed);
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
    if (trimmed) setKeyPanelOpen(false);
  };

  const handleClearKey = () => {
    localStorage.removeItem(LS_KEY);
    setSavedKey('');
    setApiKeyInput('');
  };

  const handleAIGenerate = async () => {
    setAiLoading(true);
    setError('');
    try {
      const body: Record<string, string> = {};
      if (savedKey) body.apiKey = savedKey;

      const res = await fetch('/api/ai-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        // If key is missing/invalid, open the key panel automatically
        if (res.status === 503 || (res.status === 500 && data.error?.toLowerCase().includes('key'))) {
          setKeyPanelOpen(true);
        }
        throw new Error(data.error ?? 'Failed to generate question');
      }
      setQuestion(data.question);
      setAnswer(String(data.answer));
      setIsAIGenerated(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI question');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!question.trim()) { setError('Please enter a question'); return; }
    if (!answer) { setError('Please enter the correct answer'); return; }
    if (isNaN(Number(answer))) { setError('Answer must be a number'); return; }

    setCreating(true);
    setError('');
    try {
      const res = await fetch('/api/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          answer: Number(answer),
          timerDuration: Number(timerDuration),
          isAIGenerated,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to create round');
      setRoundId(data.id);
      setShareLink(`${window.location.origin}/round/${data.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create round');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* user can copy manually */ }
  };

  const timerLabel = TIMER_OPTIONS.find((t) => t.value === timerDuration)?.label ?? '';
  const keyIsSet = !!savedKey;
  const maskedKey = savedKey ? `${savedKey.slice(0, 7)}…${savedKey.slice(-4)}` : '';

  // ── Success state ──────────────────────────────────────────────────────────
  if (roundId) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col">
        <nav className="flex items-center px-6 py-5 max-w-2xl mx-auto w-full">
          <Link href="/" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
            <span>←</span>
            <span className="font-black text-lg">⚡ Quikround</span>
          </Link>
        </nav>

        <div className="flex-1 flex items-center justify-center px-4 pb-12">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-md w-full text-center">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-2xl font-black mb-2">Round Created!</h2>
            <p className="text-slate-400 text-sm mb-6">Share this link with your players:</p>

            <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 mb-3 text-sm font-mono text-orange-400 break-all select-all">
              {shareLink}
            </div>

            <div className="text-slate-500 text-xs mb-5">
              Round ID: <span className="font-black text-slate-300 tracking-widest">{roundId}</span>
              {' · '}Timer: {timerLabel}
            </div>

            <button
              onClick={handleCopy}
              className={`w-full py-3 rounded-xl font-bold text-lg mb-3 transition-all ${
                copied
                  ? 'bg-green-500 text-white'
                  : 'bg-orange-500 hover:bg-orange-600 text-white hover:scale-[1.02]'
              }`}
            >
              {copied ? '✓ Copied to clipboard!' : '📋 Copy Link'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href={`/round/${roundId}`}
                className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl text-center text-sm transition-colors"
              >
                Join as Player
              </Link>
              <Link
                href="/create"
                className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl text-center text-sm transition-colors"
              >
                New Round
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Create form ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      <nav className="flex items-center px-6 py-5 max-w-2xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
          <span>←</span>
          <span className="font-black text-lg">⚡ Quikround</span>
        </Link>
      </nav>

      <div className="flex-1 max-w-2xl w-full mx-auto px-4 pb-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black mb-2">Create a Round</h1>
          <p className="text-slate-400">Set your question, answer, and timer</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 sm:p-8">

          {/* ── AI Generate button + key panel ── */}
          <div className="mb-6">
            <div className="flex gap-2">
              <button
                onClick={handleAIGenerate}
                disabled={aiLoading}
                className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all hover:scale-[1.02] active:scale-100 flex items-center justify-center gap-2"
              >
                {aiLoading ? (
                  <><span className="inline-block animate-spin text-lg">⟳</span> Generating…</>
                ) : (
                  <>✨ Generate AI Question</>
                )}
              </button>

              {/* Key toggle button */}
              <button
                onClick={() => setKeyPanelOpen((o) => !o)}
                title={keyIsSet ? `API key set: ${maskedKey}` : 'Add OpenAI API key'}
                className={`px-3.5 rounded-xl border transition-all hover:scale-105 flex items-center justify-center ${
                  keyIsSet
                    ? 'bg-violet-500/15 border-violet-500/40 text-violet-400 hover:bg-violet-500/25'
                    : 'bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-600'
                }`}
              >
                <span className="text-base">🔑</span>
                {keyIsSet && (
                  <span className="ml-1 text-xs font-bold text-violet-400">●</span>
                )}
              </button>
            </div>

            {/* Collapsible API key panel */}
            {keyPanelOpen && (
              <div className="mt-3 bg-slate-900 border border-violet-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-violet-400 text-sm font-bold">OpenAI API Key</span>
                  {keyIsSet && (
                    <span className="text-xs bg-violet-500/20 text-violet-400 px-2 py-0.5 rounded-full font-semibold">
                      saved
                    </span>
                  )}
                </div>

                <div className="flex gap-2 mb-2">
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveKey()}
                    placeholder="sk-..."
                    className="flex-1 bg-slate-800 border border-slate-600 focus:border-violet-500 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none font-mono transition-colors"
                  />
                  <button
                    onClick={handleSaveKey}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                      keySaved
                        ? 'bg-green-500 text-white'
                        : 'bg-violet-600 hover:bg-violet-700 text-white'
                    }`}
                  >
                    {keySaved ? '✓' : 'Save'}
                  </button>
                  {keyIsSet && (
                    <button
                      onClick={handleClearKey}
                      className="px-3 py-2 rounded-lg text-sm font-bold bg-slate-700 hover:bg-red-500/20 hover:text-red-400 text-slate-400 transition-all"
                      title="Remove key"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <p className="text-slate-500 text-xs leading-relaxed">
                  Your key is stored only in your browser (localStorage) and sent directly to OpenAI. It is never stored on our server.{' '}
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-violet-400 hover:text-violet-300 underline"
                  >
                    Get a key →
                  </a>
                </p>
              </div>
            )}

            {!keyPanelOpen && (
              <p className="text-slate-500 text-xs text-center mt-2">
                {keyIsSet ? (
                  <span className="text-violet-400">✓ API key set — ready to generate</span>
                ) : (
                  <>
                    Click <span className="text-slate-300">🔑</span> to add your OpenAI key, or enter a question manually below
                  </>
                )}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-slate-700" />
            <span className="text-slate-500 text-sm font-medium">or enter manually</span>
            <div className="flex-1 h-px bg-slate-700" />
          </div>

          {/* Question */}
          <div className="mb-5">
            <label className="block text-sm font-bold text-slate-300 mb-2">Question</label>
            <textarea
              value={question}
              onChange={(e) => { setQuestion(e.target.value); setIsAIGenerated(false); }}
              placeholder="e.g. How tall is the Eiffel Tower in metres?"
              rows={3}
              className="w-full bg-slate-900 border border-slate-600 hover:border-slate-500 focus:border-orange-500 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none resize-none transition-colors"
            />
          </div>

          {/* Answer */}
          <div className="mb-5">
            <label className="block text-sm font-bold text-slate-300 mb-2">
              Correct Answer <span className="text-slate-500 font-normal">(must be a number)</span>
            </label>
            <input
              type="number"
              value={answer}
              onChange={(e) => { setAnswer(e.target.value); setIsAIGenerated(false); }}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="e.g. 330"
              className="w-full bg-slate-900 border border-slate-600 hover:border-slate-500 focus:border-orange-500 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Timer */}
          <div className="mb-7">
            <label className="block text-sm font-bold text-slate-300 mb-2">Timer Duration</label>
            <select
              value={timerDuration}
              onChange={(e) => setTimerDuration(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 hover:border-slate-500 focus:border-orange-500 rounded-xl px-4 py-3 text-white focus:outline-none transition-colors cursor-pointer"
            >
              {TIMER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 mb-5 text-sm">
              {error}
            </div>
          )}

          {isAIGenerated && !error && (
            <div className="bg-violet-500/10 border border-violet-500/30 text-violet-400 rounded-xl px-4 py-3 mb-5 text-sm flex items-center gap-2">
              <span>✨</span> AI-generated question ready
            </div>
          )}

          <button
            onClick={handleCreate}
            disabled={creating}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black text-lg py-4 rounded-xl transition-all hover:scale-[1.02] active:scale-100"
          >
            {creating ? 'Creating…' : 'Create Round →'}
          </button>
        </div>
      </div>
    </div>
  );
}
