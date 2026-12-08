import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  mode: 'login' | 'register' | 'verify';
  children: ReactNode;
}

function AuthArtwork() {
  return (
    <aside className="relative hidden min-h-[660px] overflow-hidden bg-indigo-600 text-white lg:flex">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-700 via-indigo-500 to-blue-400" />
      <div className="absolute -left-24 -top-24 h-80 w-[125%] -rotate-12 rounded-[5rem] bg-indigo-950/20" />
      <div className="absolute -bottom-40 -right-20 h-[34rem] w-80 rotate-[32deg] rounded-[5rem] bg-sky-300/20" />
      <div className="absolute right-[-10%] top-[24%] h-72 w-72 rounded-full bg-blue-300/20 blur-3xl" />

      <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
        <div className="max-w-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-indigo-100">
            EMPLOYEE HUB · PEOPLE OPERATIONS
          </p>
          <h2 className="mt-5 text-3xl font-semibold leading-tight xl:text-4xl">
            Better workdays
            <br />
            start together.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-indigo-100">
            One clear place for your people, attendance, and the details that keep work moving.
          </p>
        </div>

        <div className="relative mx-auto h-[320px] w-full max-w-[480px]">
          <div className="absolute left-2 top-1 w-[min(54%,250px)] rounded-3xl bg-white p-5 text-slate-900 shadow-2xl shadow-indigo-950/20">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
              Attendance today
            </p>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-4xl font-semibold tracking-tight">94%</p>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-600">
                On track
              </span>
            </div>
            <svg
              viewBox="0 0 220 58"
              fill="none"
              className="mt-5 h-14 w-full"
              aria-hidden="true"
            >
              <path
                d="M4 42C23 41 22 17 42 21S61 49 81 39 105 13 124 25 144 47 164 30 190 13 216 9"
                stroke="#5865F2"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M4 54H216"
                stroke="#E8EAF2"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="absolute right-1 top-16 rounded-2xl border border-white/30 bg-white/15 p-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-indigo-600">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path
                    d="M7 12.5 10.2 16 17.5 8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold">You’re all set</p>
                <p className="mt-0.5 text-xs text-indigo-100">Your team, in sync</p>
              </div>
            </div>
          </div>

          <div className="absolute bottom-1 left-[18%] w-[min(72%,340px)] rounded-3xl bg-white p-5 text-slate-900 shadow-2xl shadow-indigo-950/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your workspace
                </p>
                <p className="mt-1 text-lg font-semibold">People, connected</p>
              </div>
              <div className="flex -space-x-2">
                {[
                  ['A', 'bg-orange-100 text-orange-700'],
                  ['M', 'bg-sky-100 text-sky-700'],
                  ['J', 'bg-violet-100 text-violet-700'],
                  ['+', 'bg-indigo-600 text-white'],
                ].map(([initial, color]) => (
                  <span
                    key={initial}
                    className={`grid h-9 w-9 place-items-center rounded-full border-2 border-white text-xs font-semibold ${color}`}
                  >
                    {initial}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                ['Team members', '128'],
                ['Departments', '08'],
                ['This month', '96%'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-500">{label}</p>
                  <p className="mt-1 text-base font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-100/80">A simpler way to manage the workday.</p>
      </div>
    </aside>
  );
}

export default function AuthLayout({ mode, children }: AuthLayoutProps) {
  const isRegister = mode === 'register';
  const isVerify = mode === 'verify';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#afc6ff] p-0 sm:p-5 lg:p-7">
      <div className="grid min-h-screen w-full max-w-[1280px] overflow-hidden bg-white shadow-2xl shadow-indigo-900/10 sm:min-h-[670px] sm:rounded-[2rem] lg:grid-cols-2">
        <section className="flex min-w-0 flex-col px-6 py-7 sm:px-10 sm:py-9 lg:px-10 xl:px-14">
          <header className="flex items-center justify-between gap-4">
            <Link to="/login" className="flex items-center gap-3" aria-label="Employee Hub sign in">
              <img
                src="/Employee-hub-logo.png"
                alt=""
                className="h-10 w-10 object-contain"
              />
              <span className="text-base font-semibold tracking-tight text-slate-900">
                Employee Hub
              </span>
            </Link>
            <p className="text-right text-xs text-slate-500 sm:text-sm">
              {isRegister
                ? 'Already a member?'
                : isVerify
                  ? 'Already verified?'
                  : 'New to Employee Hub?'}{' '}
              <Link
                to={mode === 'login' ? '/register' : '/login'}
                className="font-semibold text-indigo-600 underline-offset-4 hover:underline"
              >
                {mode === 'login' ? 'Create account' : 'Sign in'}
              </Link>
            </p>
          </header>

          <div className="flex flex-1 items-center justify-center py-10 lg:py-12">
            <div className="w-full max-w-[500px]">
              {children}
            </div>
          </div>

          <footer className="text-xs text-slate-400">
            Secure access to your employee workspace
          </footer>
        </section>

        <AuthArtwork />
      </div>
    </main>
  );
}
