import { use, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ThemeContext } from '../store/ThemeContext';
import { motion } from 'framer-motion';

export default function Header() {
  const { isDark, toggleTheme } = use(ThemeContext);
  const [user, setUser] = useState(null);

  const API_URL = import.meta.env.DEV ? 'http://localhost:3001' : '';

  useEffect(() => {
    async function checkUser() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error('Could not check login status:', error);
      }
    }

    checkUser();
  }, [API_URL]);

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b px-5 backdrop-blur-xl transition-colors sm:px-8 lg:px-10 ${
        isDark
          ? 'border-white/[0.07] bg-[#101116]/90'
          : 'border-slate-200 bg-white/90'
      }`}
    >
      <Link
        to="/"
        className="flex shrink-0 items-center gap-3"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <motion.span
          whileHover={{ scale: 1.1 }}
          className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-xl font-black text-white shadow-lg shadow-violet-500/20"
        >
          t.
        </motion.span>

        <motion.span
          whileHover={{ scale: 1.1 }}
          className={`font-[Manrope,sans-serif] text-lg font-extrabold tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          taskflow<span className="text-violet-500">.</span>
        </motion.span>
      </Link>

      <div className="absolute left-1/2 hidden -translate-x-1/2 text-center md:block">
        <p
          className={`text-sm font-semibold tracking-tight ${
            isDark ? 'text-zinc-100' : 'text-slate-800'
          }`}
        >
          Your space. Your pace.
          <span className="ml-2 text-violet-500">✦</span>
        </p>

        <p
          className={`mt-0.5 text-[11px] ${
            isDark ? 'text-zinc-500' : 'text-slate-400'
          }`}
        >
          Small steps, meaningful progress.
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <motion.button
          whileHover={{ scale: 1.1 }}
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`grid h-10 w-10 place-items-center rounded-xl border transition ${
            isDark
              ? 'border-white/10 bg-whiwte/4 text-amber-300 hover:bg-white/9'
              : 'border-slate-200 bg-white text-violet-600 shadow-sm hover:bg-violet-50'
          }`}
        >
          {isDark ? (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.7}
            >
              <circle cx="12" cy="12" r="4" />
              <path
                strokeLinecap="round"
                d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42 1.42"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.7}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"
              />
            </svg>
          )}
        </motion.button>
        <motion.div whileHover={{ scale: 1.1 }}>
          {user ? (
            <Link
              to="/profile"
              aria-label="Open your profile"
              className={`flex h-10 items-center gap-2 rounded-xl border px-3 transition ${
                isDark
                  ? 'border-white/10 bg-white/4 text-white hover:bg-white/8'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-600 text-xs font-bold text-white">
                {user.name?.charAt(0).toUpperCase()}
              </span>

              <span className="max-w-28 truncate text-sm font-semibold">
                {user.name}
              </span>
            </Link>
          ) : (
            <Link
              to="/auth"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:bg-violet-500"
            >
              Get started
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </motion.div>
      </div>
    </header>
  );
}
