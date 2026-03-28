import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Quikround — Who's closest?",
  description:
    'Create a number-guessing round, share the link, and see who gets closest when the timer runs out. Free, instant, no sign-up.',
  openGraph: {
    title: "Quikround — Who's closest?",
    description: 'The fastest number-guessing game for groups.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-slate-900 text-white antialiased">{children}</body>
    </html>
  );
}
