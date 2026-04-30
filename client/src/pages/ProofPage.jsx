import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SEVERITY_COLORS = {
  Critical: 'text-red-400 bg-red-500/10 border-red-500/30',
  High:     'text-orange-400 bg-orange-500/10 border-orange-500/30',
  Medium:   'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  Low:      'text-green-400 bg-green-500/10 border-green-500/30',
};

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
      else                { width  = Math.round(width  * MAX / height); height = MAX; }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d').drawImage(img, 0, 0, width, height);
    resolve(canvas.toDataURL('image/jpeg', 0.7));
  };
  img.onerror = reject;
});

const ProofPage = () => {
  const { token } = useParams();
  const fileRef   = useRef();

  const [complaint, setComplaint]     = useState(null);
  const [loading, setLoading]         = useState(true);
  const [notFound, setNotFound]       = useState(false);
  const [note, setNote]               = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64]   = useState(null);
  const [compressing, setCompressing]   = useState(false);
  const [submitting, setSubmitting]     = useState(false);
  const [submitted, setSubmitted]       = useState(false);
  const [error, setError]               = useState('');

  // ── GPS state ─────────────────────────────────────────────
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | loading | success | error
  const [location, setLocation]   = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get(`${API}/api/handler/proof/${token}`);
        if (data.success) setComplaint(data.complaint);
        else setNotFound(true);
      } catch { setNotFound(true); }
      finally { setLoading(false); }
    };
    load();
  }, [token]);

  const captureGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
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
    if (!note.trim()) { setError('Please add a description of work done.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API}/api/handler/proof/${token}`, {
        note,
        proofImage:    imageBase64 || undefined,
        proofLocation: location    || undefined,
      });
      if (data.success) setSubmitted(true);
      else setError(data.message || 'Submission failed.');
    } catch { setError('Server error. Please try again.'); }
    finally { setSubmitting(false); }
  };

  // ── Screens ───────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4 text-white text-center">
      <div>
        <div className="text-6xl mb-4">🔗</div>
        <h1 className="text-2xl font-black mb-2">Invalid or Expired Link</h1>
        <p className="text-white/40 text-sm">This proof submission link is no longer valid.</p>
      </div>
    </div>
  );

  if (complaint?.proof?.submittedAt || complaint?.status === 'Resolved' || complaint?.status === 'Closed') return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4 text-white text-center">
      <div>
        <div className="text-6xl mb-4">✅</div>
        <h1 className="text-2xl font-black mb-2">Already Submitted</h1>
        <p className="text-white/40 text-sm">Proof for this complaint has already been submitted.</p>
      </div>
    </div>
  );

  if (submitted) return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4 text-white text-center">
      <div className="max-w-sm">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-3xl mx-auto mb-6 shadow-xl shadow-green-500/30">✓</div>
        <h1 className="text-2xl font-black mb-2">Proof Submitted!</h1>
        <p className="text-white/50 text-sm">Your proof of work has been sent to the admin for review.</p>
        {location && (
          <p className="text-green-400/60 text-xs mt-3">
            📍 Location captured: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </p>
        )}
        <p className="text-white/20 text-xs mt-4">You may close this window.</p>
      </div>
    </div>
  );

  // ── Main form ─────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#060b18] text-white px-4 py-10">
      <div className="fixed inset-0 opacity-4 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(rgba(34,197,94,0.2) 1px,transparent 1px),linear-gradient(90deg,rgba(34,197,94,0.2) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="relative max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-xl mx-auto mb-4 shadow-lg shadow-green-500/30">
            🏙️
          </div>
          <h1 className="text-2xl font-black">Submit Proof of Work</h1>
          <p className="text-white/40 text-sm mt-1">Smart City Grievance System — Field Officer Portal</p>
        </div>

        {/* Complaint summary */}
        <div className="p-5 rounded-2xl border border-white/10 bg-white/3 mb-6 space-y-3">
          <p className="text-xs text-green-400 font-bold uppercase tracking-widest">Your Assigned Task</p>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="font-bold text-white">{complaint.aiCategory || 'Civic Issue'}</p>
              <p className="text-white/50 text-sm mt-0.5">{complaint.department}</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SEVERITY_COLORS[complaint.aiSeverity]}`}>
              {complaint.aiSeverity}
            </span>
          </div>
          <div className="pt-2 border-t border-white/8 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <span className="text-white/40 flex-shrink-0">📍</span>
              <span className="text-white/70">{complaint.address}, {complaint.city}</span>
            </div>
            {complaint.aiSummary && (
              <div className="flex gap-2">
                <span className="text-white/40 flex-shrink-0">🤖</span>
                <span className="text-white/60 italic text-xs">"{complaint.aiSummary}"</span>
              </div>
            )}
            {complaint.assignedHandler && (
              <div className="flex gap-2">
                <span className="text-white/40 flex-shrink-0">👤</span>
                <span className="text-white/60 text-xs">Assigned to: {complaint.assignedHandler.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Proof form */}
        <div className="space-y-5">

          {/* Work description */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">
              Work Description *
            </label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={4}
              placeholder="Describe what was done to resolve this issue. E.g., 'Pothole filled with asphalt on 20 Apr 2026. Work completed by team of 3.'"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-green-500/60 transition-all resize-none" />
          </div>

          {/* 📍 Live Location Capture */}
          <div className="p-4 rounded-xl border border-white/8 bg-white/2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-semibold text-white/80">📍 Capture Your Live Location</p>
                <p className="text-xs text-white/40 mt-0.5">
                  Confirms you are at the work site when submitting proof
                </p>
              </div>
              <button type="button" onClick={captureGPS}
                disabled={gpsStatus === 'loading'}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex-shrink-0 ${
                  gpsStatus === 'success'
                    ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                    : gpsStatus === 'error'
                    ? 'bg-red-500/20 border border-red-500/30 text-red-400'
                    : 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30'
                }`}>
                {gpsStatus === 'loading' && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 border border-cyan-400 border-t-transparent rounded-full animate-spin inline-block" />
                    Getting location...
                  </span>
                )}
                {gpsStatus === 'success' && `✓ ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`}
                {gpsStatus === 'error'   && '✗ Failed — tap to retry'}
                {gpsStatus === 'idle'    && '📍 Capture Location'}
              </button>
            </div>

            {gpsStatus === 'success' && location && (
              <div className="mt-3 pt-3 border-t border-white/8 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Latitude</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">{location.lat.toFixed(6)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Longitude</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">{location.lng.toFixed(6)}</p>
                </div>
                <div className="p-2 rounded-lg bg-white/3">
                  <p className="text-white/30 text-xs">Accuracy</p>
                  <p className="text-green-400 text-xs font-bold mt-0.5">±{location.accuracy}m</p>
                </div>
              </div>
            )}

            {gpsStatus === 'error' && (
              <p className="mt-2 text-xs text-red-400/70">
                Could not get location. Make sure location permission is enabled in your browser.
              </p>
            )}
          </div>

          {/* Photo proof */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">
              📸 Photo Proof (Recommended)
            </label>
            <div onClick={() => !compressing && fileRef.current.click()}
              className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-green-500/40 hover:bg-green-500/5 transition-all">
              {compressing ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-6 h-6 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-white/40 text-sm">Processing image...</p>
                </div>
              ) : imagePreview ? (
                <div>
                  <img src={imagePreview} className="max-h-48 mx-auto rounded-lg object-contain mb-2" alt="proof" />
                  <p className="text-green-400 text-xs">✓ Image ready</p>
                </div>
              ) : (
                <div>
                  <div className="text-4xl mb-2 opacity-30">📷</div>
                  <p className="text-white/40 text-sm">Click to upload proof photo</p>
                  <p className="text-white/20 text-xs mt-1">Take a photo of the resolved issue</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
          </div>

          {/* Submission checklist */}
          <div className="p-4 rounded-xl bg-white/2 border border-white/6 space-y-2">
            <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-2">Submission Checklist</p>
            {[
              { done: note.trim().length > 0,      label: 'Work description added' },
              { done: gpsStatus === 'success',      label: 'Live location captured' },
              { done: imageBase64 !== null,         label: 'Proof photo uploaded' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2 text-sm">
                <span className={item.done ? 'text-green-400' : 'text-white/20'}>
                  {item.done ? '✓' : '○'}
                </span>
                <span className={item.done ? 'text-white/70' : 'text-white/25'}>{item.label}</span>
                {!item.done && item.label === 'Live location captured' && (
                  <span className="text-white/20 text-xs">(optional but recommended)</span>
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              ⚠️ {error}
            </div>
          )}

          <button type="button" onClick={handleSubmit}
            disabled={submitting || compressing}
            className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-black text-base hover:shadow-xl hover:shadow-green-500/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {submitting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Submitting...</>
              : '✅ Submit Proof of Work'}
          </button>

          <p className="text-white/20 text-xs text-center">
            After submission, the admin will review your proof and update the complaint status.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProofPage;