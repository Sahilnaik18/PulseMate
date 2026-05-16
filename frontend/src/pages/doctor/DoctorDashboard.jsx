import { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import useAuthStore from '../../store/authStore';
import { getTodayAppointments, updateAvailability, startConsultation, completeConsultation } from '../../api/doctor.api';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const DoctorDashboard = () => {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [availability, setAvailability] = useState({ online: false, offline: true });
  const [togglingAvail, setTogglingAvail] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getTodayAppointments();
        setAppointments(res.data.data.appointments || []);
      } catch (err) {
        toast.error('Failed to load appointments');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleToggleAvailability = async (type) => {
    setTogglingAvail(true);
    const newVal = !availability[type];
    try {
      await updateAvailability({
        onlineAvailable: type === 'online' ? newVal : availability.online,
        offlineAvailable: type === 'offline' ? newVal : availability.offline,
      });
      setAvailability((prev) => ({ ...prev, [type]: newVal }));
      toast.success(`${type} availability ${newVal ? 'enabled' : 'disabled'}`);
    } catch (err) {
      toast.error('Failed to update availability');
    } finally {
      setTogglingAvail(false);
    }
  };

  const stats = {
    total: appointments.length,
    waiting: appointments.filter((a) => ['BOOKED', 'IN_QUEUE', 'CHECKED_IN'].includes(a.status)).length,
    inConsultation: appointments.filter((a) => a.status === 'IN_CONSULTATION').length,
    completed: appointments.filter((a) => a.status === 'COMPLETED').length,
  };

  return (
    <DashboardLayout>
      <div className="page-container">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Good morning, {user?.name?.split(' ')[1] || user?.name} 👨‍⚕️</h1>
          <p className="text-text-muted mt-1">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Availability Toggle */}
        <div className="card mb-6">
          <h2 className="font-semibold text-text-primary mb-3">Availability Status</h2>
          <div className="flex gap-4">
            {[
              { key: 'offline', label: 'Offline / In-Person', icon: '🏥' },
              { key: 'online', label: 'Online Consultation', icon: '💻' },
            ].map(({ key, label, icon }) => (
              <div key={key} className="flex items-center gap-3 flex-1">
                <span className="text-xl">{icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-text-primary">{label}</p>
                </div>
                <button
                  onClick={() => handleToggleAvailability(key)}
                  disabled={togglingAvail}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    availability[key] ? 'bg-secondary-500' : 'bg-gray-300'
                  }`}
                  role="switch"
                  aria-checked={availability[key]}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    availability[key] ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Today', value: stats.total, color: 'bg-blue-50 text-blue-600' },
            { label: 'Waiting', value: stats.waiting, color: 'bg-yellow-50 text-yellow-600' },
            { label: 'In Consultation', value: stats.inConsultation, color: 'bg-purple-50 text-purple-600' },
            { label: 'Completed', value: stats.completed, color: 'bg-green-50 text-green-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card text-center">
              <p className={`text-2xl font-bold ${color.split(' ')[1]}`}>{value}</p>
              <p className="text-sm text-text-muted mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Today's Appointments */}
        <div>
          <h2 className="section-title mb-4">Today's Appointments</h2>
          {isLoading ? (
            <div className="flex justify-center py-8"><LoadingSpinner /></div>
          ) : appointments.length === 0 ? (
            <EmptyState icon="📅" title="No appointments today" description="Your schedule is clear for today" />
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => (
                <AppointmentCard key={appt.id} appointment={appt} onRefresh={() => {
                  getTodayAppointments().then((res) => setAppointments(res.data.data.appointments || []));
                }} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

const AppointmentCard = ({ appointment: appt, onRefresh }) => {
  const [isActing, setIsActing] = useState(false);

  const handleAction = async (action) => {
    setIsActing(true);
    try {
      if (action === 'start') await startConsultation(appt.id);
      if (action === 'complete') await completeConsultation(appt.id);
      toast.success(action === 'start' ? 'Consultation started' : 'Consultation completed');
      onRefresh();
    } catch (err) {
      toast.error('Action failed');
    } finally {
      setIsActing(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center font-bold text-primary-700">
            #{appt.queueNumber || '—'}
          </div>
          <div>
            <p className="font-semibold text-text-primary">{appt.patient?.name || 'Patient'}</p>
            <p className="text-sm text-text-muted">{appt.patient?.mobile}</p>
            {appt.symptoms && <p className="text-xs text-text-muted mt-0.5">{appt.symptoms}</p>}
          </div>
        </div>
        <StatusBadge status={appt.status} />
      </div>

      {['CHECKED_IN', 'IN_QUEUE', 'BOOKED'].includes(appt.status) && (
        <div className="mt-3 pt-3 border-t border-border">
          <button
            onClick={() => handleAction('start')}
            disabled={isActing}
            className="btn-primary w-full text-sm py-2"
          >
            {isActing ? <LoadingSpinner size="sm" className="mx-auto" /> : '▶️ Start Consultation'}
          </button>
        </div>
      )}

      {appt.status === 'IN_CONSULTATION' && (
        <div className="mt-3 pt-3 border-t border-border">
          <button
            onClick={() => handleAction('complete')}
            disabled={isActing}
            className="btn-secondary w-full text-sm py-2"
          >
            {isActing ? <LoadingSpinner size="sm" className="mx-auto" /> : '✅ Complete Consultation'}
          </button>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
