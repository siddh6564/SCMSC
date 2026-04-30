import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_STYLES = {
  New:              'text-blue-400 bg-blue-500/10 border-blue-500/30',
  Assigned:         'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'In Progress':    'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  'Proof Submitted':'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  Escalated:        'text-red-400 bg-red-500/10 border-red-500/30',
  Resolved:         'text-green-400 bg-green-500/10 border-green-500/30',
  Closed:           'text-white/30 bg-white/5 border-white/10',
};

const SEVERITY_CONFIG = {
  Critical:{ color:'text-red-400',    dot:'bg-red-500',    badge:'border-red-500/30 bg-red-500/10 text-red-400' },
  High:    { color:'text-orange-400', dot:'bg-orange-500', badge:'border-orange-500/30 bg-orange-500/10 text-orange-400' },
  Medium:  { color:'text-yellow-400', dot:'bg-yellow-500', badge:'border-yellow-500/30 bg-yellow-500/10 text-yellow-400' },
  Low:     { color:'text-green-400',  dot:'bg-green-500',  badge:'border-green-500/30 bg-green-500/10 text-green-400' },
};

// ── Image compressor ──────────────────────────────────────────
const compressImage = (file) => new Promise((resolve, reject) => {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.src   = url;
  img.onload = () => {
    URL.revokeObjectURL(url);
    const MAX = 800;
    let { width, height } = img;
    if (width > MAX || height > MAX) {
      if (width > height) { height = Math.round(height * MAX / width); width = MAX; }
      else                { width  = Math.round(width * MAX / height); height = MAX; }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d').drawImage(img, 0, 0, width, height);
    resolve(canvas.toDataURL('image/jpeg', 0.75));
  };
  img.onerror = reject;
});

// ── Score ring component ──────────────────────────────────────
const ScoreRing = ({ score }) => {
  if (score === null || score === undefined) return (
    <div className="w-28 h-28 rounded-full border-4 border-white/10 flex items-center justify-center">
      <p className="text-white/30 text-xs text-center">No data<br/>yet</p>
    </div>
  );

  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Average' : 'Needs Work';
  const circumference = 2 * Math.PI * 40;
  const strokeDash    = (score / 100) * circumference;

  return (
    <div className="relative w-28 h-28">
      <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
        <circle cx="56" cy="56" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
        <circle cx="56" cy="56" r="40" fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${strokeDash} ${circumference}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-white">{score}</span>
        <span className="text-xs font-semibold" style={{ color }}>{label}</span>
      </div>
    </div>
  );
};

// ── Proof Modal ───────────────────────────────────────────────
const ProofModal = ({ complaint, onClose, onSuccess, sessionToken }) => {
  const fileRef           = useRef();
  const [note, setNote]   = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64]   = useState(null);
  const [compressing, setCompressing]   = useState(false);
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState('');
  const [gpsStatus, setGpsStatus]       = useState('idle'); // idle | loading | success | error
  const [location, setLocation]         = useState(null);

  if (!complaint) return null;

  const captureGPS = () => {
    if (!navigator.geolocation) { setGpsStatus('error'); return; }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy) });
        setGpsStatus('success');
      },
      () => setGpsStatus('error'),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setCompressing(true);
    try {
      const compressed = await compressImage(file);
      setImageBase64(compressed);
    } catch { setError('Image processing failed.'); }
    finally { setCompressing(false); }
  };

  const handleSubmit = async () => {
    if (!note.trim()) { setError('Please describe the work done.'); return; }
    setError(''); setSubmitting(true);
    try {
      const { data } = await axios.post(
        `${API}/api/handler/submit-proof/${complaint._id}`,
        { note, proofImage: imageBase64 || undefined, proofLocation: location || undefined },
        { headers: { 'handler-token': sessionToken } }
      );
      if (data.success) onSuccess(complaint._id);
      else setError(data.message || 'Submission failed.');
    } catch { setError('Server error. Please try again.'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center px-4 pb-4 md:py-8" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0a0f1e] rounded-2xl border border-white/10 shadow-2xl"
        onClick={e => e.stopPropagation()}>

        <div className="sticky top-0 bg-[#0a0f1e] border-b border-white/8 px-5 py-4 flex items-center justify-between z-10">
          <div>
            <p className="text-green-400 text-xs font-bold uppercase tracking-widest">Submit Proof</p>
            <h2 className="text-white font-black text-base mt-0.5">{complaint.aiCategory || 'Civic Issue'}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all">✕</button>
        </div>

        <div className="p-5 space-y-4">
          {/* Complaint summary */}
          <div className="p-3 rounded-xl bg-white/3 border border-white/6 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-white/40">Department</span>
              <span className="text-white/80">{complaint.department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Location</span>
              <span className="text-white/80 text-right max-w-[60%]">{complaint.address}, {complaint.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Severity</span>
              <span className={`text-xs font-bold ${SEVERITY_CONFIG[complaint.aiSeverity]?.color}`}>{complaint.aiSeverity}</span>
            </div>
          </div>

          {/* Work description */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Work Done *</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={4}
              placeholder="Describe what was done. E.g., 'Pothole filled with asphalt on 20 Apr. Work completed by team of 3 workers.'"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-green-500/60 transition-all resize-none" />
          </div>

          {/* Photo */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">📸 Proof Photo (Recommended)</label>
            <div onClick={() => !compressing && fileRef.current.click()}
              className="border-2 border-dashed border-white/10 rounded-xl p-5 text-center cursor-pointer hover:border-green-500/40 hover:bg-green-500/5 transition-all">
              {compressing ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-5 h-5 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-white/40 text-sm">Processing...</p>
                </div>
              ) : imagePreview ? (
                <img src={imagePreview} className="max-h-40 mx-auto rounded-lg object-contain" alt="proof" />
              ) : (
                <div>
                  <div className="text-3xl mb-1 opacity-30">📷</div>
                  <p className="text-white/40 text-sm">Click to upload proof photo</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
          </div>

          {/* GPS Location */}
          <div className="p-4 rounded-xl border border-white/8 bg-white/2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-semibold text-white/80">📍 Live Location</p>
                <p className="text-xs text-white/40 mt-0.5">Confirms you are at the work site</p>
              </div>
              <button type="button" onClick={captureGPS} disabled={gpsStatus === 'loading'}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex-shrink-0 ${
                  gpsStatus === 'success' ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                  : gpsStatus === 'error' ? 'bg-red-500/20 border border-red-500/30 text-red-400'
                  : 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30'
                }`}>
                {gpsStatus === 'loading' && <span className="flex items-center gap-1"><span className="w-3 h-3 border border-cyan-400 border-t-transparent rounded-full animate-spin inline-block" />Locating...</span>}
                {gpsStatus === 'success' && `✓ ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`}
                {gpsStatus === 'error' && '✗ Failed — retry'}
                {gpsStatus === 'idle' && '📍 Capture GPS'}
              </button>
            </div>
            {gpsStatus === 'success' && location && (
              <div className="mt-3 pt-3 border-t border-white/8 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Lat</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">{location.lat.toFixed(5)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Lng</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">{location.lng.toFixed(5)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Accuracy</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">±{location.accuracy}m</p>
                </div>
              </div>
            )}
          </div>

          {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">⚠️ {error}</div>}

          <button onClick={handleSubmit} disabled={submitting || compressing}
            className="w-full py-3.5 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-black text-sm hover:shadow-lg hover:shadow-green-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
            {submitting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Submitting...</>
              : '✅ Submit Proof of Work'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Main Handler Dashboard ────────────────────────────────────
const HandlerDashboard = () => {
  const navigate = useNavigate();

  const [handler, setHandler]           = useState(null);
  const [complaints, setComplaints]     = useState([]);
  const [performance, setPerformance]   = useState(null);
  const [loading, setLoading]           = useState(true);
  const [activeTab, setActiveTab]       = useState('active');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [expandedId, setExpandedId]     = useState(null);

  const sessionToken = localStorage.getItem('handler_session');

  // Auth check
  useEffect(() => {
    if (!sessionToken) { navigate('/handler-login'); return; }
    const info = localStorage.getItem('handler_info');
    if (info) setHandler(JSON.parse(info));
    fetchData();
  }, []);

  const axiosHeaders = { headers: { 'handler-token': sessionToken } };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cRes, pRes] = await Promise.all([
        axios.get(`${API}/api/handler/my-complaints`, axiosHeaders),
        axios.get(`${API}/api/handler/my-performance`, axiosHeaders),
      ]);
      if (cRes.data.success) {
        setComplaints(cRes.data.complaints);
        setHandler(cRes.data.handler);
      }
      if (pRes.data.success) setPerformance(pRes.data.performance);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('handler_session');
        localStorage.removeItem('handler_info');
        navigate('/handler-login');
      }
    } finally { setLoading(false); }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/api/handler/logout`, {}, axiosHeaders); } catch {}
    localStorage.removeItem('handler_session');
    localStorage.removeItem('handler_info');
    navigate('/handler-login');
  };

  const handleProofSuccess = (complaintId) => {
    setComplaints(prev => prev.map(c =>
      c._id === complaintId
        ? { ...c, status: 'Proof Submitted', proof: { submittedAt: new Date() } }
        : c
    ));
    setSelectedComplaint(null);
  };

  // Filter complaints
  const activeComplaints   = complaints.filter(c => !['Resolved','Closed'].includes(c.status));
  const resolvedComplaints = complaints.filter(c => ['Resolved','Closed','Proof Submitted'].includes(c.status));
  const displayed = activeTab === 'active' ? activeComplaints : resolvedComplaints;

  if (loading && !handler) return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <>
      <div className="min-h-screen bg-[#060b18] text-white">
        <div className="fixed inset-0 opacity-4 pointer-events-none"
          style={{ backgroundImage:'linear-gradient(rgba(139,92,246,0.2) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.2) 1px,transparent 1px)', backgroundSize:'50px 50px' }} />

        {/* Navbar */}
        <div className="sticky top-0 z-30 bg-[#0a0f1e]/90 backdrop-blur-md border-b border-white/8">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-sm font-bold">
                👷
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight">{handler?.name || 'Handler'}</p>
                <p className="text-white/40 text-xs">{handler?.department}</p>
              </div>
            </div>
            <button onClick={handleLogout}
              className="px-4 py-1.5 text-sm border border-white/20 rounded-full hover:border-red-400 hover:text-red-400 transition-all">
              Logout
            </button>
          </div>
        </div>

        <div className="relative max-w-5xl mx-auto px-4 py-8">

          {/* Header */}
          <div className="mb-8">
            <p className="text-purple-400 text-xs font-bold tracking-widest uppercase mb-1">Field Officer Portal</p>
            <h1 className="text-3xl font-black">My Dashboard</h1>
            <p className="text-white/40 text-sm mt-1">
              {handler?.area && `${handler.area} · `}{handler?.city}
            </p>
          </div>

          {/* Performance + quick stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">

            {/* Score card */}
            <div className="p-5 rounded-2xl border border-purple-500/20 bg-purple-500/5 flex flex-col items-center gap-3">
              <p className="text-xs text-purple-400 font-bold uppercase tracking-widest self-start">Performance Score</p>
              <ScoreRing score={performance?.score} />
              {performance?.score === null && (
                <p className="text-white/30 text-xs text-center">Complete your first task to get scored</p>
              )}
            </div>

            {/* Stats grid */}
            <div className="md:col-span-2 grid grid-cols-2 gap-3">
              {[
                { label:'Total Assigned',   value: performance?.totalAssigned    || 0, color:'text-white' },
                { label:'Resolved',         value: performance?.totalResolved    || 0, color:'text-green-400' },
                { label:'On Time',          value: performance?.resolvedOnTime   || 0, color:'text-cyan-400' },
                { label:'Active Now',       value: performance?.activeComplaints || 0, color:'text-yellow-400' },
                { label:'Completion Rate',  value: `${performance?.completionRate || 0}%`, color:'text-purple-400' },
                { label:'Avg Resolution',   value: performance?.avgResolutionHours != null ? `${performance.avgResolutionHours}h` : '—', color:'text-orange-400' },
              ].map(s => (
                <div key={s.label} className="p-3 rounded-xl border border-white/8 bg-white/2">
                  <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
                  <p className="text-white/40 text-xs mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-5 border-b border-white/8">
            {[
              { id:'active',   label:`🔧 Active (${activeComplaints.length})` },
              { id:'resolved', label:`✅ History (${resolvedComplaints.length})` },
            ].map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg transition-all -mb-px border-b-2 ${
                  activeTab === t.id ? 'text-purple-400 border-purple-400' : 'text-white/40 border-transparent hover:text-white/70'
                }`}>{t.label}</button>
            ))}
          </div>

          {/* Complaint cards */}
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : displayed.length === 0 ? (
            <div className="text-center py-20 text-white/30">
              <div className="text-5xl mb-4">{activeTab === 'active' ? '🎉' : '📭'}</div>
              <p className="font-semibold">
                {activeTab === 'active' ? 'No active complaints!' : 'No resolved complaints yet'}
              </p>
              {activeTab === 'active' && <p className="text-xs mt-1">Check back when new tasks are assigned to you.</p>}
            </div>
          ) : (
            <div className="space-y-3">
              {displayed.map(c => {
                const sev         = SEVERITY_CONFIG[c.aiSeverity] || SEVERITY_CONFIG.Medium;
                const slaBreached = c.slaDeadline && new Date(c.slaDeadline) < new Date() && !['Resolved','Closed'].includes(c.status);
                const hasProof    = !!c.proof?.submittedAt;
                const canSubmit   = !hasProof && !['Resolved','Closed','Proof Submitted'].includes(c.status);
                const isExpanded  = expandedId === c._id;

                return (
                  <div key={c._id}
                    className={`rounded-2xl border transition-all ${
                      isExpanded ? 'border-purple-500/40 bg-purple-500/5' : 'border-white/8 bg-white/2 hover:border-white/15'
                    }`}>

                    {/* Card header — always visible */}
                    <div className="p-5 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : c._id)}>
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-start gap-3">
                          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5 ${sev.dot}`} />
                          <div>
                            <p className="font-bold text-sm text-white">{c.aiCategory || 'Civic Issue'}</p>
                            <p className="text-white/40 text-xs mt-0.5">{c.address}, {c.city}</p>
                            <p className="text-white/25 text-xs">{c.department}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {slaBreached && <span className="text-red-400 text-xs font-semibold">⚠️ SLA Breached</span>}
                          {hasProof && <span className="text-cyan-400 text-xs font-semibold">📸 Proof Sent</span>}
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${STATUS_STYLES[c.status]}`}>
                            {c.status}
                          </span>
                          <span className="text-white/20 text-xs">{isExpanded ? '▲' : '▼'}</span>
                        </div>
                      </div>

                      {c.aiSummary && (
                        <p className="text-white/30 text-xs mt-2 ml-5.5 italic truncate">🤖 "{c.aiSummary}"</p>
                      )}
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="px-5 pb-5 pt-0 border-t border-white/8 space-y-4">
                        <div className="grid grid-cols-2 gap-3 mt-4">
                          {[
                            { label:'Severity',    value: c.aiSeverity, valueClass: sev.color },
                            { label:'Status',      value: c.status },
                            { label:'Assigned On', value: c.assignedAt ? new Date(c.assignedAt).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '—' },
                            { label:'SLA Deadline',value: c.slaDeadline ? new Date(c.slaDeadline).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '—',
                              valueClass: slaBreached ? 'text-red-400' : '' },
                          ].map(row => (
                            <div key={row.label} className="p-3 rounded-xl bg-white/3 border border-white/6">
                              <p className="text-white/40 text-xs mb-0.5">{row.label}</p>
                              <p className={`text-sm font-semibold ${row.valueClass || 'text-white/90'}`}>{row.value}</p>
                            </div>
                          ))}
                        </div>

                        {c.description && (
                          <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                            <p className="text-white/40 text-xs mb-1">Citizen Description</p>
                            <p className="text-white/80 text-sm leading-relaxed">{c.description}</p>
                          </div>
                        )}

                        {c.imageUrl && (
                          <div>
                            <p className="text-white/40 text-xs mb-2">📸 Citizen Photo</p>
                            <img src={c.imageUrl} alt="evidence" className="w-full rounded-xl border border-white/10 object-cover max-h-48" />
                          </div>
                        )}

                        {/* Proof already submitted + AI verification result */}
                        {hasProof && (
                          <div className="space-y-2">
                            <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/20">
                              <p className="text-cyan-400 text-xs font-bold mb-1">✅ Proof Submitted</p>
                              <p className="text-white/50 text-xs">{new Date(c.proof.submittedAt).toLocaleString('en-IN')}</p>
                              {c.proof.note && <p className="text-white/60 text-sm mt-2 italic">"{c.proof.note}"</p>}
                            </div>
                            {c.proof?.aiVerification?.checkedAt && (
                              <div className={`p-3 rounded-xl border text-sm ${
                                c.proof.aiVerification.verified
                                  ? 'bg-green-500/8 border-green-500/20 text-green-400'
                                  : c.proof.aiVerification.verified === false
                                  ? 'bg-red-500/8 border-red-500/20 text-red-400'
                                  : 'bg-yellow-500/8 border-yellow-500/20 text-yellow-400'
                              }`}>
                                <p className="font-bold text-xs mb-1">
                                  {c.proof.aiVerification.verified === true  && '🤖 AI Verified your proof ✅'}
                                  {c.proof.aiVerification.verified === false && '🤖 AI rejected your proof — please resubmit ❌'}
                                  {c.proof.aiVerification.verified === null  && '🤖 Manual admin review pending'}
                                </p>
                                <p className="text-xs opacity-80">{c.proof.aiVerification.reason}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Submit proof button */}
                        {canSubmit && (
                          <button onClick={() => setSelectedComplaint(c)}
                            className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-green-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2">
                            📸 Submit Proof of Work
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Proof Modal */}
      <ProofModal
        complaint={selectedComplaint}
        sessionToken={sessionToken}
        onClose={() => setSelectedComplaint(null)}
        onSuccess={handleProofSuccess}
      />
    </>
  );
};

export default HandlerDashboard;