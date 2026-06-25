import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const initialElection = { title: '', description: '', starts_at: '', ends_at: '' };

export default function AdminPanel({ auth }) {
  const [elections, setElections] = useState([]);
  const [form, setForm] = useState(initialElection);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [createError, setCreateError] = useState(null);

  useEffect(() => {
    async function loadElections() {
      setLoading(true);
      try {
        const response = await api.get('/admin/elections');
        setElections(response.data.elections || []);
      } catch (err) {
        setMessage(err.response?.data?.error || 'Unable to load elections');
      } finally {
        setLoading(false);
      }
    }
    loadElections();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreateError(null);
    try {
      const response = await api.post('/admin/elections', {
        title: form.title,
        description: form.description,
        starts_at: form.starts_at || null,
        ends_at: form.ends_at || null,
      });
      setElections((prev) => [response.data.election, ...prev]);
      setForm(initialElection);
      setMessage('Election created successfully.');
    } catch (err) {
      setCreateError(err.response?.data?.error || 'Unable to create election');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const response = await api.put(`/admin/elections/${id}/status`, { status });
      setElections((prev) => prev.map((item) => (item.id === id ? response.data.election : item)));
      setMessage('Election status updated.');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to update election status');
    }
  };

  return (
    <main className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-600">Admin control</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Election management</h2>
          </div>
          <div className="rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Role: <strong>{auth.user.role}</strong>
          </div>
        </div>
        <p className="mt-4 text-slate-600">Create polls, add options, and review results in one secure admin dashboard.</p>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900">Create new election</h3>
          <form className="mt-6 space-y-4" onSubmit={handleCreate}>
            <div>
              <label className="block text-sm font-medium text-slate-700">Title</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                placeholder="General election"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                rows="3"
                placeholder="Short description of the election"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Start time
                <input
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                End time
                <input
                  type="datetime-local"
                  value={form.ends_at}
                  onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
            </div>
            {createError && <div className="rounded-3xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{createError}</div>}
            <button type="submit" className="w-full rounded-3xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
              Create election
            </button>
          </form>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900">Election status</h3>
          <p className="mt-3 text-sm text-slate-600">Change poll life cycle and open voting windows.</p>
          {loading ? (
            <p className="mt-4 text-slate-500">Loading elections...</p>
          ) : message ? (
            <p className="mt-4 rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{message}</p>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-slate-900">Current elections</h3>
              <p className="mt-1 text-sm text-slate-500">Manage polls, update status, and review analytics.</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">Loading elections...</div>
        ) : elections.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">No elections created yet.</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {elections.map((election) => (
              <article key={election.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="text-lg font-semibold text-slate-900">{election.title}</h4>
                    <p className="mt-2 text-sm text-slate-500">{election.description}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-sm uppercase tracking-[0.24em] text-slate-700">{election.status}</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={() => updateStatus(election.id, election.status === 'open' ? 'closed' : 'open')}
                    className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    {election.status === 'open' ? 'Close poll' : 'Open poll'}
                  </button>
                  <Link
                    to={`/admin/analytics/${election.id}`}
                    className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
                  >
                    View analytics
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
