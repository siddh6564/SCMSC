import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';

const features = [
  { icon: '📍', title: 'Geospatial Tracking',  desc: 'GPS-tagged complaints pinpointed on live city maps for instant field dispatch.' },
  { icon: '🤖', title: 'AI Auto-Routing',       desc: 'Gemini AI reads your complaint and routes it to the correct department in seconds.' },
  { icon: '📸', title: 'Visual Evidence',        desc: 'Upload photos — AI analyzes severity and validates the issue automatically.' },
  { icon: '⚖️', title: 'SLA Escalation',         desc: 'Unresolved critical issues auto-escalate to the City Commissioner after deadline.' },
  { icon: '🔗', title: 'Duplicate Detection',    desc: '50 people report the same leak? AI clusters them into one clean work order.' },
  { icon: '🌍', title: 'Multilingual NLP',       desc: 'Submit complaints in Hindi, Marathi, Tamil or English — AI understands all.' },
];

const departments = [
  { name: 'Water & Sanitation',  color: 'from-blue-500 to-cyan-400',    icon: '💧' },
  { name: 'Roads & Transport',   color: 'from-orange-500 to-yellow-400', icon: '🛣️' },
  { name: 'Electricity & Power', color: 'from-yellow-400 to-amber-500',  icon: '⚡' },
  { name: 'Waste Management',    color: 'from-green-500 to-emerald-400', icon: '♻️' },
  { name: 'Police & Safety',     color: 'from-red-500 to-rose-400',      icon: '🚔' },
  { name: 'Forestry & Parks',    color: 'from-teal-500 to-green-400',    icon: '🌳' },
  { name: 'Health & Medical',    color: 'from-pink-500 to-rose-400',     icon: '🏥' },
  { name: 'General Admin',       color: 'from-slate-500 to-gray-400',    icon: '🏛️' },
];

const stats = [
  { value: '2.4M+', label: 'Complaints Resolved' },
  { value: '98%',   label: 'AI Routing Accuracy' },
  { value: '4hr',   label: 'Critical SLA Response' },
  { value: '12',    label: 'Departments Connected' },
];

const howItWorks = [
  { step: '01', title: 'Citizen Reports',     desc: 'Submit a complaint with photo, GPS location and description in any language.', color: 'text-cyan-400' },
  { step: '02', title: 'AI Routes Instantly', desc: 'Gemini AI analyzes the complaint, assigns department, severity and SLA deadline.', color: 'text-blue-400' },
  { step: '03', title: 'Handler Assigned',    desc: 'Best available field officer gets notified by email with full complaint details.', color: 'text-purple-400' },
  { step: '04', title: 'Proof & Resolution',  desc: 'Handler submits photo proof + GPS location. Admin reviews and marks resolved.', color: 'text-green-400' },
];

