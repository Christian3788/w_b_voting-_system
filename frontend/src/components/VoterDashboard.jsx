import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function VoterDashboard({ auth }) {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadPolls() {
      setLoading(true);
      try {
        const response = await api.get('/polls/active');
        setPolls(response.data.polls || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Unable to load polls');
      } finally {
        setLoading(false);
      }
    }

    loadPolls();
  }, []);

  return (
    <main className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-sky-600">Welcome back</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{auth.user.full_name}</h2>
          </div>
          <div className="rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Your voter ID: <span className="font-semibold text-slate-900">{auth.user.voter_id}</span>
          </div>
        </div>
        <p className="mt-4 text-slate-600">See active elections below and submit exactly one ballot per poll.</p>
      </section>

      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Active Elections</h3>
            <p className="text-sm text-slate-500">Choose a poll to review and vote.</p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">Loading polls...</div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-700 shadow-sm">{error}</div>
        ) : polls.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">No active polls at this time.</div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {polls.map((poll) => (
              <article key={poll.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:border-sky-300">
                <h4 className="text-xl font-semibold text-slate-900">{poll.title}</h4>
                <p className="mt-3 text-slate-600 line-clamp-3">{poll.description}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{poll.options?.length || 0} options</span>
                  <Link
                    to={`/voter/poll/${poll.id}`}
                    className="ml-auto rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    Review poll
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
