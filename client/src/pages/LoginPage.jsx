import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', address: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isSignup ? await signup(form) : await login(form.email, form.password);
      if (data.success) navigate('/dashboard');
      else setError(data.message || 'Something went wrong.');
    } catch (err) {
      setError('Network error. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(rgba(0,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.3) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      {/* Glow */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Back link */}
        <Link to="/" className="flex items-center gap-2 text-white/40 hover:text-cyan-400 transition-colors text-sm mb-8">
          ← Back to home
        </Link>

        <div className="p-px rounded-2xl bg-gradient-to-br from-cyan-500/30 via-blue-500/20 to-transparent">
          <div className="bg-[#0a0f1e] rounded-2xl p-8">
            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center font-bold shadow-lg shadow-cyan-500/30">
                SC
              </div>
              <div>
                <h1 className="text-white font-black text-xl leading-tight">SmartCity Portal</h1>
                <p className="text-white/40 text-xs">Unified Grievance System</p>
              </div>
            </div>

            {/* Toggle */}
            <div className="flex rounded-xl bg-white/5 p-1 mb-7 border border-white/8">
              {['Login', 'Sign Up'].map((t, i) => (
                <button key={t}
                  onClick={() => { setIsSignup(i === 1); setError(''); }}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                    isSignup === (i === 1)
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg'
                      : 'text-white/40 hover:text-white/70'
                  }`}>
                  {t}
                </button>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {isSignup && (
                <div>
                  <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Full Name</label>
                  <input
                    name="fullName" type="text" required={isSignup}
                    value={form.fullName} onChange={handleChange}
                    placeholder="John Doe"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 focus:bg-cyan-500/5 transition-all"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Email</label>
                <input
                  name="email" type="email" required
                  value={form.email} onChange={handleChange}
                  placeholder="citizen@city.gov"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 focus:bg-cyan-500/5 transition-all"
                />
              </div>

              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Password</label>
                <input
                  name="password" type="password" required
                  value={form.password} onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 focus:bg-cyan-500/5 transition-all"
                />
              </div>

              {isSignup && (
                <div>
                  <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Address</label>
                  <input
                    name="address" type="text" required={isSignup}
                    value={form.address} onChange={handleChange}
                    placeholder="123 Main St, City"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 focus:bg-cyan-500/5 transition-all"
                  />
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit" disabled={loading}
                className="mt-2 w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-cyan-500/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing...</>
                  : isSignup ? 'Create Account →' : 'Sign In →'}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-white/20 text-xs mt-6">
          By continuing, you agree to the Smart City SCMSC Terms of Service.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;