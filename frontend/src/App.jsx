import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api from './api';
import { clearAuth, getAuth, setAuth } from './utils/auth';
import AuthForm from './components/AuthForm';
import VoterDashboard from './components/VoterDashboard';
import PollDetails from './components/PollDetails';
import AdminPanel from './components/AdminPanel';
import AdminAnalytics from './components/AdminAnalytics';

function App() {
  const [auth, setAuthState] = useState(getAuth());
  const navigate = useNavigate();

  useEffect(() => {
    const existing = getAuth();
    setAuthState(existing);
  }, []);

  const handleLogin = async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    setAuth(response.data);
    setAuthState(response.data);
    navigate(response.data.user.role === 'admin' ? '/admin' : '/voter');
  };

  const handleRegister = async (credentials) => {
    const response = await api.post('/auth/register', credentials);
    setAuth(response.data);
    setAuthState(response.data);
    navigate('/voter');
  };

  const handleLogout = () => {
    clearAuth();
    setAuthState({ token: null, user: null });
    navigate('/login');
  };

  const authProps = { auth, onLogout: handleLogout };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-600">Secure Voting System</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-900">Voter & Admin Portal</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            {auth.user ? (
              <>
                <span>Signed in as <strong>{auth.user.email}</strong></span>
                <button onClick={handleLogout} className="rounded-full bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700">
                  Logout
                </button>
              </>
            ) : (
              <button onClick={() => navigate('/login')} className="rounded-full bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700">
                Login / Register
              </button>
            )}
          </div>
        </header>

        <Routes>
          <Route
            path="/"
            element={auth.user ? <Navigate to={auth.user.role === 'admin' ? '/admin' : '/voter'} /> : <Navigate to="/login" />}
          />
          <Route path="/login" element={<AuthForm onLogin={handleLogin} onRegister={handleRegister} />} />
          <Route path="/register" element={<AuthForm onLogin={handleLogin} onRegister={handleRegister} initialMode="register" />} />
          <Route
            path="/voter"
            element={auth.user ? <VoterDashboard {...authProps} /> : <Navigate to="/login" />}
          />
          <Route
            path="/voter/poll/:id"
            element={auth.user ? <PollDetails {...authProps} /> : <Navigate to="/login" />}
          />
          <Route
            path="/admin"
            element={auth.user?.role === 'admin' ? <AdminPanel {...authProps} /> : <Navigate to="/login" />}
          />
          <Route
            path="/admin/analytics/:id"
            element={auth.user?.role === 'admin' ? <AdminAnalytics {...authProps} /> : <Navigate to="/login" />}
          />
          <Route path="*" element={<div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-700 shadow-sm">Page not found</div>} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
