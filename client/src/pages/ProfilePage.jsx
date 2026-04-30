import { useState, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const ProfilePage = () => {
  const { user, updateUser, logout, API } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    address: user?.address || '',
    profilePic: user?.profilePic || '',
  });
  const [preview, setPreview] = useState(user?.profilePic || null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    const reader = new FileReader();
    reader.onloadend = () => setForm(p => ({ ...p, profilePic: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const { data } = await axios.put(`${API}/api/auth/update-profile`, form);
      if (data.success) {
        updateUser(data.user);
        setMessage('Profile updated successfully!');
      }
    } catch (err) {
      setMessage('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="min-h-screen bg-[#060b18] text-white">
      <div className="fixed inset-0 opacity-4 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(rgba(0,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.15) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />

      <Navbar />

      <div className="relative max-w-xl mx-auto px-4 py-12">
        <div className="mb-8">
          <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-1">Account</p>
          <h1 className="text-3xl font-black">My Profile</h1>
        </div>

        <div className="p-px rounded-2xl bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-transparent">
          <div className="bg-[#0a0f1e] rounded-2xl p-8">
            {/* Avatar */}
            <div className="flex flex-col items-center mb-8">
              <div
                onClick={() => fileRef.current.click()}
                className="relative w-24 h-24 rounded-full cursor-pointer group">
                {preview
                  ? <img src={preview} className="w-full h-full rounded-full object-cover border-2 border-cyan-500/30" />
                  : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-3xl font-black border-2 border-cyan-500/30">
                      {user?.fullName?.[0]?.toUpperCase()}
                    </div>
                  )
                }
                <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-semibold">
                  Change
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
              <p className="text-white/40 text-xs mt-3">Click avatar to change photo</p>
            </div>

            {/* Info badges */}
            <div className="flex flex-wrap gap-2 justify-center mb-8">
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/50 text-xs">{user?.email}</span>
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs">Citizen</span>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Full Name</label>
                <input
                  value={form.fullName}
                  onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-cyan-500/60 transition-all"
                />
              </div>
              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Address</label>
                <input
                  value={form.address}
                  onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-cyan-500/60 transition-all"
                />
              </div>

              {message && (
                <div className={`p-3 rounded-xl text-sm text-center border ${
                  message.includes('success')
                    ? 'bg-green-500/10 border-green-500/20 text-green-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}>{message}</div>
              )}

              <button type="submit" disabled={saving}
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-cyan-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</> : 'Save Changes'}
              </button>
            </form>

            {/* Logout */}
            <div className="mt-6 pt-6 border-t border-white/8 text-center">
              <button onClick={handleLogout}
                className="text-red-400/70 hover:text-red-400 text-sm transition-colors">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;