import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const SEVERITY_COLORS = {
  Critical: 'text-red-400 bg-red-500/10 border-red-500/30',
  High:     'text-orange-400 bg-orange-500/10 border-orange-500/30',
  Medium:   'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  Low:      'text-green-400 bg-green-500/10 border-green-500/30',
};

// ── Compress image in browser before sending ──────────────────
// Resizes to max 800x800 and converts to JPEG at 70% quality
// This reduces a 5MB photo to ~200KB — well within server limits
const compressImage = (file) => {
  return new Promise((resolve, reject) => {
    const MAX_SIZE = 800;
    const QUALITY  = 0.7;

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src   = url;

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;

      // Scale down if larger than MAX_SIZE
      if (width > MAX_SIZE || height > MAX_SIZE) {
        if (width > height) {
          height = Math.round((height * MAX_SIZE) / width);
          width  = MAX_SIZE;
        } else {
          width  = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width  = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      // Get compressed base64
      const compressed = canvas.toDataURL('image/jpeg', QUALITY);
      const sizeKB = Math.round((compressed.length * 0.75) / 1024);
      console.log(`[Image] Compressed to ${sizeKB}KB (${width}x${height})`);

      resolve(compressed);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for compression'));
    };
  });
};

const ComplaintPage = () => {
  const { API } = useAuth();
  const navigate  = useNavigate();
  const fileRef   = useRef();

  const [form, setForm]             = useState({ city: '', state: '', address: '', description: '' });
  const [imageBase64, setImageBase64] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageSize, setImageSize]   = useState('');
  const [location, setLocation]     = useState(null);
  const [gpsStatus, setGpsStatus]   = useState('idle');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(null);
  const [error, setError]           = useState('');
  const [compressing, setCompressing] = useState(false);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const captureGPS = () => {
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('success');
      },
      () => setGpsStatus('error'),
      { timeout: 8000 }
    );
  };

  // ── Image handler: compress BEFORE storing ────────────────
  const handleImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setCompressing(true);
    setError('');

    try {
      const compressed = await compressImage(file);
      setImageBase64(compressed);
      const sizeKB = Math.round((compressed.length * 0.75) / 1024);
      setImageSize(sizeKB < 1024 ? `${sizeKB}KB` : `${(sizeKB / 1024).toFixed(1)}MB`);
    } catch (err) {
      console.error('[Image] Compression failed:', err);
      setError('Image processing failed. Please try a different image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.city || !form.state || !form.address || !form.description) {
      setError('Please fill in all required fields (City, State, Address, Description).');
      return;
    }
    if (gpsStatus !== 'success') {
      setError('📍 GPS location is required. Please click "Capture GPS" before submitting.');
      return;
    }
    if (!imageBase64) {
      setError('📸 Photo evidence is required. Please upload a photo of the issue.');
      return;
    }
    if (compressing) {
      setError('Please wait — image is still being processed.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const payload = {
        city:        form.city,
        state:       form.state,
        address:     form.address,
        description: form.description,
        ...(imageBase64 && { image: imageBase64 }),
        ...(location    && { location }),
      };

      console.log('[Submit] Sending payload, image included:', !!imageBase64, 'size:', imageSize);

      const { data } = await axios.post(`${API}/api/complaint/create`, payload, {
        timeout: 60000, // 60s timeout for slow Cloudinary uploads
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('[Submit] Response:', data);

      if (data.success) {
        setSubmitted(data);
      } else {
        setError(data.message || 'Submission failed. Please try again.');
      }
    } catch (err) {
      console.error('[Submit] Full error:', err);

      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        setError('Request timed out. The image may be too large — try a smaller photo.');
      } else if (err.response) {
        // Server responded with error status
        const msg = err.response.data?.message || `Server error (${err.response.status})`;
        setError(msg);
        console.error('[Submit] Server said:', err.response.data);
      } else if (err.request) {
        // Request made but no response
        setError('Cannot reach the server. Make sure the backend is running on port 5000.');
      } else {
        setError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setForm({ city: '', state: '', address: '', description: '' });
    setImagePreview(null);
    setImageBase64(null);
    setImageSize('');
    setLocation(null);
    setGpsStatus('idle');
    setError('');
  };

  // ── Success Screen ──────────────────────────────────────────
  if (submitted) {
    const ai = submitted.ai;
    return (
      <div className="min-h-screen bg-[#060b18] text-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full text-center">

            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-3xl mx-auto mb-6 shadow-xl shadow-cyan-500/30">
              ✓
            </div>

            <h2 className="text-3xl font-black mb-2">Complaint Filed!</h2>
            <p className="text-white/50 mb-8 text-sm">{submitted.message}</p>

            {ai && (
              <div className="text-left p-5 rounded-2xl border border-white/10 bg-white/3 mb-6 space-y-3">
                <p className="text-xs text-cyan-400 font-bold uppercase tracking-widest mb-3">
                  AI Analysis Result
                </p>
                <div className="flex justify-between items-center">
                  <span className="text-white/50 text-sm">Department</span>
                  <span className="text-white font-semibold text-sm">{ai.department}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white/50 text-sm">Severity</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SEVERITY_COLORS[ai.severity] || 'text-white'}`}>
                    {ai.severity}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-white/50 text-sm flex-shrink-0">SLA Deadline</span>
                  <span className="text-white text-sm text-right">
                    {new Date(ai.slaDeadline).toLocaleString()}
                  </span>
                </div>
                {ai.summary && (
                  <div className="pt-2 border-t border-white/10">
                    <p className="text-white/50 text-xs mb-1">AI Summary</p>
                    <p className="text-white/80 text-sm italic">"{ai.summary}"</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => navigate('/dashboard')}
                className="flex-1 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-cyan-500/30 transition-all">
                View Dashboard →
              </button>
              <button onClick={resetForm}
                className="flex-1 py-3 border border-white/10 rounded-xl font-semibold text-sm hover:border-white/30 transition-all">
                New Report
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Form ───────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#060b18] text-white">
      <div className="fixed inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(rgba(0,255,255,0.3) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,255,0.3) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

      <Navbar />

      <div className="relative max-w-2xl mx-auto px-4 py-12">

        <div className="mb-10">
          <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-2">Citizen Portal</p>
          <h1 className="text-4xl font-black">Report a Civic Issue</h1>
          <p className="text-white/40 mt-2 text-sm">AI will auto-route your complaint to the right department.</p>
          <p className="text-white/25 text-xs mt-1">All fields marked <span className="text-red-400">*</span> are required including GPS and photo.</p>
        </div>

        <div className="space-y-6">

          {/* City & State */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">City *</label>
              <input name="city" value={form.city} onChange={handleChange} placeholder="Mumbai"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 transition-all" />
            </div>
            <div>
              <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">State *</label>
              <input name="state" value={form.state} onChange={handleChange} placeholder="Maharashtra"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 transition-all" />
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Address / Landmark *</label>
            <input name="address" value={form.address} onChange={handleChange} placeholder="Near SV Road, Andheri West"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 transition-all" />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">Describe the Issue *</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={4}
              placeholder="Describe the civic issue clearly. You can write in Hindi, Marathi, Tamil or English..."
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-cyan-500/60 transition-all resize-none" />
          </div>

          {/* GPS */}
          <div className="p-4 rounded-xl border border-white/8 bg-white/2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white/80">📍 GPS Location <span className="text-red-400">*</span></p>
                <p className="text-xs text-white/40 mt-0.5">Required — helps field teams find the exact spot</p>
              </div>
              <button type="button" onClick={captureGPS}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  gpsStatus === 'success' ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                  : gpsStatus === 'error' ? 'bg-red-500/20 border border-red-500/30 text-red-400'
                  : 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30'
                }`}>
                {gpsStatus === 'loading' && (
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 border border-cyan-400 border-t-transparent rounded-full animate-spin inline-block" />
                    Locating...
                  </span>
                )}
                {gpsStatus === 'success' && `✓ ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`}
                {gpsStatus === 'error'   && '✗ GPS Failed — try again'}
                {gpsStatus === 'idle'    && 'Capture GPS'}
              </button>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">
              📸 Photo Evidence <span className="text-red-400">*</span>
            </label>
            <div onClick={() => !compressing && fileRef.current.click()}
              className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-cyan-500/40 hover:bg-cyan-500/5 transition-all">
              {compressing ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-white/40 text-sm">Compressing image...</p>
                </div>
              ) : imagePreview ? (
                <div>
                  <img src={imagePreview} className="max-h-48 mx-auto rounded-lg object-contain mb-2" alt="preview" />
                  {imageSize && (
                    <p className="text-green-400 text-xs">✓ Ready to upload ({imageSize} compressed)</p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="text-4xl mb-2 opacity-30">📷</div>
                  <p className="text-white/40 text-sm">Click to upload photo <span className="text-red-400/70">*Required</span></p>
                  <p className="text-white/20 text-xs mt-1">Auto-compressed before upload • JPG, PNG, WEBP</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button type="button" onClick={handleSubmit}
            disabled={submitting || compressing || !form.city || !form.state || !form.address || !form.description || gpsStatus !== 'success' || !imageBase64}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-black text-base hover:shadow-xl hover:shadow-cyan-500/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {imageBase64 ? 'Uploading image & routing...' : 'AI is routing your complaint...'}
              </>
            ) : compressing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing image...
              </>
            ) : (
              !form.city || !form.state || !form.address || !form.description
                ? '⚠️ Fill all required fields first'
                : gpsStatus !== 'success'
                ? '📍 Capture GPS first'
                : !imageBase64
                ? '📸 Upload a photo first'
                : '🤖 Submit & Auto-Route with AI →'
            )}
          </button>

        </div>
      </div>
    </div>
  );
};

export default ComplaintPage;