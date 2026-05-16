import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import useAuthStore from '../../store/authStore';
import { getMyAppointments } from '../../api/patient.api';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

const PatientDashboard = () => {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await getMyAppointments({ limit: 5 });
        setAppointments(res.data.data || []);
      } catch (err) {
        console.error('Failed to fetch appointments');
      } finally {
        setIsLoading(false);
      }
    };
    fetchAppointments();
  }, []);

  const activeAppointments = appointments.filter(
    (a) => !['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)
  );

  return (
    <DashboardLayout>
      <div className="page-container">
        {/* Welcome */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">
            Hello, {user?.name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-text-muted mt-1">Manage your health appointments</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { to: '/patient/search', icon: '🔍', label: 'Find Doctor', color: 'bg-blue-50 text-blue-600' },
            { to: '/patient/appointments', icon: '📅', label: 'Appointments', color: 'bg-green-50 text-green-600' },
            { to: '/patient/profile', icon: '👤', label: 'My Profile', color: 'bg-purple-50 text-purple-600' },
            { to: '/patient/search?available=true', icon: '⚡', label: 'Available Now', color: 'bg-orange-50 text-orange-600' },
          ].map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="card-hover flex flex-col items-center gap-2 py-4 text-center"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${action.color}`}>
                {action.icon}
              </div>
              <span className="text-sm font-medium text-text-primary">{action.label}</span>
            </Link>
          ))}
        </div>

        {/* Active Appointments */}
        {activeAppointments.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Active Appointments</h2>
            </div>
            <div className="space-y-3">
              {activeAppointments.map((appt) => (
                <Link
                  key={appt.id}
                  to={`/patient/appointments/${appt.id}`}
                  className="card-hover block"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-semibold text-sm">
                          {appt.doctor?.user?.name?.charAt(0) || 'D'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">{appt.doctor?.user?.name}</p>
                        <p className="text-sm text-text-muted">{appt.clinic?.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={appt.status} />
                      {appt.queueNumber && (
                        <p className="text-xs text-text-muted mt-1">Queue #{appt.queueNumber}</p>
                      )}
                    </div>
                  </div>
                  {appt.status === 'IN_QUEUE' || appt.status === 'BOOKED' ? (
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-sm text-text-muted">
                        Est. wait: {appt.estimatedWaitMinutes || '—'} min
                      </span>
                      <Link
                        to={`/patient/queue/${appt.id}`}
                        className="text-sm text-primary-600 font-medium hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Track Live →
                      </Link>
                    </div>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Recent Appointments */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Recent Appointments</h2>
            <Link to="/patient/appointments" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : appointments.length === 0 ? (
            <EmptyState
              icon="📅"
              title="No appointments yet"
              description="Book your first appointment with a doctor"
              action={
                <Link to="/patient/search" className="btn-primary">
                  Find a Doctor
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => (
                <Link
                  key={appt.id}
                  to={`/patient/appointments/${appt.id}`}
                  className="card-hover block"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-text-primary">{appt.doctor?.user?.name}</p>
                      <p className="text-sm text-text-muted">
                        {appt.clinic?.name} • {new Date(appt.appointmentDate).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={appt.status} />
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

export default PatientDashboard;
