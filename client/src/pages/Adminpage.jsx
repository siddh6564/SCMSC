import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// ── Constants ─────────────────────────────────────────────────
const STATUS_STYLES = {
  New:              'text-blue-400 bg-blue-500/10 border-blue-500/30',
  Assigned:         'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'In Progress':    'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  'Proof Submitted':'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  Escalated:        'text-red-400 bg-red-500/10 border-red-500/30',
  Resolved:         'text-green-400 bg-green-500/10 border-green-500/30',
  Closed:           'text-white/30 bg-white/5 border-white/10',
};

const SEVERITY_COLORS = {
  Critical:{ text:'text-red-400',    hex:'#ef4444', radius:18 },
  High:    { text:'text-orange-400', hex:'#f97316', radius:14 },
  Medium:  { text:'text-yellow-400', hex:'#eab308', radius:10 },
  Low:     { text:'text-green-400',  hex:'#22c55e', radius:7  },
};

const DEPT_COLORS = {
  'Water & Sanitation':    '#06b6d4',
  'Electricity & Power':   '#f59e0b',
  'Roads & Transport':     '#f97316',
  'Waste Management':      '#22c55e',
  'Police & Safety':       '#ef4444',
  'Forestry & Parks':      '#10b981',
  'Health & Medical':      '#a78bfa',
  'General Administration':'#6b7280',
};

const DEPARTMENTS = Object.keys(DEPT_COLORS);

// ── Map helper ────────────────────────────────────────────────
const MapAutoCenter = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    const lats = points.map(p => p.location.lat);
    const lngs = points.map(p => p.location.lng);
    map.setView([(Math.min(...lats)+Math.max(...lats))/2,(Math.min(...lngs)+Math.max(...lngs))/2], 13);
  }, [points]);
  return null;
};

