import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const HandlerLoginPage = () => {
  const navigate = useNavigate();

  const [step, setStep]           = useState(1); // 1=email, 2=otp
  const [email, setEmail]         = useState('');
  const [handlerName, setHandlerName] = useState('');
  const [otp, setOtp]             = useState(['', '', '', '', '', '']);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [resending, setResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // ── Step 1: request OTP ───────────────────────────────────
  const handleRequestOTP = async () => {
    if (!email.trim()) { setError('Please enter your email.'); return; }
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/api/handler/request-otp`, { email });
      if (data.success) {
        setHandlerName(data.handlerName);
        setStep(2);
        startResendTimer();
      } else {
        setError(data.message || 'Failed to send OTP.');
      }
    } catch {
      setError('Cannot reach server. Is it running?');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: verify OTP ────────────────────────────────────
  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) { setError('Please enter the complete 6-digit OTP.'); return; }
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/api/handler/verify-otp`, { email, otp: otpString });
      if (data.success) {
        // Store session in localStorage
        localStorage.setItem('handler_session', data.sessionToken);
        localStorage.setItem('handler_info', JSON.stringify(data.handler));
        navigate('/handler-dashboard');
      } else {
        setError(data.message || 'Invalid OTP.');
        setOtp(['', '', '', '', '', '']);
      }
    } catch {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── OTP input handlers ────────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    // Auto-focus next
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
    if (e.key === 'Enter') handleVerifyOTP();
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      document.getElementById('otp-5')?.focus();
    }
  };

  // ── Resend timer ──────────────────────────────────────────
  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer(t => {
        if (t <= 1) { clearInterval(interval); return 0; }
        return t - 1;
      });
    }, 1000);
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    try {
      const { data } = await axios.post(`${API}/api/handler/request-otp`, { email });
      if (data.success) {
        setOtp(['', '', '', '', '', '']);
        startResendTimer();
      } else setError(data.message);
    } catch { setError('Failed to resend OTP.'); }
    finally { setResending(false); }
  };

  return (
    <div className="min-h-screen bg-[#060b18] flex items-center justify-center px-4">
      {/* Purple grid for handler theme */}
      <div className="fixed inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(rgba(139,92,246,0.4) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.4) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md">

        {/* Back link */}
        <a href="/" className="flex items-center gap-2 text-white/40 hover:text-purple-400 transition-colors text-sm mb-8">
          ← Back to home
        </a>

        <div className="p-px rounded-2xl bg-gradient-to-br from-purple-500/30 via-blue-500/20 to-transparent">
          <div className="bg-[#0a0f1e] rounded-2xl p-8">

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-2xl shadow-lg shadow-purple-500/30">
                👷
              </div>
              <div>
                <h1 className="text-white font-black text-xl leading-tight">Handler Portal</h1>
                <p className="text-white/40 text-xs">Field Officer Dashboard Access</p>
              </div>
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-2 mb-8">
              {['Enter Email', 'Verify OTP', 'Dashboard'].map((s, i) => (
                <div key={s} className="flex items-center gap-2 flex-1">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    step > i + 1 ? 'bg-green-500 text-white'
                    : step === i + 1 ? 'bg-purple-500 text-white'
                    : 'bg-white/10 text-white/30'
                  }`}>
                    {step > i + 1 ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs ${step === i + 1 ? 'text-white/70' : 'text-white/20'}`}>{s}</span>
                  {i < 2 && <div className={`flex-1 h-px ${step > i + 1 ? 'bg-green-500/50' : 'bg-white/10'}`} />}
                </div>
              ))}
            </div>

            {/* ── STEP 1: Email ── */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-1.5">
                    Your Registered Email
                  </label>
                  <input
                    type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleRequestOTP()}
                    placeholder="handler@city.gov"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-purple-500/60 transition-all"
                  />
                  <p className="text-white/20 text-xs mt-1.5">
                    Must match the email registered by your admin
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">⚠️ {error}</div>
                )}

                <button onClick={handleRequestOTP} disabled={loading}
                  className="w-full py-3.5 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-purple-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Sending OTP...</>
                    : 'Send OTP to Email →'}
                </button>

                <div className="text-center pt-2 border-t border-white/8">
                  <p className="text-white/20 text-xs">Not a handler yet?</p>
                  <a href="/handler-register" className="text-purple-400 text-xs hover:underline">Register as a Field Officer →</a>
                </div>
              </div>
            )}

            {/* ── STEP 2: OTP ── */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-purple-500/8 border border-purple-500/20 text-center">
                  <p className="text-purple-300 font-semibold text-sm">Welcome, {handlerName}! 👋</p>
                  <p className="text-white/40 text-xs mt-1">OTP sent to <span className="text-white/60">{email}</span></p>
                </div>

                <div>
                  <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-3 text-center">
                    Enter 6-Digit OTP
                  </label>
                  <div className="flex gap-2 justify-center" onPaste={handleOtpPaste}>
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        id={`otp-${i}`}
                        type="text" inputMode="numeric"
                        value={digit}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(i, e)}
                        maxLength={1}
                        className={`w-11 h-12 text-center text-xl font-black rounded-xl border bg-white/5 text-white focus:outline-none transition-all ${
                          digit ? 'border-purple-500/60 bg-purple-500/10' : 'border-white/10 focus:border-purple-500/40'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-white/20 text-xs text-center mt-2">Valid for 10 minutes · Check spam if not received</p>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">⚠️ {error}</div>
                )}

                <button onClick={handleVerifyOTP} disabled={loading || otp.join('').length !== 6}
                  className="w-full py-3.5 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-purple-500/30 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Verifying...</>
                    : 'Verify & Open Dashboard →'}
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button onClick={() => { setStep(1); setOtp(['','','','','','']); setError(''); }}
                    className="text-white/30 hover:text-white/60 transition-colors">
                    ← Change email
                  </button>
                  {resendTimer > 0 ? (
                    <span className="text-white/30">Resend in {resendTimer}s</span>
                  ) : (
                    <button onClick={handleResend} disabled={resending}
                      className="text-purple-400 hover:underline disabled:opacity-50">
                      {resending ? 'Sending...' : 'Resend OTP'}
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>

        <p className="text-center text-white/15 text-xs mt-6">
          Smart City SCMSC · Field Officer Portal · Secure OTP Login
        </p>
      </div>
    </div>
  );
};

export default HandlerLoginPage;