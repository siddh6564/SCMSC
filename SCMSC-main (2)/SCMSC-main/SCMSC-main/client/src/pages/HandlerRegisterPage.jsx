import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const DEPARTMENTS = [
  'Water & Sanitation', 'Electricity & Power', 'Roads & Transport',
  'Waste Management', 'Police & Safety', 'Forestry & Parks',
  'Health & Medical', 'General Administration',
];

const HandlerRegisterPage = () => {
  const [form, setForm]       = useState({ name:'', email:'', phone:'', department:'', area:'', city:'' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState('');

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.department) {
      setError('Name, email and department are required.'); return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/api/handler/register`, form);
      if (data.success) setSuccess(true);
      else setError(data.message || 'Registration failed.');
    } catch { setError('Server error. Please try again.'); }
    finally { setLoading(false); }
  };

  if (success) return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4 text-white text-center">
      <div className="max-w-sm">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-3xl mx-auto mb-6 shadow-xl shadow-green-500/30">✓</div>
        <h1 className="text-2xl font-black mb-2">Registration Submitted!</h1>
        <p className="text-white/50 text-sm mb-6">Your request has been sent to the admin for approval. Once approved, you can login using your email OTP.</p>
        <Link to="/handler-login" className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg transition-all inline-block">
          Go to Handler Login →
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4 py-10">
      <div className="fixed inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage:'linear-gradient(rgba(139,92,246,0.4) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.4) 1px,transparent 1px)', backgroundSize:'40px 40px' }} />

      <div className="relative w-full max-w-md">
        <Link to="/handler-login" className="flex items-center gap-2 text-white/40 hover:text-purple-400 transition-colors text-sm mb-8">
          ← Back to login
        </Link>

        <div className="p-px rounded-2xl bg-gradient-to-br from-purple-500/30 via-blue-500/20 to-transparent">
          <div className="bg-[#0a0f1e] rounded-2xl p-8">

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-2xl shadow-lg shadow-purple-500/30">
                📋
              </div>
              <div>
                <h1 className="text-white font-black text-xl">Register as Handler</h1>
                <p className="text-white/40 text-xs">Field Officer Registration</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-yellow-500/8 border border-yellow-500/20 text-yellow-400 text-xs mb-5">
              ⏳ Registration requires admin approval before you can login.
            </div>

            <div className="space-y-4">
              {[
                { name:'name',  label:'Full Name *',  type:'text',  placeholder:'John Doe' },
                { name:'email', label:'Email *',       type:'email', placeholder:'handler@city.gov' },
                { name:'phone', label:'Phone Number',  type:'text',  placeholder:'+91 98765 43210' },
                { name:'area',  label:'Area / Zone',   type:'text',  placeholder:'Andheri West, Zone 3' },
                { name:'city',  label:'City',          type:'text',  placeholder:'Mumbai' },
              ].map(f => (
                <div key={f.name}>
                  <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">{f.label}</label>
                  <input name={f.name} type={f.type} placeholder={f.placeholder}
                    value={form[f.name]} onChange={handleChange}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-purple-500/60 transition-all" />
                </div>
              ))}

              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Department *</label>
                <select name="department" value={form.department} onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-purple-500/60 transition-all">
                  <option value="">Select your department</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d} className="bg-[#0a0f1e]">{d}</option>)}
                </select>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">⚠️ {error}</div>
              )}

              <button onClick={handleSubmit} disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-purple-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {loading
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Submitting...</>
                  : 'Submit Registration →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HandlerRegisterPage;