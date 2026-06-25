import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';

export default function PollDetails({ auth }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [hasVoted, setHasVoted] = useState(false);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPoll() {
      setLoading(true);
      try {
        const [pollResp, statusResp] = await Promise.all([
          api.get(`/polls/${id}`),
          api.get(`/votes/status/${id}`)
        ]);
        setPoll(pollResp.data.poll);
        setStatus(statusResp.data.election);
        setHasVoted(statusResp.data.hasVoted);
      } catch (err) {
        setMessage(err.response?.data?.error || 'Unable to load poll details');
      } finally {
        setLoading(false);
      }
    }
    loadPoll();
  }, [id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedOption) {
      setMessage('Please select an option before submitting.');
      return;
    }
    try {
      await api.post('/votes/submit', { election_id: id, option_id: selectedOption });
      setHasVoted(true);
      setMessage('Vote submitted successfully. Thank you for voting!');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to submit vote');
    }
  };

  if (loading) {
    return <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">Loading poll...</div>;
  }

  if (!poll) {
    return <div className="rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center text-rose-700 shadow-sm">Poll not found.</div>;
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/voter')}
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300"
      >
        Back to polls
      </button>

      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-600">Election details</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{poll.title}</h2>
          </div>
          <div className="rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Status: <span className="font-semibold text-slate-900">{status?.status}</span>
          </div>
        </div>
        <p className="mt-4 text-slate-600">{poll.description}</p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="space-y-4">
          {poll.options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-center gap-4 rounded-3xl border border-slate-200 p-4 transition hover:border-sky-300">
              <input
                type="radio"
                name="voteOption"
                value={option.id}
                checked={selectedOption === option.id}
                disabled={hasVoted}
                onChange={() => setSelectedOption(option.id)}
                className="h-5 w-5 text-sky-600"
              />
              <div>
                <p className="font-semibold text-slate-900">{option.label}</p>
                <p className="mt-1 text-sm text-slate-500">{option.description}</p>
              </div>
            </label>
          ))}
        </div>

        {message && <div className="rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{message}</div>}

        <button
          type="submit"
          disabled={hasVoted || status?.status !== 'open'}
          className="w-full rounded-3xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {hasVoted ? 'Already submitted' : 'Submit ballot'}
        </button>
      </form>
    </div>
  );
}
