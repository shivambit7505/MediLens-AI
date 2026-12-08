import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  Activity, 
  UploadCloud, 
  FileText, 
  TrendingUp, 
  LogOut, 
  ShieldCheck,
  ShieldAlert,
  Pill,
  Compass,
  MessageSquare,
  Menu,
  X,
  ChevronDown,
  CheckCircle2,
  Mail,
  Stethoscope
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

  // Click outside listener for profile dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileDropdownRef.current && 
        !profileDropdownRef.current.contains(event.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: Activity, desc: 'Overview & metrics' },
    { name: '2nd Opinion', path: '/second-opinion', icon: Stethoscope, desc: 'Diagnosis and medication review', badge: '2nd Dr' },
    { name: 'Upload', path: '/upload', icon: UploadCloud, desc: 'Process lab report' },
    { name: 'Reports', path: '/reports', icon: FileText, desc: 'Diagnostic history' },
    { name: 'AI Assistant', path: '/chat', icon: MessageSquare, desc: 'Clinical consultations', badge: 'AI' },
    { name: 'Biomarkers', path: '/biomarkers', icon: TrendingUp, desc: 'Longitudinal trends' },
    { name: 'Triage', path: '/triage', icon: ShieldAlert, desc: 'Risk evaluation', badge: 'Risk' },
    { name: 'Medications', path: '/medications', icon: Pill, desc: 'Drug interactions', badge: 'Rx' },
    { name: 'Care Navigator', path: '/providers', icon: Compass, desc: 'Specialist routing' },
  ];

  const getInitials = (firstName?: string, lastName?: string) => {
    const f = firstName?.charAt(0) || '';
    const l = lastName?.charAt(0) || '';
    return (f + l).toUpperCase() || 'U';
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <Link to="/dashboard" className="flex items-center space-x-2.5 sm:space-x-3 group flex-shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-lg sm:text-xl shadow-md group-hover:scale-105 transition-transform">
              M
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">MediLens</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">AI</span>
              </div>
              <p className="text-[9px] sm:text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Clinical Intelligence</p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          {isAuthenticated && (
            <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path || (link.path !== '/dashboard' && location.pathname.startsWith(link.path));
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`relative flex items-center space-x-1.5 px-2.5 xl:px-3 py-2 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 shadow-xs font-bold border border-emerald-200/70'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>{link.name}</span>
                    {link.badge && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                        isActive 
                          ? 'bg-emerald-200 text-emerald-800' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Header Controls: Profile Dropdown, Logout & Mobile Hamburger */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isAuthenticated ? (
              <>
                {/* User Profile Dropdown Button */}
                <div className="relative" ref={profileDropdownRef}>
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    type="button"
                    className="flex items-center space-x-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 p-1 sm:px-3 sm:py-1.5 rounded-full border border-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    title="User Profile Menu"
                  >
                    <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      {getInitials(user?.firstName, user?.lastName)}
                    </div>
                    <span className="hidden sm:inline font-semibold text-slate-800">
                      {user?.firstName} {user?.lastName}
                    </span>
                    <span className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono font-medium">
                      {user?.role ? user.role.replace('ROLE_', '') : 'USER'}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Profile Dropdown Card */}
                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      {/* User Header */}
                      <div className="flex items-center space-x-3 pb-3 border-b border-slate-100">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-extrabold text-base shadow-sm">
                          {getInitials(user?.firstName, user?.lastName)}
                        </div>
                        <div className="overflow-hidden">
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            {user?.firstName} {user?.lastName}
                          </h4>
                          <p className="text-xs text-slate-500 truncate flex items-center space-x-1 mt-0.5">
                            <Mail className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{user?.email}</span>
                          </p>
                          <div className="flex items-center space-x-1.5 mt-1">
                            <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>{user?.role ? user.role.replace('ROLE_', '') : 'PATIENT'}</span>
                            </span>
                            <span className="text-[10px] text-emerald-600 font-medium flex items-center">
                              <CheckCircle2 className="w-3 h-3 mr-0.5" /> Verified
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Navigation Items */}
                      <div className="py-2 space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">Quick Clinical Access</p>
                        <Link
                          to="/dashboard"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                        >
                          <Activity className="w-4 h-4 text-emerald-600" />
                          <span>My Health Dashboard</span>
                        </Link>
                        <Link
                          to="/reports"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                        >
                          <FileText className="w-4 h-4 text-emerald-600" />
                          <span>My Diagnostic Reports</span>
                        </Link>
                        <Link
                          to="/biomarkers"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                        >
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                          <span>Biomarker Trajectories</span>
                        </Link>
                        <Link
                          to="/chat"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                        >
                          <MessageSquare className="w-4 h-4 text-emerald-600" />
                          <span>AI Assistant Consultation</span>
                        </Link>
                      </div>

                      {/* Logout Action */}
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out from MediLens</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Direct Logout Button */}
                <button
                  onClick={handleLogout}
                  className="hidden sm:flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 px-3 py-2 rounded-xl hover:bg-rose-50 transition-colors border border-transparent hover:border-rose-100"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>

                {/* Mobile / Tablet Menu Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-xl shadow-xs transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Full Navigation Drawer */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 shadow-xl animate-in slide-in-from-top-3 duration-200 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {/* Active User Banner in Mobile View */}
          <div className="p-3 mb-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                {getInitials(user?.firstName, user?.lastName)}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{user?.firstName} {user?.lastName}</p>
                <p className="text-[10px] text-slate-500">{user?.email}</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {user?.role ? user.role.replace('ROLE_', '') : 'PATIENT'}
            </span>
          </div>

          {/* Navigation Links Grid */}
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">All Navigation Modules</p>
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path || (link.path !== '/dashboard' && location.pathname.startsWith(link.path));
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs font-bold'
                      : 'text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                    <div>
                      <span>{link.name}</span>
                      <p className={`text-[10px] font-normal ${isActive ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {link.desc}
                      </p>
                    </div>
                  </div>
                  {link.badge && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      isActive ? 'bg-white text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Mobile Logout Button */}
          <div className="pt-4 mt-3 border-t border-slate-100">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out from MediLens</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