const portals = [
  {
    icon: '👤', title: 'Citizen Portal',
    desc: 'Report civic issues, track status, view AI analysis of your complaints.',
    color: 'from-cyan-500 to-blue-600', shadow: 'shadow-cyan-500/20',
    border: 'border-cyan-500/20', link: '/login', label: 'Login as Citizen',
  },
  {
    icon: '👷', title: 'Field Officer Portal',
    desc: 'View assigned tasks, submit proof of work, track your performance score.',
    color: 'from-purple-500 to-blue-600', shadow: 'shadow-purple-500/20',
    border: 'border-purple-500/20', link: '/handler-login', label: 'Handler Login',
  },
  {
    icon: '🏛️', title: 'Admin Dashboard',
    desc: 'Full city oversight — complaints, heatmap, handler management, SLA tracking.',
    color: 'from-orange-500 to-red-600', shadow: 'shadow-orange-500/20',
    border: 'border-orange-500/20', link: '/admin-login', label: 'Admin Login',
  },
];

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#060b18] text-white overflow-x-hidden">

      {/* ── Hero ──────────────────────────────────────────────── */}
      <div className="relative min-h-screen flex flex-col">
        <div className="absolute inset-0 bg-[url('/bakcground----.jpg')] bg-cover bg-center opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060b18]/60 via-transparent to-[#060b18]" />
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(0,255,255,0.1) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,255,0.1) 1px,transparent 1px)', backgroundSize: '60px 60px' }} />

        <Navbar />

        <div className="relative z-10 flex-1 flex items-center px-6 md:px-20 py-20">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 text-xs font-semibold tracking-widest uppercase mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              AI-Powered Urban Governance
            </div>

            <h1 className="text-5xl md:text-7xl font-black leading-none tracking-tight mb-6">
              Smart Complaint<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-500">
                Management
              </span><br />
              <span className="text-3xl md:text-4xl text-white/60 font-light">of Cities</span>
            </h1>

            <p className="text-lg md:text-xl text-white/60 max-w-2xl leading-relaxed mb-10">
              One digital window for citizens to report civic issues. AI routes every complaint
              to the right municipal department — zero human delay, full transparency.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link to="/login"
                className="px-8 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full font-bold text-base hover:shadow-xl hover:shadow-cyan-500/30 active:scale-95 transition-all">
                Report an Issue →
              </Link>
              <a href="#how-it-works"
                onClick={e => { e.preventDefault(); document.querySelector('#how-it-works')?.scrollIntoView({ behavior: 'smooth' }); }}
                className="px-8 py-3.5 border border-white/20 rounded-full font-semibold text-base hover:border-cyan-400 hover:text-cyan-400 transition-all cursor-pointer">
                How It Works ↓
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats ─────────────────────────────────────────────── */}
      <div className="border-y border-white/5 bg-white/3 py-10">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map(s => (
            <div key={s.label}>
              <div className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">{s.value}</div>
              <div className="text-sm text-white/40 mt-1 font-medium">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Services / Features ───────────────────────────────── */}
      <section id="services" className="py-24 px-6 md:px-20 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-3">City-Scale Intelligence</p>
          <h2 className="text-4xl md:text-5xl font-black">Built for the Modern City</h2>
          <p className="text-white/50 mt-4 max-w-xl mx-auto">
            Every feature designed to eliminate the bottleneck between a citizen's complaint and a resolved issue.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(f => (
            <div key={f.title}
              className="group p-6 rounded-2xl border border-white/8 bg-white/3 hover:border-cyan-500/40 hover:bg-cyan-500/5 transition-all duration-300">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="font-bold text-lg mb-2 group-hover:text-cyan-400 transition-colors">{f.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 px-6 md:px-20 bg-white/2 border-y border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-3">Process</p>
            <h2 className="text-4xl md:text-5xl font-black">How It Works</h2>
            <p className="text-white/50 mt-4 max-w-xl mx-auto">
              From complaint to resolution — fully automated, fully transparent.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((h, i) => (
              <div key={h.step} className="relative p-6 rounded-2xl border border-white/8 bg-[#060b18]">
                {i < howItWorks.length - 1 && (
                  <div className="hidden lg:block absolute top-10 right-0 translate-x-1/2 text-white/10 text-2xl z-10">→</div>
                )}
                <div className={`text-4xl font-black mb-3 ${h.color}`}>{h.step}</div>
                <h3 className="font-bold text-base mb-2 text-white">{h.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{h.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Portals ───────────────────────────────────────────── */}
      <section className="py-24 px-6 md:px-20 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-3">Access</p>
          <h2 className="text-4xl font-black">Three Dedicated Portals</h2>
          <p className="text-white/50 mt-4 max-w-xl mx-auto">
            Every user role has its own tailored experience.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map(p => (
            <div key={p.title}
              className={`p-6 rounded-2xl border ${p.border} bg-white/2 hover:scale-[1.02] transition-transform`}>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${p.color} flex items-center justify-center text-2xl mb-4 shadow-lg ${p.shadow}`}>
                {p.icon}
              </div>
              <h3 className="font-black text-lg mb-2">{p.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed mb-5">{p.desc}</p>
              <Link to={p.link}
                className={`inline-block px-5 py-2.5 bg-gradient-to-r ${p.color} rounded-full font-bold text-sm hover:shadow-lg transition-all active:scale-95`}>
                {p.label} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Departments ───────────────────────────────────────── */}
      <section className="py-20 px-6 md:px-20 max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-3">Coverage</p>
          <h2 className="text-4xl font-black">8 Municipal Departments</h2>
          <p className="text-white/50 mt-3 text-sm">AI automatically routes your complaint to the correct department.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {departments.map(d => (
            <div key={d.name}
              className="flex items-center gap-3 p-4 rounded-xl border border-white/8 bg-white/3 hover:scale-[1.02] hover:border-white/15 transition-all">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${d.color} flex items-center justify-center text-lg shadow-lg flex-shrink-0`}>
                {d.icon}
              </div>
              <span className="font-semibold text-sm text-white/80">{d.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── About ─────────────────────────────────────────────── */}
      <section id="about" className="py-24 px-6 md:px-20 bg-white/2 border-y border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-cyan-400 text-xs font-bold tracking-widest uppercase mb-3">About</p>
              <h2 className="text-4xl font-black mb-6">Why Smart City SCMSC?</h2>
              <p className="text-white/60 leading-relaxed mb-4">
                In a city environment, the bottleneck is never "writing the complaint" — it is routing it. Traditional systems rely on manual triage, causing days of delay before a field officer even knows about an issue.
              </p>
              <p className="text-white/60 leading-relaxed mb-4">
                SCMSC uses Google Gemini AI to instantly identify that a "fallen tree" belongs to the Forestry Department while a "fallen power line" belongs to the Electricity Board — saving thousands of hours in administrative overhead.
              </p>
              <p className="text-white/60 leading-relaxed">
                Built with the MERN stack, powered by AI, and designed for real governance — SCMSC transforms reactive complaint management into proactive urban intelligence.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon:'🤖', title:'Gemini AI', desc:'Auto-routes & analyzes every complaint' },
                { icon:'📊', title:'Real-time Analytics', desc:'Live heatmaps & department dashboards' },
                { icon:'👷', title:'Field Officers', desc:'GPS-guided task management & proof system' },
                { icon:'🔐', title:'Secure & Scalable', desc:'JWT auth, OTP login, role-based access' },
                { icon:'📧', title:'Auto Notifications', desc:'Email alerts for assignments & escalations' },
                { icon:'🌍', title:'Multilingual', desc:'Hindi, Marathi, Tamil, Gujarati & more' },
              ].map(item => (
                <div key={item.title} className="p-4 rounded-xl border border-white/8 bg-[#060b18]">
                  <div className="text-2xl mb-2">{item.icon}</div>
                  <p className="font-bold text-sm text-white mb-1">{item.title}</p>
                  <p className="text-white/40 text-xs">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="p-px rounded-3xl bg-gradient-to-br from-cyan-500/50 via-blue-500/30 to-indigo-500/50">
            <div className="bg-[#060b18] rounded-3xl px-10 py-16">
              <h2 className="text-4xl font-black mb-4">See a civic issue?</h2>
              <p className="text-white/50 mb-8">Report it in 30 seconds. Our AI handles the rest.</p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/login"
                  className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full font-bold text-lg hover:shadow-xl hover:shadow-cyan-500/40 active:scale-95 transition-all">
                  Report Now →
                </Link>
                <Link to="/handler-login"
                  className="px-8 py-4 border border-purple-500/40 text-purple-400 rounded-full font-bold text-base hover:bg-purple-500/10 transition-all">
                  👷 Handler Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-10 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center font-bold text-xs">SC</div>
                <span className="font-bold text-white">SmartCity</span>
              </div>
              <p className="text-white/30 text-xs leading-relaxed">
                Unified Citizen Grievance & Urban Response System powered by AI.
              </p>
            </div>
            <div>
              <p className="font-bold text-white/60 text-xs uppercase tracking-widest mb-3">Portals</p>
              <div className="space-y-2">
                <Link to="/login"         className="block text-white/40 text-sm hover:text-cyan-400 transition-colors">Citizen Login</Link>
                <Link to="/handler-login" className="block text-white/40 text-sm hover:text-purple-400 transition-colors">Handler Login</Link>
                <Link to="/admin-login"   className="block text-white/40 text-sm hover:text-orange-400 transition-colors">Admin Login</Link>
                <Link to="/handler-register" className="block text-white/40 text-sm hover:text-white/60 transition-colors">Register as Handler</Link>
              </div>
            </div>
            <div>
              <p className="font-bold text-white/60 text-xs uppercase tracking-widest mb-3">Features</p>
              <div className="space-y-2 text-white/40 text-sm">
                <p>AI Auto-Routing</p>
                <p>GPS Tracking</p>
                <p>SLA Escalation</p>
                <p>Performance Scores</p>
              </div>
            </div>
            <div>
              <p className="font-bold text-white/60 text-xs uppercase tracking-widest mb-3">Navigate</p>
              <div className="space-y-2">
                <a href="#services"
                  onClick={e => { e.preventDefault(); document.querySelector('#services')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="block text-white/40 text-sm hover:text-white/60 transition-colors cursor-pointer">Services</a>
                <a href="#how-it-works"
                  onClick={e => { e.preventDefault(); document.querySelector('#how-it-works')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="block text-white/40 text-sm hover:text-white/60 transition-colors cursor-pointer">How It Works</a>
                <a href="#about"
                  onClick={e => { e.preventDefault(); document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="block text-white/40 text-sm hover:text-white/60 transition-colors cursor-pointer">About</a>
              </div>
            </div>
          </div>
          <div className="border-t border-white/5 pt-6 text-center text-white/20 text-xs">
            © {new Date().getFullYear()} SmartCity SCMSC — Unified Citizen Grievance & Urban Response System
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;