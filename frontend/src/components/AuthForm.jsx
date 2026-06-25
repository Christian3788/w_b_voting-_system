import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const initialForm = { email: '', password: '', full_name: '' };

export default function AuthForm({ onLogin, onRegister, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const buttonText = isRegister ? 'Create account' : 'Sign in';

  const switchModeText = useMemo(
    () => (isRegister ? { label: 'Already have an account?', path: '/login', action: 'Login' } : { label: 'New user?', path: '/register', action: 'Register' }),
    [isRegister]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await onRegister(form);
      } else {
        await onLogin(form);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
      <h2 className="text-2xl font-semibold text-slate-900">{isRegister ? 'Register as voter' : 'Voter login'}</h2>
      <p className="mt-2 text-sm text-slate-500">Secure access for voters and administrators.</p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        {isRegister && (
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Full name</span>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              required
            />
          </label>
        )}
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Email address</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            required
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            required
          />
        </label>

        {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {loading ? 'Processing...' : buttonText}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
        <p>{switchModeText.label}</p>
        <Link
          to={switchModeText.path}
          className="font-semibold text-sky-600 hover:text-sky-700"
          onClick={() => setMode(isRegister ? 'login' : 'register')}
        >
          {switchModeText.action}
        </Link>
      </div>
    </div>
  );
}
