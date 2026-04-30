import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAdmin, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleLogout = () => { logout(); navigate('/'); };

  const navLinks = user
    ? [
        { label: 'Dashboard',    to: '/dashboard' },
        { label: 'Report Issue', to: '/complaint' },
        ...(isAdmin ? [{ label: 'Admin Panel', to: '/admin' }] : []),
      ]
    : [
        { label: 'Home',     to: '/' },
        { label: 'Services', to: '#services' },
        { label: 'About',    to: '#about' },
      ];

  const handleNavClick = (to) => {
    setMenuOpen(false);
    if (to.startsWith('#')) {
      const el = document.querySelector(to);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full z-50 relative">
      <div className="text-center text-sm font-medium py-2 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 text-white tracking-wide">
        🏙️ Smart City Grievance Portal — Report. Track. Resolve.
      </div>

      <nav className="h-[68px] flex items-center justify-between px-6 md:px-16 bg-black/40 backdrop-blur-md border-b border-white/10 text-white">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center font-bold text-sm shadow-lg shadow-cyan-500/30 group-hover:scale-105 transition-transform">
            SC
          </div>
          <span className="font-bold text-lg tracking-tight hidden sm:block">
            Smart<span className="text-cyan-400">City</span>
          </span>
          {isAdmin && (
            <span className="hidden sm:block text-xs px-2 py-0.5 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 font-semibold">
              ADMIN
            </span>
          )}
        </Link>

        {/* Desktop Nav */}
        <ul className="hidden md:flex items-center gap-8 text-sm font-medium">
          {navLinks.map((link) => (
            <li key={link.to}>
              {link.to.startsWith('#') ? (
                <a href={link.to}
                  onClick={e => { e.preventDefault(); handleNavClick(link.to); }}
                  className="hover:text-cyan-400 transition-colors text-white/80 cursor-pointer">
                  {link.label}
                </a>
              ) : (
                <Link to={link.to}
                  className={`hover:text-cyan-400 transition-colors pb-1 ${
                    location.pathname === link.to ? 'text-cyan-400 border-b border-cyan-400' : 'text-white/80'
                  }`}>
                  {link.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        {/* Desktop Right */}
        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="flex items-center gap-2 hover:text-cyan-400 transition-colors">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-xs font-bold overflow-hidden">
                  {user.profilePic
                    ? <img src={user.profilePic} className="w-full h-full object-cover" alt="avatar" />
                    : user.fullName?.[0]?.toUpperCase()}
                </div>
                <span className="text-sm text-white/80">{user.fullName?.split(' ')[0]}</span>
              </Link>
              <button onClick={handleLogout}
                className="px-4 py-1.5 text-sm border border-white/20 rounded-full hover:border-red-400 hover:text-red-400 transition-all">
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login"
                className="px-4 py-2 text-sm bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full font-semibold hover:shadow-lg hover:shadow-cyan-500/30 active:scale-95 transition-all">
                Citizen Login
              </Link>
              <Link to="/admin-login"
                className="px-3 py-2 text-sm border border-orange-500/30 text-orange-400 rounded-full font-semibold hover:bg-orange-500/10 transition-all">
                Admin
              </Link>
              <Link to="/handler-login"
                className="px-3 py-2 text-sm border border-purple-500/30 text-purple-400 rounded-full font-semibold hover:bg-purple-500/10 transition-all">
                👷 Handler
              </Link>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 text-white">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
            {menuOpen ? <path d="M6 18L18 6M6 6l12 12" /> : <path d="M3 8h18M3 14h18" />}
          </svg>
        </button>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden absolute w-full bg-[#0a0f1e]/95 backdrop-blur-md border-b border-white/10 py-4 px-6 z-40">
          <ul className="flex flex-col gap-4 text-sm font-medium mb-4">
            {navLinks.map((link) => (
              <li key={link.to}>
                {link.to.startsWith('#') ? (
                  <a href={link.to}
                    onClick={e => { e.preventDefault(); handleNavClick(link.to); }}
                    className="text-white/80 hover:text-cyan-400 transition-colors cursor-pointer">
                    {link.label}
                  </a>
                ) : (
                  <Link to={link.to} onClick={() => setMenuOpen(false)}
                    className="text-white/80 hover:text-cyan-400 transition-colors">
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
            {user ? (
              <button onClick={handleLogout} className="text-red-400 text-sm">Logout</button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="text-cyan-400 text-sm font-semibold">Citizen Login →</Link>
                <Link to="/admin-login" onClick={() => setMenuOpen(false)} className="text-orange-400 text-sm">Admin Portal →</Link>
                <Link to="/handler-login" onClick={() => setMenuOpen(false)} className="text-purple-400 text-sm">👷 Handler Portal →</Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Navbar;