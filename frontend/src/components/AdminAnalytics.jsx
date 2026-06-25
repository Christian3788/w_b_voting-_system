import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import api from '../api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function AdminAnalytics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true);
      try {
        const response = await api.get(`/admin/analytics/${id}`);
        setResults(response.data.results || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Unable to load analytics');
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, [id]);

  const chartData = {
    labels: results.map((item) => item.label),
    datasets: [
      {
        label: 'Votes',
        data: results.map((item) => Number(item.vote_count)),
        backgroundColor: 'rgba(14, 165, 233, 0.85)',
        borderRadius: 12,
      }
    ]
  };

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/admin')}
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300"
      >
        Back to admin
      </button>

      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-600">Election analytics</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Live results</h2>
          </div>
        </div>
        <p className="mt-4 text-slate-600">Review vote counts by option with secure, anonymous tallies.</p>
      </section>

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">Loading analytics...</div>
      ) : error ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center text-rose-700 shadow-sm">{error}</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[0.7fr_0.3fr]">
          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }} />
          </article>
          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">Vote breakdown</h3>
            <div className="mt-4 space-y-3">
              {results.map((row) => (
                <div key={row.option_id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-900">{row.label}</p>
                  <p className="mt-1 text-sm text-slate-600">{row.vote_count} votes</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
