import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const STATUS_CONFIG = {
  New:         { color: 'text-blue-400',   bg: 'bg-blue-500/10 border-blue-500/30',     icon: '🆕', step: 1 },
  Assigned:    { color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30', icon: '👤', step: 2 },
  'In Progress':{ color: 'text-yellow-400',bg: 'bg-yellow-500/10 border-yellow-500/30', icon: '⚙️', step: 3 },
  Escalated:   { color: 'text-red-400',    bg: 'bg-red-500/10 border-red-500/30',       icon: '🚨', step: 4 },
  Resolved:    { color: 'text-green-400',  bg: 'bg-green-500/10 border-green-500/30',   icon: '✅', step: 5 },
  Closed:      { color: 'text-white/30',   bg: 'bg-white/5 border-white/10',            icon: '🔒', step: 6 },
};

const SEVERITY_CONFIG = {
  Critical: { color: 'text-red-400',    dot: 'bg-red-500',    badge: 'bg-red-500/10 border-red-500/30 text-red-400' },
  High:     { color: 'text-orange-400', dot: 'bg-orange-500', badge: 'bg-orange-500/10 border-orange-500/30 text-orange-400' },
  Medium:   { color: 'text-yellow-400', dot: 'bg-yellow-500', badge: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' },
  Low:      { color: 'text-green-400',  dot: 'bg-green-500',  badge: 'bg-green-500/10 border-green-500/30 text-green-400' },
};

const STEPS = ['New', 'Assigned', 'In Progress', 'Resolved'];

// ── Complaint Detail Modal ────────────────────────────────────
const DetailModal = ({ complaint: c, onClose }) => {
  if (!c) return null;
  const sev    = SEVERITY_CONFIG[c.aiSeverity] || SEVERITY_CONFIG.Medium;
  const status = STATUS_CONFIG[c.status]       || STATUS_CONFIG.New;
  const currentStep = STEPS.indexOf(c.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8"
      onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0a0f1e] rounded-2xl border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}>

        {/* Modal header */}
        <div className="sticky top-0 bg-[#0a0f1e] border-b border-white/8 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <p className="text-cyan-400 text-xs font-bold uppercase tracking-widest">Complaint Detail</p>
            <h2 className="text-white font-black text-lg mt-0.5">{c.aiCategory || 'Civic Issue'}</h2>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:border-white/30 transition-all">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">

          {/* Status progress bar */}
          <div>
            <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">Progress</p>
            <div className="flex items-center gap-0">
              {STEPS.map((step, i) => {
                const done    = currentStep >= i;
                const current = currentStep === i;
                return (
                  <div key={step} className="flex items-center flex-1">
                    <div className={`flex flex-col items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                        done
                          ? 'border-cyan-500 bg-cyan-500/20 text-cyan-400'
                          : 'border-white/10 bg-white/3 text-white/20'
                      } ${current ? 'ring-2 ring-cyan-500/30 ring-offset-1 ring-offset-[#0a0f1e]' : ''}`}>
                        {done ? '✓' : i + 1}
                      </div>
                      <p className={`text-xs mt-1 text-center ${done ? 'text-white/60' : 'text-white/20'}`}>{step}</p>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`h-0.5 flex-1 mb-5 ${done && currentStep > i ? 'bg-cyan-500/50' : 'bg-white/8'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Status + Severity badges */}
          <div className="flex flex-wrap gap-3">
            <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${status.bg}`}>
              {status.icon} {c.status}
            </span>
            <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${sev.badge}`}>
              {c.aiSeverity} Severity
            </span>
            {c.isEscalated && (
              <span className="px-3 py-1.5 rounded-full border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-bold">
                🚨 Escalated
              </span>
            )}
            {c.isDuplicate && (
              <span className="px-3 py-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-400 text-xs font-bold">
                🔗 Duplicate Report
              </span>
            )}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Department',   value: c.department },
              { label: 'Category',     value: c.aiCategory || '—' },
              { label: 'City',         value: c.city },
              { label: 'State',        value: c.state },
              { label: 'Filed On',     value: new Date(c.createdAt).toLocaleString('en-IN') },
              { label: 'SLA Deadline', value: c.slaDeadline ? new Date(c.slaDeadline).toLocaleString('en-IN') : '—' },
              { label: 'Assigned To',  value: c.assignedTo || 'Pending' },
              { label: 'Resolved At',  value: c.resolvedAt ? new Date(c.resolvedAt).toLocaleString('en-IN') : '—' },
            ].map((row) => (
              <div key={row.label} className="p-3 rounded-xl bg-white/3 border border-white/6">
                <p className="text-white/40 text-xs mb-1">{row.label}</p>
                <p className="text-white/90 text-sm font-medium">{row.value}</p>
              </div>
            ))}
          </div>

          {/* Address */}
          <div className="p-3 rounded-xl bg-white/3 border border-white/6">
            <p className="text-white/40 text-xs mb-1">📍 Address</p>
            <p className="text-white/90 text-sm">{c.address}</p>
            {c.location?.lat && (
              <p className="text-cyan-400/60 text-xs mt-1">
                GPS: {c.location.lat.toFixed(5)}, {c.location.lng.toFixed(5)}
              </p>
            )}
          </div>

          {/* Description */}
          {c.description && (
            <div className="p-3 rounded-xl bg-white/3 border border-white/6">
              <p className="text-white/40 text-xs mb-1">Description</p>
              <p className="text-white/80 text-sm leading-relaxed">{c.description}</p>
            </div>
          )}

          {/* AI Summary */}
          {c.aiSummary && (
            <div className="p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/15">
              <p className="text-cyan-400 text-xs font-bold mb-1">🤖 AI Summary</p>
              <p className="text-white/70 text-sm italic">"{c.aiSummary}"</p>
              {c.aiConfidence > 0 && (
                <p className="text-white/30 text-xs mt-1">Confidence: {Math.round(c.aiConfidence * 100)}%</p>
              )}
            </div>
          )}

          {/* Escalation reason */}
          {c.isEscalated && c.escalationReason && (
            <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/15">
              <p className="text-red-400 text-xs font-bold mb-1">🚨 Escalation Reason</p>
              <p className="text-white/60 text-sm">{c.escalationReason}</p>
            </div>
          )}

          {/* Image */}
          {c.imageUrl && (
            <div>
              <p className="text-white/40 text-xs font-bold uppercase tracking-wider mb-2">📸 Photo Evidence</p>
              <img src={c.imageUrl} alt="complaint evidence"
                className="w-full rounded-xl border border-white/10 object-cover max-h-64" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Main Dashboard ────────────────────────────────────────────
const DashboardPage = () => {
  const { API, user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await axios.get(`${API}/api/complaint/mine`);
        if (data.success) setComplaints(data.complaints);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetch();
  }, [API]);

  const counts = {
    total:      complaints.length,
    resolved:   complaints.filter((c) => c.status === 'Resolved').length,
    inProgress: complaints.filter((c) => ['In Progress', 'Assigned'].includes(c.status)).length,
    escalated:  complaints.filter((c) => c.status === 'Escalated').length,
  };

  const filtered = filterStatus
    ? complaints.filter((c) => c.status === filterStatus)
    : complaints;

  return (
    <>
      <div className="min-h-screen bg-[#060b18] text-white">
        {/* Subtle teal grid */}
        <div className="fixed inset-0 opacity-4 pointer-events-none"
          style={{ backgroundImage: 'linear-gradient(rgba(0,255,255,0.2) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,255,0.2) 1px,transparent 1px)', backgroundSize: '50px 50px' }} />

        <Navbar />

        <div className="relative max-w-5xl mx-auto px-4 py-10">

          {/* Header */}
          <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
            <div>
              <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-1">Citizen Dashboard</p>
              <h1 className="text-3xl font-black">My Complaints</h1>
              <p className="text-white/40 text-sm mt-1">
                Welcome back, <span className="text-white/70">{user?.fullName?.split(' ')[0]}</span>
              </p>
            </div>
            <Link to="/complaint"
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full font-bold text-sm hover:shadow-lg hover:shadow-cyan-500/30 transition-all">
              <span className="text-lg">📝</span> Report New Issue
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Filed',  value: counts.total,      color: 'from-cyan-500 to-blue-600',    filter: '' },
              { label: 'In Progress',  value: counts.inProgress, color: 'from-yellow-500 to-amber-600', filter: 'In Progress' },
              { label: 'Resolved',     value: counts.resolved,   color: 'from-green-500 to-emerald-600',filter: 'Resolved' },
              { label: 'Escalated',    value: counts.escalated,  color: 'from-red-500 to-rose-600',     filter: 'Escalated' },
            ].map((s) => (
              <div key={s.label}
                onClick={() => setFilterStatus(filterStatus === s.filter ? '' : s.filter)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  filterStatus === s.filter && s.filter !== ''
                    ? 'border-cyan-500/50 bg-cyan-500/5'
                    : 'border-white/8 bg-white/3 hover:border-white/15'
                }`}>
                <div className={`text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r ${s.color}`}>
                  {s.value}
                </div>
                <div className="text-white/40 text-xs mt-1 font-medium">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Filter indicator */}
          {filterStatus && (
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-white/50">Filtered by:</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
                {filterStatus}
              </span>
              <button onClick={() => setFilterStatus('')} className="text-white/30 text-xs hover:text-white/60 transition-colors">
                Clear ✕
              </button>
            </div>
          )}

          {/* Complaints list */}
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24 text-white/30">
              <div className="text-5xl mb-4">📭</div>
              <p className="text-lg font-semibold">
                {filterStatus ? `No ${filterStatus} complaints` : 'No complaints filed yet'}
              </p>
              {!filterStatus && (
                <Link to="/complaint" className="text-cyan-400 text-sm mt-2 inline-block hover:underline">
                  Report your first issue →
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((c) => {
                const sev    = SEVERITY_CONFIG[c.aiSeverity] || SEVERITY_CONFIG.Medium;
                const status = STATUS_CONFIG[c.status]       || STATUS_CONFIG.New;
                const slaBreached = c.slaDeadline && new Date(c.slaDeadline) < new Date() && !['Resolved','Closed'].includes(c.status);

                return (
                  <div key={c._id}
                    onClick={() => setSelected(c)}
                    className="group p-5 rounded-2xl border border-white/8 bg-white/2 hover:border-cyan-500/40 hover:bg-cyan-500/3 transition-all cursor-pointer">

                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-start gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5 ${sev.dot}`} />
                        <div>
                          <p className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                            {c.aiCategory || 'Civic Issue'}
                          </p>
                          <p className="text-white/40 text-xs mt-0.5">{c.address}, {c.city}</p>
                          <p className="text-white/30 text-xs mt-1">{c.department}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {slaBreached && (
                          <span className="text-xs text-red-400 font-semibold">⚠️ SLA Breached</span>
                        )}
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${status.bg}`}>
                          {status.icon} {c.status}
                        </span>
                        <span className="text-white/20 text-xs">
                          {new Date(c.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
                        </span>
                      </div>
                    </div>

                    {/* AI summary preview */}
                    {c.aiSummary && (
                      <p className="text-white/30 text-xs mt-2 ml-5.5 italic truncate">
                        🤖 "{c.aiSummary}"
                      </p>
                    )}

                    <p className="text-cyan-400/40 text-xs mt-2 ml-5 group-hover:text-cyan-400/70 transition-colors">
                      Click to view full details →
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <DetailModal complaint={selected} onClose={() => setSelected(null)} />
    </>
  );
};

export default DashboardPage;