// ── Complaint Detail Modal ────────────────────────────────────
const DetailModal = ({ complaint: c, handlers, onClose, onStatusChange }) => {
  const { API } = useAuth();
  const [status, setStatus]     = useState('');
  const [handlerId, setHandlerId] = useState('');
  const [saving, setSaving]     = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [tab, setTab]           = useState('info'); // info | proof | assign

  useEffect(() => {
    if (c) { setStatus(c.status); setHandlerId(c.assignedHandler?._id || ''); }
  }, [c]);

  if (!c) return null;

  const sev = SEVERITY_COLORS[c.aiSeverity] || SEVERITY_COLORS.Medium;

  const handleSaveStatus = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/api/complaint/${c._id}/status`, { status });
      onStatusChange(c._id, status);
      onClose();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleManualAssign = async () => {
    if (!handlerId) return;
    setAssigning(true);
    try {
      const { data } = await axios.put(`${API}/api/complaint/${c._id}/assign`, { handlerId });
      if (data.success) { onStatusChange(c._id, 'Assigned'); onClose(); }
    } catch (err) { console.error(err); }
    finally { setAssigning(false); }
  };

  const availableHandlers = handlers.filter(h => h.isApproved && h.isActive && h.department === c.department);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0a0f1e] rounded-2xl border border-white/10 shadow-2xl"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="sticky top-0 bg-[#0a0f1e] border-b border-white/8 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Admin — Complaint Detail</p>
            <h2 className="text-white font-black text-lg mt-0.5">{c.aiCategory || 'Civic Issue'}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all">✕</button>
        </div>

        {/* Sub-tabs */}
        <div className="flex border-b border-white/8 px-6">
          {[
            { id:'info',   label:'📋 Info' },
            { id:'proof',  label:`✅ Proof${c.proof?.submittedAt ? ' ●' : ''}` },
            { id:'assign', label:'👤 Assign' },
            { id:'status', label:'🔄 Status' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 -mb-px ${
                tab === t.id ? 'text-orange-400 border-orange-400' : 'text-white/40 border-transparent hover:text-white/60'
              }`}>{t.label}</button>
          ))}
        </div>

        <div className="p-6 space-y-4">

          {/* ── INFO TAB ── */}
          {tab === 'info' && (
            <>
              {/* Citizen */}
              <div className="p-4 rounded-xl bg-white/3 border border-white/6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {c.user?.fullName?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-semibold text-sm">{c.user?.fullName || '—'}</p>
                  <p className="text-white/40 text-xs">{c.user?.email || '—'}</p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${STATUS_STYLES[c.status]}`}>{c.status}</span>
              </div>

              {/* Handler */}
              {c.assignedHandler && (
                <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/15 flex items-center gap-3">
                  <div className="text-xl">👤</div>
                  <div>
                    <p className="text-purple-300 text-xs font-bold mb-0.5">Assigned Handler</p>
                    <p className="text-white font-semibold text-sm">{c.assignedHandler.name}</p>
                    <p className="text-white/40 text-xs">{c.assignedHandler.email} · {c.assignedHandler.department}</p>
                  </div>
                </div>
              )}

              {/* Severity + dept */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                  <p className="text-white/40 text-xs mb-1">Severity</p>
                  <p className={`font-black text-xl ${sev.text}`}>{c.aiSeverity}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                  <p className="text-white/40 text-xs mb-1">Department</p>
                  <p className="text-white font-semibold text-sm">{c.department}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label:'City',        value: c.city },
                  { label:'State',       value: c.state },
                  { label:'Filed On',    value: new Date(c.createdAt).toLocaleString('en-IN') },
                  { label:'SLA Deadline',value: c.slaDeadline ? new Date(c.slaDeadline).toLocaleString('en-IN') : '—' },
                  { label:'Assigned At', value: c.assignedAt ? new Date(c.assignedAt).toLocaleString('en-IN') : 'Not assigned' },
                  { label:'Language',    value: c.originalLanguage?.toUpperCase() || 'EN' },
                ].map(row => (
                  <div key={row.label} className="p-3 rounded-xl bg-white/3 border border-white/6">
                    <p className="text-white/40 text-xs mb-0.5">{row.label}</p>
                    <p className="text-white/90 text-sm font-medium">{row.value}</p>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                <p className="text-white/40 text-xs mb-1">📍 Address</p>
                <p className="text-white/90 text-sm">{c.address}</p>
                {c.location?.lat && <p className="text-cyan-400/60 text-xs mt-1">GPS: {c.location.lat.toFixed(5)}, {c.location.lng.toFixed(5)}</p>}
              </div>

              {c.description && (
                <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                  <p className="text-white/40 text-xs mb-1">Citizen Description</p>
                  <p className="text-white/80 text-sm leading-relaxed">{c.description}</p>
                </div>
              )}

              {c.aiSummary && (
                <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/15">
                  <p className="text-cyan-400 text-xs font-bold mb-1.5">🤖 AI Analysis</p>
                  <p className="text-white/70 text-sm italic mb-2">"{c.aiSummary}"</p>
                  <div className="flex gap-3 text-xs text-white/30">
                    <span>Category: <span className="text-white/50">{c.aiCategory}</span></span>
                    {c.aiConfidence > 0 && <span>Confidence: <span className="text-white/50">{Math.round(c.aiConfidence*100)}%</span></span>}
                  </div>
                </div>
              )}

              {c.isEscalated && (
                <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/15">
                  <p className="text-red-400 text-xs font-bold mb-1">🚨 Escalation</p>
                  <p className="text-white/60 text-sm">{c.escalationReason}</p>
                </div>
              )}

              {c.imageUrl && (
                <div>
                  <p className="text-white/40 text-xs font-bold uppercase tracking-wider mb-2">📸 Citizen Photo</p>
                  <img src={c.imageUrl} alt="evidence" className="w-full rounded-xl border border-white/10 object-cover max-h-56" />
                </div>
              )}
            </>
          )}

          {/* ── PROOF TAB ── */}
          {tab === 'proof' && (
            <>
              {c.proof?.submittedAt ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-green-500/8 border border-green-500/20">
                    <p className="text-green-400 text-xs font-bold uppercase tracking-wider mb-1">✅ Proof Submitted</p>
                    <p className="text-white/40 text-xs">{new Date(c.proof.submittedAt).toLocaleString('en-IN')}</p>
                  </div>

                  {c.proof.note && (
                    <div className="p-4 rounded-xl bg-white/3 border border-white/6">
                      <p className="text-white/40 text-xs mb-2">Handler's Note</p>
                      <p className="text-white/80 text-sm leading-relaxed">"{c.proof.note}"</p>
                    </div>
                  )}

                  {c.proof.photoUrl && (
                    <div>
                      <p className="text-white/40 text-xs font-bold uppercase tracking-wider mb-2">📸 Proof Photo</p>
                      <img src={c.proof.photoUrl} alt="proof" className="w-full rounded-xl border border-white/10 object-cover max-h-64" />
                    </div>
                  )}

                  {/* Proof GPS Location */}
                  {c.proof?.location?.lat && (
                    <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/15">
                      <p className="text-green-400 text-xs font-bold mb-2">📍 Handler's Submitted Location</p>
                      <div className="grid grid-cols-3 gap-2 text-center mb-3">
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <p className="text-white/30 text-xs">Latitude</p>
                          <p className="text-green-400 text-xs font-bold mt-0.5">{c.proof.location.lat.toFixed(6)}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <p className="text-white/30 text-xs">Longitude</p>
                          <p className="text-green-400 text-xs font-bold mt-0.5">{c.proof.location.lng.toFixed(6)}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-white/3 border border-white/6">
                          <p className="text-white/30 text-xs">Accuracy</p>
                          <p className="text-green-400 text-xs font-bold mt-0.5">
                            {c.proof.location.accuracy ? `±${c.proof.location.accuracy}m` : '—'}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`https://www.google.com/maps?q=${c.proof.location.lat},${c.proof.location.lng}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                        <span>🗺️</span> View on Google Maps →
                      </a>
                    </div>
                  )}

                  {/* AI Verification Result */}
                  {c.proof?.aiVerification?.checkedAt ? (
                    <div className={`p-4 rounded-xl border ${
                      c.proof.aiVerification.verified
                        ? 'bg-green-500/8 border-green-500/20'
                        : c.proof.aiVerification.verified === false
                        ? 'bg-red-500/8 border-red-500/20'
                        : 'bg-yellow-500/8 border-yellow-500/20'
                    }`}>
                      <p className={`text-xs font-bold mb-1 ${
                        c.proof.aiVerification.verified ? 'text-green-400'
                        : c.proof.aiVerification.verified === false ? 'text-red-400'
                        : 'text-yellow-400'
                      }`}>
                        {c.proof.aiVerification.verified === true  && '🤖 AI Verified — Auto-Resolved'}
                        {c.proof.aiVerification.verified === false && '🤖 AI Rejected — Re-assigned to Handler'}
                        {c.proof.aiVerification.verified === null  && '🤖 AI Could Not Verify — Manual Review Needed'}
                      </p>
                      <p className="text-white/60 text-sm">{c.proof.aiVerification.reason}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-white/30">
                        <span>Confidence: {Math.round((c.proof.aiVerification.confidence || 0) * 100)}%</span>
                        <span>Checked: {new Date(c.proof.aiVerification.checkedAt).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
                      ⏳ AI verification in progress... or review manually in the Status tab.
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-16 text-white/30">
                  <div className="text-5xl mb-4">⏳</div>
                  <p className="font-semibold">No proof submitted yet</p>
                  <p className="text-xs mt-2">The handler will submit proof via their email link.</p>
                </div>
              )}
            </>
          )}

          {/* ── ASSIGN TAB ── */}
          {tab === 'assign' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-white/3 border border-white/6">
                <p className="text-white/40 text-xs mb-1">Department</p>
                <p className="text-white font-semibold">{c.department}</p>
              </div>

              {c.assignedHandler && (
                <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20">
                  <p className="text-purple-400 text-xs font-bold mb-1">Currently Assigned To</p>
                  <p className="text-white font-semibold">{c.assignedHandler.name}</p>
                  <p className="text-white/40 text-xs">{c.assignedHandler.email}</p>
                </div>
              )}

              <div>
                <label className="text-xs text-white/40 font-semibold uppercase tracking-wider block mb-2">
                  Select Handler ({availableHandlers.length} available in {c.department})
                </label>
                {availableHandlers.length === 0 ? (
                  <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-red-400 text-sm">
                    No approved handlers available for this department. Add handlers in the Handlers tab.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {availableHandlers.map(h => (
                      <div key={h._id}
                        onClick={() => setHandlerId(h._id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          handlerId === h._id
                            ? 'border-orange-500/50 bg-orange-500/10'
                            : 'border-white/8 bg-white/2 hover:border-white/20'
                        }`}>
                        <div>
                          <p className="text-white font-semibold text-sm">{h.name}</p>
                          <p className="text-white/40 text-xs">{h.email} · {h.area || h.city || 'No area set'}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-white/30">{h.activeComplaints} active</p>
                          <p className="text-xs text-green-400">{h.totalResolved} resolved</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={handleManualAssign} disabled={assigning || !handlerId || handlerId === c.assignedHandler?._id}
                className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl font-bold text-sm hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2">
                {assigning
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Assigning...</>
                  : '👤 Assign & Send Email'}
              </button>
              <p className="text-white/20 text-xs text-center">Handler will receive an email with complaint details and a proof submission link.</p>
            </div>
          )}

          {/* ── STATUS TAB ── */}
          {tab === 'status' && (
            <div className="space-y-4">
              {c.proof?.submittedAt && (
                <div className="p-3 rounded-xl bg-green-500/8 border border-green-500/20 text-green-400 text-sm font-medium">
                  ✅ Proof has been submitted — you can now mark as Resolved.
                </div>
              )}
              <div>
                <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">Update Status</p>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(STATUS_STYLES).map(s => (
                    <button key={s} onClick={() => setStatus(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        status === s ? STATUS_STYLES[s] + ' scale-105' : 'border-white/10 text-white/30 hover:border-white/30 hover:text-white/60'
                      }`}>{s}</button>
                  ))}
                </div>
              </div>
              <button onClick={handleSaveStatus} disabled={saving || status === c.status}
                className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl font-bold text-sm hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2">
                {saving
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</>
                  : status === c.status ? 'No changes' : `Save → ${status}`}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

// ── Admin Page ────────────────────────────────────────────────
const AdminPage = () => {
  const { API } = useAuth();

  const [stats, setStats]           = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [handlers, setHandlers]     = useState([]);
  const [heatmapData, setHeatmapData] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [filters, setFilters]       = useState({ department:'', status:'', severity:'', city:'' });
  const [pagination, setPagination] = useState({ page:1, pages:1, total:0 });
  const [activeTab, setActiveTab]   = useState('overview');
  const [selected, setSelected]     = useState(null);
  const [mapDept, setMapDept]       = useState('');
  const [mapMode, setMapMode]       = useState('severity');

  // Handler form state
  const [handlerForm, setHandlerForm] = useState({ name:'', email:'', phone:'', department:'', area:'', city:'' });
  const [handlerMsg, setHandlerMsg]   = useState('');
  const [addingHandler, setAddingHandler] = useState(false);

  const fetchAll = async () => {
    try {
      const [sRes, hRes, hdRes] = await Promise.all([
        axios.get(`${API}/api/complaint/stats`),
        axios.get(`${API}/api/complaint/heatmap`),
        axios.get(`${API}/api/handler`),
      ]);
      if (sRes.data.success)  setStats(sRes.data.stats);
      if (hRes.data.success)  setHeatmapData(hRes.data.heatmap);
      if (hdRes.data.success) setHandlers(hdRes.data.handlers);
    } catch (err) { console.error(err); }
  };

  const fetchComplaints = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...filters, page, limit:15 });
      const { data } = await axios.get(`${API}/api/complaint/all?${params}`);
      if (data.success) { setComplaints(data.complaints); setPagination(data.pagination); }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); fetchComplaints(); }, []);
  useEffect(() => { fetchComplaints(1); }, [filters]);

  // Fetch a single fresh complaint before opening modal
  // Ensures proof.location and all recent fields are up to date
  const fetchAndSelect = async (complaintId) => {
    try {
      const { data } = await axios.get(`${API}/api/complaint/${complaintId}`);
      if (data.success) setSelected(data.complaint);
      else setSelected(complaints.find(c => c._id === complaintId));
    } catch {
      setSelected(complaints.find(c => c._id === complaintId));
    }
  };

  const handleStatusChange = (id, newStatus) => {
    setComplaints(prev => prev.map(c => c._id === id ? { ...c, status: newStatus } : c));
    fetchAll();
  };

  const addHandler = async () => {
    if (!handlerForm.name || !handlerForm.email || !handlerForm.department) {
      setHandlerMsg('Name, email and department are required.'); return;
    }
    setAddingHandler(true);
    try {
      const { data } = await axios.post(`${API}/api/handler`, handlerForm);
      if (data.success) {
        setHandlerMsg('✅ Handler added successfully!');
        setHandlerForm({ name:'', email:'', phone:'', department:'', area:'', city:'' });
        fetchAll();
      } else setHandlerMsg(`❌ ${data.message}`);
    } catch { setHandlerMsg('❌ Server error.'); }
    finally { setAddingHandler(false); }
  };

  const approveHandler = async (id) => {
    await axios.put(`${API}/api/handler/${id}`, { isApproved: true });
    fetchAll();
  };

  const deleteHandler = async (id) => {
    await axios.delete(`${API}/api/handler/${id}`);
    fetchAll();
  };

  const getCount = (arr, key) => arr?.find(x => x._id === key)?.count || 0;
  const mapPoints = heatmapData.filter(d => d.location?.lat && d.location?.lng && (!mapDept || d.department === mapDept));

  const TABS = [
    { id:'overview',   label:'📊 Overview' },
    { id:'complaints', label:'📋 Complaints' },
    { id:'handlers',   label:`👤 Handlers (${handlers.length})` },
    { id:'heatmap',    label:'🗺️ Heatmap' },
  ];

  return (
    <>
      <div className="min-h-screen bg-[#060b18] text-white">
        <div className="fixed inset-0 opacity-3 pointer-events-none"
          style={{ backgroundImage:'linear-gradient(rgba(255,100,0,0.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,100,0,0.1) 1px,transparent 1px)', backgroundSize:'60px 60px' }} />

        <Navbar />

        <div className="relative max-w-7xl mx-auto px-4 py-8">
          <div className="mb-8">
            <p className="text-orange-400 text-xs font-bold tracking-widest uppercase mb-1">City Admin</p>
            <h1 className="text-3xl font-black">City Pulse Dashboard</h1>
            <p className="text-white/40 text-sm mt-1">Real-time oversight of all civic complaints & handlers</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-8 border-b border-white/8 overflow-x-auto">
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg transition-all -mb-px border-b-2 whitespace-nowrap ${
                  activeTab === tab.id ? 'text-orange-400 border-orange-400' : 'text-white/40 border-transparent hover:text-white/70'
                }`}>{tab.label}</button>
            ))}
          </div>

          {/* ── OVERVIEW ─────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label:'Total Complaints', value:stats?.total||0,                        color:'from-cyan-500 to-blue-600',    icon:'📋' },
                  { label:'Escalated',        value:stats?.escalated||0,                    color:'from-red-500 to-rose-600',     icon:'🚨' },
                  { label:'Resolved',         value:getCount(stats?.byStatus,'Resolved'),   color:'from-green-500 to-emerald-600',icon:'✅' },
                  { label:'Proof Pending',    value:getCount(stats?.byStatus,'Proof Submitted'),color:'from-cyan-500 to-teal-600',icon:'📸' },
                ].map(k => (
                  <div key={k.label} className="p-5 rounded-2xl border border-white/8 bg-white/3">
                    <div className="text-2xl mb-2">{k.icon}</div>
                    <div className={`text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r ${k.color}`}>{k.value}</div>
                    <div className="text-white/40 text-xs mt-1 font-medium">{k.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl border border-white/8 bg-white/2">
                  <p className="text-xs text-white/40 font-bold uppercase tracking-widest mb-4">By Department</p>
                  <div className="space-y-3">
                    {(stats?.byDepartment||[]).sort((a,b)=>b.count-a.count).map(d => {
                      const pct = stats?.total ? Math.round((d.count/stats.total)*100) : 0;
                      return (
                        <div key={d._id}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-white/70">{d._id}</span>
                            <span className="text-white/40">{d.count} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width:`${pct}%`, backgroundColor:DEPT_COLORS[d._id]||'#6b7280' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 rounded-2xl border border-white/8 bg-white/2">
                  <p className="text-xs text-white/40 font-bold uppercase tracking-widest mb-4">By Severity</p>
                  <div className="space-y-3">
                    {['Critical','High','Medium','Low'].map(sev => {
                      const count = getCount(stats?.bySeverity, sev);
                      const pct   = stats?.total ? Math.round((count/stats.total)*100) : 0;
                      const bars  = { Critical:'bg-red-500',High:'bg-orange-500',Medium:'bg-yellow-500',Low:'bg-green-500' };
                      return (
                        <div key={sev}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className={SEVERITY_COLORS[sev]?.text}>{sev}</span>
                            <span className="text-white/40">{count} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-700 ${bars[sev]}`} style={{ width:`${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-white/8 bg-white/2">
                <p className="text-xs text-white/40 font-bold uppercase tracking-widest mb-4">Status Pipeline</p>
                <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
                  {Object.keys(STATUS_STYLES).map(s => (
                    <div key={s} className={`p-3 rounded-xl border text-center ${STATUS_STYLES[s]}`}>
                      <div className="text-xl font-black">{getCount(stats?.byStatus, s)}</div>
                      <div className="text-xs mt-0.5 opacity-70 leading-tight">{s}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── COMPLAINTS ───────────────────────────────────── */}
          {activeTab === 'complaints' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { key:'department',placeholder:'All Departments',options:DEPARTMENTS },
                  { key:'status',    placeholder:'All Statuses',   options:Object.keys(STATUS_STYLES) },
                  { key:'severity',  placeholder:'All Severities', options:['Critical','High','Medium','Low'] },
                ].map(f => (
                  <select key={f.key} value={filters[f.key]}
                    onChange={e => setFilters(p => ({ ...p, [f.key]:e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/60 transition-all">
                    <option value="">{f.placeholder}</option>
                    {f.options.map(o => <option key={o} value={o} className="bg-[#0a0f1e]">{o}</option>)}
                  </select>
                ))}
                <input placeholder="Filter by city..." value={filters.city}
                  onChange={e => setFilters(p => ({ ...p, city:e.target.value }))}
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-orange-500/60 transition-all" />
              </div>

              <p className="text-white/30 text-xs">{pagination.total} complaints — click any row for full details</p>

              {loading ? (
                <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" /></div>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-2xl border border-white/8">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/8 bg-white/3">
                          {['Citizen','Issue','Dept','City','Sev','Handler','Status','SLA'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-white/40 uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {complaints.map(c => {
                          const slaBreached = c.slaDeadline && new Date(c.slaDeadline)<new Date() && !['Resolved','Closed'].includes(c.status);
                          const hasProof    = !!c.proof?.submittedAt;
                          return (
                            <tr key={c._id} onClick={() => setSelected(c)}
                              className={`hover:bg-orange-500/5 transition-colors cursor-pointer ${c.isEscalated?'border-l-2 border-red-500/50':''} ${hasProof?'border-l-2 border-cyan-500/50':''}`}>
                              <td className="px-4 py-3 text-white/70 whitespace-nowrap">{c.user?.fullName||'—'}</td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-white/90 whitespace-nowrap">{c.aiCategory||'General'}</p>
                                <p className="text-white/30 text-xs truncate max-w-[130px]">{c.address}</p>
                              </td>
                              <td className="px-4 py-3 text-white/50 text-xs whitespace-nowrap">{c.department?.split(' ')[0]}</td>
                              <td className="px-4 py-3 text-white/60 whitespace-nowrap">{c.city}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`text-xs font-bold ${SEVERITY_COLORS[c.aiSeverity]?.text||'text-white'}`}>{c.aiSeverity}</span>
                              </td>
                              <td className="px-4 py-3 text-white/50 text-xs whitespace-nowrap">
                                {c.assignedHandler?.name || <span className="text-white/20">Unassigned</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${STATUS_STYLES[c.status]||''}`}>{c.status}</span>
                                {hasProof && <span className="ml-1 text-xs" title="Proof submitted">📸</span>}
                                {c.isEscalated && <span className="ml-1 text-xs">🚨</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {c.slaDeadline ? (
                                  <span className={`text-xs ${slaBreached?'text-red-400 font-semibold':'text-white/40'}`}>
                                    {slaBreached?'⚠️ Breached':new Date(c.slaDeadline).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}
                                  </span>
                                ):'—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {complaints.length===0 && (
                      <div className="text-center py-16 text-white/30"><div className="text-4xl mb-3">🔍</div><p>No complaints match your filters</p></div>
                    )}
                  </div>
                  {pagination.pages>1 && (
                    <div className="flex items-center justify-center gap-2 pt-2">
                      {Array.from({length:pagination.pages},(_,i)=>i+1).map(p => (
                        <button key={p} onClick={()=>fetchComplaints(p)}
                          className={`w-8 h-8 rounded-lg text-sm font-semibold transition-all ${p===pagination.page?'bg-gradient-to-r from-orange-500 to-red-600 text-white':'bg-white/5 text-white/40 hover:bg-white/10'}`}>{p}</button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── HANDLERS ─────────────────────────────────────── */}
          {activeTab === 'handlers' && (
            <div className="space-y-6">
              {/* Add handler form */}
              <div className="p-5 rounded-2xl border border-white/8 bg-white/2">
                <p className="text-xs text-white/40 font-bold uppercase tracking-widest mb-4">➕ Add New Handler</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { key:'name',  placeholder:'Full Name *',  type:'text'  },
                    { key:'email', placeholder:'Email *',       type:'email' },
                    { key:'phone', placeholder:'Phone',         type:'text'  },
                    { key:'area',  placeholder:'Area / Zone',   type:'text'  },
                    { key:'city',  placeholder:'City',          type:'text'  },
                  ].map(f => (
                    <input key={f.key} type={f.type} placeholder={f.placeholder}
                      value={handlerForm[f.key]}
                      onChange={e => setHandlerForm(p => ({ ...p, [f.key]:e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-orange-500/60 transition-all" />
                  ))}
                  <select value={handlerForm.department}
                    onChange={e => setHandlerForm(p => ({ ...p, department:e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/60 transition-all">
                    <option value="">Select Department *</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d} className="bg-[#0a0f1e]">{d}</option>)}
                  </select>
                </div>
                {handlerMsg && (
                  <p className={`text-sm mt-3 ${handlerMsg.includes('✅')?'text-green-400':'text-red-400'}`}>{handlerMsg}</p>
                )}
                <button onClick={addHandler} disabled={addingHandler}
                  className="mt-3 px-6 py-2.5 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl font-bold text-sm hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-2">
                  {addingHandler?<><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Adding...</>:'➕ Add Handler'}
                </button>
              </div>

              {/* Pending approvals */}
              {handlers.filter(h=>!h.isApproved).length > 0 && (
                <div className="p-5 rounded-2xl border border-yellow-500/20 bg-yellow-500/5">
                  <p className="text-xs text-yellow-400 font-bold uppercase tracking-widest mb-3">⏳ Pending Approval ({handlers.filter(h=>!h.isApproved).length})</p>
                  <div className="space-y-2">
                    {handlers.filter(h=>!h.isApproved).map(h => (
                      <div key={h._id} className="flex items-center justify-between p-3 rounded-xl bg-white/3 border border-white/6 flex-wrap gap-2">
                        <div>
                          <p className="text-white font-semibold text-sm">{h.name}</p>
                          <p className="text-white/40 text-xs">{h.email} · {h.department}</p>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={()=>approveHandler(h._id)}
                            className="px-3 py-1 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 text-xs font-bold hover:bg-green-500/30 transition-all">
                            ✅ Approve
                          </button>
                          <button onClick={()=>deleteHandler(h._id)}
                            className="px-3 py-1 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold hover:bg-red-500/30 transition-all">
                            ✕ Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* All approved handlers */}
              <div>
                <p className="text-xs text-white/40 font-bold uppercase tracking-widest mb-3">Active Handlers ({handlers.filter(h=>h.isApproved).length})</p>
                <div className="overflow-x-auto rounded-2xl border border-white/8">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/8 bg-white/3">
                        {['Name','Email','Department','Area','Active','Resolved','Status','Action'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-bold text-white/40 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {handlers.filter(h=>h.isApproved).map(h => (
                        <tr key={h._id} className="hover:bg-white/2 transition-colors">
                          <td className="px-4 py-3 text-white/90 font-medium whitespace-nowrap">{h.name}</td>
                          <td className="px-4 py-3 text-white/60 text-xs whitespace-nowrap">{h.email}</td>
                          <td className="px-4 py-3 text-white/60 text-xs whitespace-nowrap">{h.department}</td>
                          <td className="px-4 py-3 text-white/50 text-xs">{h.area||h.city||'—'}</td>
                          <td className="px-4 py-3 text-yellow-400 font-bold text-center">{h.activeComplaints}</td>
                          <td className="px-4 py-3 text-green-400 font-bold text-center">{h.totalResolved}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${h.isActive?'text-green-400 bg-green-500/10 border-green-500/30':'text-white/30 bg-white/5 border-white/10'}`}>
                              {h.isActive?'Active':'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex gap-2">
                              <button onClick={()=>axios.put(`${API}/api/handler/${h._id}`,{isActive:!h.isActive}).then(fetchAll)}
                                className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-white/50 text-xs hover:border-white/30 hover:text-white transition-all">
                                {h.isActive?'Disable':'Enable'}
                              </button>
                              <button onClick={()=>deleteHandler(h._id)}
                                className="px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs hover:bg-red-500/20 transition-all">
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {handlers.filter(h=>h.isApproved).length===0 && (
                    <div className="text-center py-12 text-white/30"><div className="text-3xl mb-2">👤</div><p>No handlers added yet</p></div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── HEATMAP ──────────────────────────────────────── */}
          {activeTab === 'heatmap' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">City Pulse Heatmap</h2>
                  <p className="text-white/40 text-xs mt-0.5">{mapPoints.length} geo-tagged complaints visible</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <div className="flex rounded-xl bg-white/5 border border-white/10 p-1">
                    {['severity','department'].map(m => (
                      <button key={m} onClick={()=>setMapMode(m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${mapMode===m?'bg-orange-500/30 text-orange-400':'text-white/40 hover:text-white/70'}`}>{m}</button>
                    ))}
                  </div>
                  <select value={mapDept} onChange={e=>setMapDept(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500/60">
                    <option value="" className="bg-[#0a0f1e]">All Departments</option>
                    {DEPARTMENTS.map(d=><option key={d} value={d} className="bg-[#0a0f1e]">{d}</option>)}
                  </select>
                </div>
              </div>

              {mapPoints.length===0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/2 flex flex-col items-center justify-center text-white/30 py-24">
                  <div className="text-5xl mb-4">📍</div>
                  <p className="font-semibold">No geo-tagged complaints yet</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 overflow-hidden" style={{height:'520px'}}>
                  <MapContainer center={[20.5937,78.9629]} zoom={5} style={{height:'100%',width:'100%',background:'#0a0f1e'}}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
                    <MapAutoCenter points={mapPoints} />
                    {mapPoints.map((d,i) => {
                      const color  = mapMode==='severity'?(SEVERITY_COLORS[d.aiSeverity]?.hex||'#6b7280'):(DEPT_COLORS[d.department]||'#6b7280');
                      const radius = mapMode==='severity'?(SEVERITY_COLORS[d.aiSeverity]?.radius||8):10;
                      return (
                        <CircleMarker key={i} center={[d.location.lat,d.location.lng]} radius={radius}
                          pathOptions={{color,fillColor:color,fillOpacity:0.75,weight:1.5}}>
                          <Popup>
                            <div style={{background:'#0a0f1e',color:'#fff',padding:'8px',borderRadius:'8px',minWidth:'160px',fontSize:'12px'}}>
                              <p style={{fontWeight:'bold',marginBottom:'4px',color}}>{d.department}</p>
                              <p style={{color:'rgba(255,255,255,0.6)'}}>Severity: <strong style={{color:SEVERITY_COLORS[d.aiSeverity]?.hex}}>{d.aiSeverity}</strong></p>
                              <p style={{color:'rgba(255,255,255,0.6)'}}>City: {d.city}</p>
                            </div>
                          </Popup>
                        </CircleMarker>
                      );
                    })}
                  </MapContainer>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <DetailModal complaint={selected} handlers={handlers} onClose={()=>setSelected(null)} onStatusChange={handleStatusChange} />
    </>
  );
};

export default AdminPage;