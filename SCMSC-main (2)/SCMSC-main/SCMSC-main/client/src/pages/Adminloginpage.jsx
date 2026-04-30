import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminLoginPage = () => {
    const [form, setForm] = useState({ email: '', password: '', adminSecret: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { adminLoginFn } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

    const handleSubmit = async () => {
        if (!form.email || !form.password || !form.adminSecret) {
            setError('All fields are required.');
            return;
        }
        setError('');
        setLoading(true);
        try {
            const data = await adminLoginFn(form.email, form.password, form.adminSecret);
            if (data.success) navigate('/admin');
            else setError(data.message || 'Admin login failed.');
        } catch {
            setError('Network error. Is the server running?');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4">
            {/* Grid bg */}
            <div className="fixed inset-0 opacity-5 pointer-events-none"
                style={{ backgroundImage: 'linear-gradient(rgba(255,100,0,0.3) 1px,transparent 1px),linear-gradient(90deg,rgba(255,100,0,0.3) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

            {/* Orange glow for admin */}
            <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative w-full max-w-md">
                <Link to="/" className="flex items-center gap-2 text-white/40 hover:text-orange-400 transition-colors text-sm mb-8">
                    ← Back to home
                </Link>

                <div className="p-px rounded-2xl bg-gradient-to-br from-orange-500/30 via-red-500/20 to-transparent">
                    <div className="bg-[#0a0f1e] rounded-2xl p-8">

                        {/* Header */}
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-red-600 flex items-center justify-center text-lg shadow-lg shadow-orange-500/30">
                                🔐
                            </div>
                            <div>
                                <h1 className="text-white font-black text-xl leading-tight">Admin Portal</h1>
                                <p className="text-white/40 text-xs">City Administration Access Only</p>
                            </div>
                        </div>

                        {/* Warning badge */}
                        <div className="mt-4 mb-6 px-3 py-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-medium">
                            ⚠️ Restricted area — authorized city personnel only
                        </div>

                        {/* Form */}
                        <div className="flex flex-col gap-4">
                            <div>
                                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Admin Email</label>
                                <input name="email" type="email" value={form.email} onChange={handleChange}
                                    placeholder="admin@city.gov"
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-orange-500/60 transition-all" />
                            </div>

                            <div>
                                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Password</label>
                                <input name="password" type="password" value={form.password} onChange={handleChange}
                                    placeholder="••••••••"
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-orange-500/60 transition-all" />
                            </div>

                            <div>
                                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Admin Secret Key</label>
                                <input name="adminSecret" type="password" value={form.adminSecret} onChange={handleChange}
                                    placeholder="Enter secret key provided by system"
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-orange-500/60 transition-all" />
                                <p className="text-white/20 text-xs mt-1.5">Set via ADMIN_SECRET in server .env file</p>
                            </div>

                            {error && (
                                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                    {error}
                                </div>
                            )}

                            <button type="button" onClick={handleSubmit} disabled={loading}
                                className="mt-2 w-full py-3.5 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-orange-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                                {loading
                                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Verifying...</>
                                    : '🔐 Access Admin Dashboard →'}
                            </button>

                            <div className="text-center pt-2 border-t border-white/8">
                                <Link to="/login" className="text-white/30 text-xs hover:text-cyan-400 transition-colors">
                                    Not an admin? Go to Citizen Login →
                                </Link>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminLoginPage;