import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const NAV_ITEMS = {
  SUPER_ADMIN: [
    { path: '/admin', label: 'Dashboard', icon: '📊' },
    { path: '/admin/clinics', label: 'Clinics', icon: '🏥' },
    { path: '/admin/users', label: 'Users', icon: '👥' },
  ],
  CLINIC_OWNER: [
    { path: '/owner', label: 'Dashboard', icon: '📊' },
    { path: '/owner/clinic', label: 'My Clinic', icon: '🏥' },
    { path: '/owner/doctors', label: 'Doctors', icon: '👨‍⚕️' },
    { path: '/owner/receptionists', label: 'Receptionists', icon: '👩‍💼' },
    { path: '/owner/appointments', label: 'Appointments', icon: '📅' },
    { path: '/owner/queue', label: 'Queue Overview', icon: '🔢' },
  ],
  DOCTOR: [
    { path: '/doctor', label: 'Dashboard', icon: '📊' },
    { path: '/doctor/appointments', label: 'Appointments', icon: '📅' },
    { path: '/doctor/queue', label: 'My Queue', icon: '🔢' },
    { path: '/doctor/profile', label: 'My Profile', icon: '👤' },
  ],
  RECEPTIONIST: [
    { path: '/reception', label: 'Dashboard', icon: '📊' },
    { path: '/reception/queue', label: 'Today\'s Queue', icon: '🔢' },
    { path: '/reception/walk-in', label: 'Walk-in', icon: '🚶' },
  ],
  PATIENT: [
    { path: '/patient', label: 'Home', icon: '🏠' },
    { path: '/patient/search', label: 'Find Doctors', icon: '🔍' },
    { path: '/patient/appointments', label: 'Appointments', icon: '📅' },
    { path: '/patient/profile', label: 'Profile', icon: '👤' },
  ],
};

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = NAV_ITEMS[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/patient' || path === '/doctor' || path === '/owner' || path === '/admin' || path === '/reception') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const roleLabel = {
    SUPER_ADMIN: 'Super Admin',
    CLINIC_OWNER: 'Clinic Owner',
    DOCTOR: 'Doctor',
    RECEPTIONIST: 'Receptionist',
    PATIENT: 'Patient',
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar Overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r border-border z-30 transform transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">💊</span>
            </div>
            <div>
              <span className="font-bold text-text-primary text-lg">PulseMate</span>
              <p className="text-xs text-text-muted">{roleLabel[user?.role]}</p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="p-4 flex-1" aria-label="Main navigation">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-text-muted hover:bg-gray-50 hover:text-text-primary'
                  }`}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <span className="text-lg" aria-hidden="true">{item.icon}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* User info + logout */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-primary-700 font-semibold text-sm">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{user?.name || 'User'}</p>
              <p className="text-xs text-text-muted truncate">{user?.mobile}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-red-50 rounded-lg transition-colors"
          >
            <span aria-hidden="true">🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-border px-4 py-3 flex items-center gap-4 sticky top-0 z-10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-text-muted"
            aria-label="Open navigation menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex-1" />

          {/* User avatar (mobile) */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-primary-700 font-semibold text-xs">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <span className="text-sm font-medium text-text-primary hidden sm:block">
              {user?.name || 'User'}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
