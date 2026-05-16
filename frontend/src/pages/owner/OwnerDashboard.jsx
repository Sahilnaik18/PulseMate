import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import useAuthStore from '../../store/authStore';
import { getMyClinics } from '../../api/clinic.api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

const OwnerDashboard = () => {
  const { user } = useAuthStore();
  const [clinics, setClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchClinics = async () => {
      try {
        const res = await getMyClinics();
        setClinics(res.data.data.clinics || []);
      } catch (err) {
        console.error('Failed to fetch clinics');
      } finally {
        setIsLoading(false);
      }
    };
    fetchClinics();
  }, []);

  return (
    <DashboardLayout>
      <div className="page-container">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Clinic Dashboard</h1>
          <p className="text-text-muted mt-1">Welcome back, {user?.name}</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          {[
            { to: '/owner/clinic', icon: '🏥', label: 'Manage Clinic', color: 'bg-blue-50 text-blue-600' },
            { to: '/owner/doctors', icon: '👨‍⚕️', label: 'Doctors', color: 'bg-green-50 text-green-600' },
            { to: '/owner/receptionists', icon: '👩‍💼', label: 'Receptionists', color: 'bg-purple-50 text-purple-600' },
            { to: '/owner/appointments', icon: '📅', label: 'Appointments', color: 'bg-orange-50 text-orange-600' },
            { to: '/owner/queue', icon: '🔢', label: 'Queue Overview', color: 'bg-red-50 text-red-600' },
          ].map((action) => (
            <Link key={action.to} to={action.to} className="card-hover flex flex-col items-center gap-2 py-4 text-center">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${action.color}`}>
                {action.icon}
              </div>
              <span className="text-sm font-medium text-text-primary">{action.label}</span>
            </Link>
          ))}
        </div>

        {/* Clinics */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">My Clinics</h2>
            <Link to="/owner/clinic" className="btn-primary text-sm py-2">+ New Clinic</Link>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8"><LoadingSpinner /></div>
          ) : clinics.length === 0 ? (
            <EmptyState
              icon="🏥"
              title="No clinics yet"
              description="Create your first clinic to get started"
              action={<Link to="/owner/clinic" className="btn-primary">Create Clinic</Link>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clinics.map((clinic) => (
                <Link key={clinic.id} to={`/owner/clinic/${clinic.id}`} className="card-hover block">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-text-primary">{clinic.name}</h3>
                      <p className="text-sm text-text-muted mt-0.5">📍 {clinic.city}</p>
                      <p className="text-sm text-text-muted">🕐 {clinic.openingTime} - {clinic.closingTime}</p>
                    </div>
                    <span className={`badge ${clinic.isVerified ? 'badge-success' : 'badge-warning'}`}>
                      {clinic.isVerified ? '✓ Verified' : 'Pending'}
                    </span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border flex gap-4 text-sm text-text-muted">
                    <span>👥 {clinic._count?.staff || 0} staff</span>
                    <span>📅 {clinic._count?.appointments || 0} appointments</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default OwnerDashboard;
