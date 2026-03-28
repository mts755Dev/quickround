import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⚡</span>
          <span className="text-xl font-black tracking-tight">Quikround</span>
        </div>
        <Link
          href="/create"
          className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-5 py-2 rounded-xl text-sm transition-all hover:scale-105"
        >
          Start a Round
        </Link>
      </nav>

      {/* Hero */}
      <section className="text-center px-6 pt-16 pb-20 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-semibold px-4 py-2 rounded-full mb-8">
          <span>⚡</span> Free &amp; instant — no sign-up required
        </div>
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-black mb-6 leading-[1.1] tracking-tight">
          Who&apos;s closest<br />
          <span className="text-orange-400">to the answer?</span>
        </h1>
        <p className="text-lg sm:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          Create a number-guessing round, share the link with your group, and find out
          who gets closest when the timer runs out.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/create"
            className="inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black text-xl px-10 py-4 rounded-2xl transition-all hover:scale-105 active:scale-100 shadow-xl shadow-orange-500/25"
          >
            Start a Round <span>→</span>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-16 max-w-6xl mx-auto">
        <h2 className="text-3xl font-black text-center mb-4">How it works</h2>
        <p className="text-slate-400 text-center mb-12 max-w-xl mx-auto">
          Three steps, thirty seconds. No accounts, no apps.
        </p>
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            {
              step: '1',
              icon: '📝',
              title: 'Create a Round',
              desc: 'Enter a numerical question and the correct answer. Set a timer — or let AI generate a question for you.',
            },
            {
              step: '2',
              icon: '🔗',
              title: 'Share the Link',
              desc: 'Send the unique link to your group via WhatsApp, Slack, or anywhere. Players join instantly.',
            },
            {
              step: '3',
              icon: '🏆',
              title: 'See the Results',
              desc: "When time's up, the leaderboard appears for everyone — ranked by who was closest to the answer.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center hover:border-orange-500/30 transition-colors"
            >
              <div className="text-5xl mb-4">{item.icon}</div>
              <div className="inline-block bg-orange-500 text-white text-xs font-black px-3 py-1 rounded-full mb-3 tracking-wider">
                STEP {item.step}
              </div>
              <h3 className="text-lg font-bold mb-3">{item.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Example */}
      <section className="px-6 py-8 max-w-lg mx-auto">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
          <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase mb-3">
            Example Question
          </p>
          <p className="text-xl font-bold mb-4">
            &ldquo;How many bones are in the human body?&rdquo;
          </p>
          <p className="text-slate-400 text-sm">
            Everyone guesses — the player closest to{' '}
            <span className="text-orange-400 font-black text-lg">206</span> wins!
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center px-6 py-20">
        <h2 className="text-3xl sm:text-4xl font-black mb-4">Ready to play?</h2>
        <p className="text-slate-400 mb-8 text-lg">Takes 30 seconds to set up. No sign-up.</p>
        <Link
          href="/create"
          className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black text-xl px-10 py-4 rounded-2xl transition-all hover:scale-105 shadow-xl shadow-orange-500/25"
        >
          Start a Round <span>→</span>
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 px-6 py-10 text-center text-slate-500 text-sm">
        <div className="flex items-center justify-center gap-2 mb-3">
          <span className="text-xl">⚡</span>
          <span className="font-black text-slate-400">Quikround</span>
        </div>
        <p className="mb-2">© {new Date().getFullYear()} Quikround. All rights reserved.</p>
        <p>
          Questions or feedback?{' '}
          <a
            href="mailto:hello@quikround.app"
            className="text-orange-400 hover:text-orange-300 transition-colors"
          >
            hello@quikround.app
          </a>
        </p>
      </footer>
    </div>
  );
}
