import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { getTodayAppointments, getDoctorProfile, updateDoctorProfile } from '../../api/doctor.api';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import useSocket from '../../hooks/useSocket';
import toast from 'react-hot-toast';

const DoctorQueue = () => {
  const [appointments, setAppointments] = useState([]);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [avgMins, setAvgMins] = useState(10);
  const [savingAvg, setSavingAvg] = useState(false);
  const { joinStaffQueueRoom, onEvent } = useSocket();

  const fetchData = useCallback(async () => {
    try {
      const [apptRes, profileRes] = await Promise.all([
        getTodayAppointments(),
        getDoctorProfile(),
      ]);
      const appts = apptRes.data.data.appointments || [];
      const prof = profileRes.data.data.profile;
      setAppointments(appts);
      setProfile(prof);
      setAvgMins(prof?.avgConsultationMins || 10);

      // Join socket rooms for each clinic
      const today = new Date().toISOString().split('T')[0];
      const clinicIds = [...new Set(appts.map((a) => a.clinicId))];
      clinicIds.forEach((clinicId) => {
        if (prof?.id) {
          joinStaffQueueRoom({ clinicId, doctorId: prof.id, date: today });
        }
      });
    } catch (err) {
      toast.error('Failed to load queue data');
    } finally {
      setIsLoading(false);
    }
  }, [joinStaffQueueRoom]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Live socket updates
  useEffect(() => {
    const cleanup = onEvent('queue:updated', () => fetchData());
    return cleanup;
  }, [onEvent, fetchData]);

  const handleSaveAvgMins = async () => {
    setSavingAvg(true);
    try {
      await updateDoctorProfile({ avgConsultationMins: avgMins });
      toast.success('Average consultation time updated');
    } catch (err) {
      toast.error('Failed to update');
    } finally {
      setSavingAvg(false);
    }
  };

  const waiting = appointments.filter((a) => ['BOOKED', 'CHECKED_IN', 'IN_QUEUE'].includes(a.status));
  const inConsultation = appointments.filter((a) => a.status === 'IN_CONSULTATION');
  const completed = appointments.filter((a) => a.status === 'COMPLETED');

  return (
    <DashboardLayout>
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">My Queue</h1>
            <p className="text-text-muted text-sm mt-1">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          {/* Live indicator */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="w-2.5 h-2.5 bg-secondary-500 rounded-full" />
              <div className="absolute inset-0 w-2.5 h-2.5 bg-secondary-500 rounded-full pulse-dot" />
            </div>
            <span className="text-xs font-medium text-secondary-600">Live</span>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Waiting', count: waiting.length, color: 'text-yellow-600', bg: 'bg-yellow-50' },
            { label: 'In Consultation', count: inConsultation.length, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Completed', count: completed.length, color: 'text-secondary-600', bg: 'bg-secondary-50' },
          ].map(({ label, count, color, bg }) => (
            <div key={label} className={`card text-center ${bg}`}>
              <p className={`text-2xl font-bold ${color}`}>{count}</p>
              <p className="text-xs text-text-muted mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Avg consultation time setting */}
        <div className="card mb-6">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="label">Avg. Consultation Time (minutes)</label>
              <p className="text-xs text-text-muted">Used to calculate patient wait times</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                className="input w-20 text-center"
                value={avgMins}
                onChange={(e) => setAvgMins(parseInt(e.target.value) || 10)}
                min={1}
                max={60}
              />
              <button
                onClick={handleSaveAvgMins}
                disabled={savingAvg}
                className="btn-primary text-sm py-2 px-3"
              >
                {savingAvg ? <LoadingSpinner size="sm" /> : 'Save'}
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : appointments.length === 0 ? (
          <EmptyState icon="🔢" title="No patients in queue today" description="Your queue is empty" />
        ) : (
          <div className="space-y-4">
            {/* Currently in consultation */}
            {inConsultation.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">In Consultation</h2>
                {inConsultation.map((appt) => <QueueCard key={appt.id} appt={appt} highlight />)}
              </div>
            )}

            {/* Waiting */}
            {waiting.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">
                  Waiting ({waiting.length})
                </h2>
                {waiting.map((appt) => <QueueCard key={appt.id} appt={appt} />)}
              </div>
            )}

            {/* Completed */}
            {completed.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wide mb-2">
                  Completed ({completed.length})
                </h2>
                {completed.map((appt) => <QueueCard key={appt.id} appt={appt} dimmed />)}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

const QueueCard = ({ appt, highlight, dimmed }) => (
  <div className={`card mb-2 ${highlight ? 'border-l-4 border-l-purple-500' : ''} ${dimmed ? 'opacity-60' : ''}`}>
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
          highlight ? 'bg-purple-100 text-purple-700' : 'bg-primary-100 text-primary-700'
        }`}>
          #{appt.queueNumber || '—'}
        </div>
        <div>
          <p className="font-semibold text-text-primary">{appt.patient?.name || 'Patient'}</p>
          <p className="text-xs text-text-muted">{appt.patient?.mobile}</p>
          {appt.symptoms && (
            <p className="text-xs text-text-muted mt-0.5 italic truncate max-w-xs">"{appt.symptoms}"</p>
          )}
        </div>
      </div>
      <div className="text-right">
        <StatusBadge status={appt.status} />
        {appt.estimatedWaitMinutes && appt.status !== 'COMPLETED' && (
          <p className="text-xs text-text-muted mt-1">~{appt.estimatedWaitMinutes} min wait</p>
        )}
      </div>
    </div>
    {appt.notes && (
      <div className="mt-2 pt-2 border-t border-border">
        <p className="text-xs text-secondary-600">📝 {appt.notes}</p>
      </div>
    )}
  </div>
);

export default DoctorQueue;
