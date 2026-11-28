import { use, useState } from 'react';
import { Link } from 'react-router-dom';
import { ThemeContext } from '../store/ThemeContext';
import { AnimatePresence, motion, useAnimate } from 'framer-motion';

export default function AuthPage() {
  const { isDark } = use(ThemeContext);

  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const API_URL = import.meta.env.DEV ? 'http://localhost:3001' : '';

  const isSignup = mode === 'signup';

  const [scope, animate] = useAnimate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password.trim().length < 8 || name.trim().length < 3 || !email.trim()) {
      animate(
        'input',
        { x: [-10, 0, 10, 0] },
        { type: 'spring', duration: 0.2 },
      );
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setError('Your passwords do not match.');

      return;
    }

    if (password.length < 8) {
      setError('Your password must be at least 8 characters long.');

      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/${mode}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(
          isSignup
            ? { name: name.trim(), email: email.trim(), password }
            : { email: email.trim(), password },
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            (isSignup ? 'Could not create your account.' : 'Could not log in.'),
        );
      }

      window.location.assign('/');
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the server. Make sure your backend is running.'
          : err.message,
      );
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass = `w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
    isDark
      ? 'border-white/10 bg-white/[0.04] text-white placeholder:text-zinc-500'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
  }`;

  const mutedText = isDark ? 'text-zinc-400' : 'text-slate-500';

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  }

  return (
    <main
      className={`flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-12 transition-colors ${
        isDark ? 'bg-[#101116] text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <section className="w-full max-w-md">
        <div className="mb-8 text-center">
          <motion.div whileHover={{ scale: 1.1, type: 'spring' }}>
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-xl font-black text-white shadow-lg shadow-violet-500/20">
                t.
              </span>
              <span className="text-xl font-extrabold tracking-tight">
                taskflow<span className="text-violet-500">.</span>
              </span>
            </Link>
          </motion.div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-7 text-3xl font-extrabold tracking-tight"
            >
              {isSignup ? 'Make space for progress.' : 'Welcome back.'}
            </motion.h1>
          </AnimatePresence>
          <animatePrecense>
            <motion.p
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className={`mt-2 text-sm ${mutedText}`}
            >
              {isSignup
                ? 'Create your account and get things moving.'
                : 'Log in to pick up where you left off.'}
            </motion.p>
          </animatePrecense>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`rounded-2xl border p-6 shadow-xl sm:p-8 ${
              isDark
                ? 'border-white/8 bg-[#17181f] shadow-black/20'
                : 'border-slate-200 bg-white shadow-slate-200/60'
            }`}
          >
            <div
              className={`mb-6 grid grid-cols-2 rounded-xl p-1 ${
                isDark ? 'bg-white/5' : 'bg-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => changeMode('login')}
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  !isSignup
                    ? isDark
                      ? 'bg-[#292a33] text-white shadow'
                      : 'bg-white text-slate-900 shadow-sm'
                    : mutedText
                }`}
              >
                Log in
              </button>

              <button
                type="button"
                onClick={() => changeMode('signup')}
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  isSignup
                    ? isDark
                      ? 'bg-[#292a33] text-white shadow'
                      : 'bg-white text-slate-900 shadow-sm'
                    : mutedText
                }`}
              >
                Sign up
              </button>
            </div>

            <form ref={scope} onSubmit={handleSubmit} className="space-y-4">
              <animatePrecense>
                {isSignup && (
                  <motion.div
                    key="full-name"
                    initial={{ opacity: 0, height: 0, y: -8 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <label
                      htmlFor="name"
                      className="mb-2 block text-sm font-medium"
                    >
                      Full name
                    </label>

                    <input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className={`mb-4 ${inputClass}`}
                    />
                  </motion.div>
                )}
              </animatePrecense>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium"
                >
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={
                    isSignup ? 'At least 8 characters' : 'Enter your password'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputClass}
                />
              </div>
              <AnimatePresence initial={false}>
                {isSignup && (
                  <motion.div
                    key="confirm-password"
                    initial={{ opacity: 0, height: 0, y: -8 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-medium"
                    >
                      Confirm password
                    </label>

                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter your password again"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      className={inputClass}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading
                  ? 'Please wait...'
                  : isSignup
                    ? 'Create account'
                    : 'Log in'}
                {!isLoading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <p className={`mt-6 text-center text-sm ${mutedText}`}>
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => changeMode(isSignup ? 'login' : 'signup')}
                className="font-semibold text-violet-500 transition hover:text-violet-400"
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </motion.div>
        </AnimatePresence>
        <p className={`mt-6 text-center text-xs ${mutedText}`}>
          Your space. Your pace. One step at a time.
        </p>
      </section>
    </main>
  );
}
