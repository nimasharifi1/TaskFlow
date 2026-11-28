import { use, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ThemeContext } from '../store/ThemeContext';

export default function ProfilePage() {
  const { isDark } = use(ThemeContext);

  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const inputClass = `mt-2 w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
    isDark
      ? 'border-white/10 bg-white/[0.04] text-white'
      : 'border-slate-200 bg-white text-slate-900'
  }`;

  const cardClass = `rounded-2xl border p-6 ${
    isDark ? 'border-white/[0.08] bg-[#17181f]' : 'border-slate-200 bg-white'
  }`;

  const mutedClass = isDark ? 'text-zinc-400' : 'text-slate-500';

  const API_URL = import.meta.env.DEV ? 'http://localhost:3001' : '';

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: 'include',
        });

        if (!response.ok) {
          window.location.replace('/auth');
          return;
        }

        const data = await response.json();

        setUser(data.user);
        setName(data.user.name);
        setEmail(data.user.email);
      } catch {
        setError('Could not connect to the server.');
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [API_URL]);

  async function handleSaveProfile(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not update your profile.');
      }

      const updatedUser = data.user ?? {
        ...user,
        name: name.trim(),
        email: email.trim(),
      };

      setUser(updatedUser);
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      setMessage('Your profile has been updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Your new passwords do not match.');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not change your password.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Your password has been changed.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Could not sign out. Please try again.');
      }

      window.location.assign('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <p className={mutedClass}>Loading your profile...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <p className={mutedClass}>Your profile could not be loaded.</p>
        <Link
          to="/auth"
          className="mt-4 inline-block font-semibold text-violet-500"
        >
          Go to login
        </Link>
      </main>
    );
  }

  return (
    <main
      className={`min-h-[calc(100vh-4rem)] px-5 py-10 sm:px-8 ${
        isDark ? 'bg-[#101116] text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="mx-auto max-w-2xl">
        <Link
          to="/"
          className={`text-sm font-medium transition hover:text-violet-500 ${mutedClass}`}
        >
          ← Back to tasks
        </Link>

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Account settings
          </h1>
          <p className={`mt-2 text-sm ${mutedClass}`}>
            Manage your personal information and security.
          </p>
        </div>

        <section className={`${cardClass} mb-5`}>
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-violet-600 text-xl font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{user.name}</h2>
              <p className={`truncate text-sm ${mutedClass}`}>{user.email}</p>
            </div>
          </div>
        </section>

        <section className={`${cardClass} mb-5`}>
          <h2 className="text-lg font-bold">Personal information</h2>
          <p className={`mt-1 text-sm ${mutedClass}`}>
            Update the name and email associated with your account.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-name" className="text-sm font-medium">
                Full name
              </label>
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="text-sm font-medium">
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              Save changes
            </button>
          </form>
        </section>

        <section className={`${cardClass} mb-5`}>
          <h2 className="text-lg font-bold">Password & security</h2>
          <p className={`mt-1 text-sm ${mutedClass}`}>
            Choose a new password to keep your account secure.
          </p>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="current-password" className="text-sm font-medium">
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label htmlFor="new-password" className="text-sm font-medium">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={inputClass}
                minLength={8}
                maxLength={128}
                required
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="text-sm font-medium"
              >
                Confirm new password
              </label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className={inputClass}
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl border border-violet-500/30 px-5 py-3 text-sm font-semibold text-violet-500 transition hover:bg-violet-500/10 disabled:opacity-60"
            >
              Change password
            </button>
          </form>
        </section>

        <section
          className={`flex flex-col gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between ${
            isDark
              ? 'border-red-500/20 bg-red-500/4'
              : 'border-red-200 bg-red-50/60'
          }`}
        >
          <div>
            <h2 className="font-bold">Sign out</h2>
            <p className={`mt-1 text-sm ${mutedClass}`}>
              Sign out of your TaskFlow account on this browser.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="shrink-0 rounded-xl border border-red-500/30 px-5 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-500/10"
          >
            Sign out
          </button>
        </section>

        {(error || message) && (
          <p
            role={error ? 'alert' : 'status'}
            className={`mt-5 rounded-xl p-4 text-sm ${
              error
                ? 'bg-red-500/10 text-red-500'
                : 'bg-emerald-500/10 text-emerald-500'
            }`}
          >
            {error || message}
          </p>
        )}
      </div>
    </main>
  );
}
