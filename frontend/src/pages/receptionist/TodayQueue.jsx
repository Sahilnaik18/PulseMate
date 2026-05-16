import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import {
  getQueue, callNext, skipPatient, completePatient,
  pauseQueue, resumeQueue, checkIn,
} from '../../api/reception.api';
import { getMe } from '../../api/auth.api';
import { getStaff } from '../../api/clinic.api';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import useSocket from '../../hooks/useSocket';
import toast from 'react-hot-toast';

const TodayQueue = () => {
  const [clinic, setClinic] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [queue, setQueue] = useState(null);
  const [queueItems, setQueueItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const { joinStaffQueueRoom, onEvent } = useSocket();

  // Load clinic + doctors on mount
  useEffect(() => {
    const init = async () => {
      try {
        const meRes = await getMe();
        const staffClinics = meRes.data.data.user?.clinicStaff || [];
        if (staffClinics.length === 0) { setIsLoading(false); return; }

        const myClinic = staffClinics[0].clinic;
        setClinic(myClinic);

        const staffRes = await getStaff(myClinic.id);
        const doctorStaff = (staffRes.data.data.staff || []).filter((s) => s.role === 'DOCTOR');
        setDoctors(doctorStaff);

        if (doctorStaff.length > 0) {
          setSelectedDoctor(doctorStaff[0]);
        }
      } catch (err) {
        toast.error('Failed to load clinic data');
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const fetchQueue = useCallback(async () => {
    if (!selectedDoctor || !clinic) return;
    const doctorProfileId = selectedDoctor.user?.doctorProfile?.id;
    if (!doctorProfileId) return;

    try {
      const res = await getQueue(doctorProfileId, clinic.id);
      setQueue(res.data.data.queue);
      setQueueItems(res.data.data.queueItems || []);

      // Join socket room for live updates
      const today = new Date().toISOString().split('T')[0];
      joinStaffQueueRoom({ clinicId: clinic.id, doctorId: doctorProfileId, date: today });
    } catch (err) {
      toast.error('Failed to load queue');
    }
  }, [selectedDoctor, clinic, joinStaffQueueRoom]);

  useEffect(() => {
    if (selectedDoctor) fetchQueue();
  }, [fetchQueue, selectedDoctor]);

  // Live socket updates
  useEffect(() => {
    const cleanup = onEvent('queue:updated', () => fetchQueue());
    return cleanup;
  }, [onEvent, fetchQueue]);

  const handleAction = async (action, id) => {
    setActionLoading(id + action);
    try {
      const actions = {
        callNext:  () => callNext(id),
        skip:      () => skipPatient(id),
        complete:  () => completePatient(id),
        pause:     () => pauseQueue(id),
        resume:    () => resumeQueue(id),
        checkIn:   () => checkIn(id),
      };
      await actions[action]();
      const labels = { callNext: 'Next patient called!', skip: 'Patient skipped', complete: 'Marked complete', pause: 'Queue paused', resume: 'Queue resumed', checkIn: 'Patient checked in' };
      toast.success(labels[action]);
      fetchQueue();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const waitingCount   = queueItems.filter((i) => i.status === 'WAITING').length;
  const completedCount = queueItems.filter((i) => i.status === 'COMPLETED').length;
  const currentItem    = queueItems.find((i) => ['CALLED', 'IN_CONSULTATION'].includes(i.status));

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-64"><LoadingSpinner size="lg" /></div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="page-container">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Today's Queue</h1>
            <p className="text-text-muted text-sm mt-1">
              {clinic?.name} • {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          {/* Live dot */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="w-2.5 h-2.5 bg-secondary-500 rounded-full" />
              <div className="absolute inset-0 w-2.5 h-2.5 bg-secondary-500 rounded-full pulse-dot" />
            </div>
            <span className="text-xs font-medium text-secondary-600">Live</span>
          </div>
        </div>

        {/* Doctor selector */}
        {doctors.length > 0 ? (
          <div className="card mb-6">
            <label className="label">Select Doctor</label>
            <div className="flex flex-wrap gap-2">
              {doctors.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDoctor(d)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                    selectedDoctor?.id === d.id
                      ? 'border-primary-600 bg-primary-50 text-primary-700'
                      : 'border-border text-text-muted hover:border-gray-300'
                  }`}
                >
                  {d.user?.name}
                  {d.user?.doctorProfile?.specialization && (
                    <span className="text-xs ml-1 opacity-70">({d.user.doctorProfile.specialization})</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState icon="👨‍⚕️" title="No doctors found" description="Add doctors to your clinic first" />
        )}

        {selectedDoctor && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="card text-center">
                <p className="text-2xl font-bold text-yellow-600">{waitingCount}</p>
                <p className="text-xs text-text-muted mt-1">Waiting</p>
              </div>
              <div className="card text-center">
                <p className="text-2xl font-bold text-secondary-600">{completedCount}</p>
                <p className="text-xs text-text-muted mt-1">Completed</p>
              </div>
              <div className="card text-center">
                <p className="text-2xl font-bold text-text-primary">{queueItems.length}</p>
                <p className="text-xs text-text-muted mt-1">Total</p>
              </div>
            </div>

            {/* Currently serving banner */}
            {currentItem && (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🩺</span>
                  <div>
                    <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Now Serving</p>
                    <p className="font-bold text-purple-800">
                      #{currentItem.queueNumber} — {currentItem.patient?.name}
                    </p>
                  </div>
                </div>
                <StatusBadge status={currentItem.status} />
              </div>
            )}

            {/* Queue status banner */}
            {queue?.status === 'PAUSED' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4 flex items-center gap-3">
                <span className="text-2xl">⏸️</span>
                <p className="font-medium text-yellow-800">Queue is paused</p>
              </div>
            )}

            {/* Controls */}
            {queue && (
              <div className="flex gap-3 mb-6">
                <button
                  onClick={() => handleAction('callNext', queue.id)}
                  disabled={!!actionLoading || queue.status === 'PAUSED' || waitingCount === 0}
                  className="btn-primary flex-1 py-3"
                >
                  {actionLoading === queue.id + 'callNext'
                    ? <LoadingSpinner size="sm" className="mx-auto" />
                    : '📢 Call Next Patient'}
                </button>
                {queue.status === 'ACTIVE' ? (
                  <button
                    onClick={() => handleAction('pause', queue.id)}
                    disabled={!!actionLoading}
                    className="btn-outline px-4"
                  >
                    ⏸️ Pause
                  </button>
                ) : (
                  <button
                    onClick={() => handleAction('resume', queue.id)}
                    disabled={!!actionLoading}
                    className="btn-secondary px-4"
                  >
                    ▶️ Resume
                  </button>
                )}
              </div>
            )}

            {/* Queue list */}
            {queueItems.length === 0 ? (
              <EmptyState icon="👥" title="Queue is empty" description="No patients in queue yet" />
            ) : (
              <div className="space-y-3">
                {queueItems.map((item) => (
                  <QueueItemCard
                    key={item.id}
                    item={item}
                    onAction={handleAction}
                    actionLoading={actionLoading}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

const QueueItemCard = ({ item, onAction, actionLoading }) => {
  const isActive = ['WAITING', 'CALLED', 'IN_CONSULTATION'].includes(item.status);
  const isCurrent = ['CALLED', 'IN_CONSULTATION'].includes(item.status);

  return (
    <div className={`card transition-all ${isCurrent ? 'border-l-4 border-l-purple-500' : ''} ${!isActive ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg flex-shrink-0 ${
            isCurrent ? 'bg-purple-100 text-purple-700' :
            item.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            #{item.queueNumber}
          </div>
          <div>
            <p className="font-semibold text-text-primary">{item.patient?.name || 'Patient'}</p>
            <p className="text-sm text-text-muted">{item.patient?.mobile}</p>
            {item.appointment?.symptoms && (
              <p className="text-xs text-text-muted mt-0.5 italic truncate max-w-xs">
                "{item.appointment.symptoms}"
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={item.status} />
          <span className="text-xs text-text-muted">Pos {item.position}</span>
        </div>
      </div>

      {/* Action buttons for active items */}
      {isActive && (
        <div className="mt-3 pt-3 border-t border-border flex gap-2 flex-wrap">
          {item.status === 'WAITING' && (
            <button
              onClick={() => onAction('checkIn', item.id)}
              disabled={!!actionLoading}
              className="btn-outline text-xs py-1.5 px-3"
            >
              ✓ Check In
            </button>
          )}
          {item.status !== 'IN_CONSULTATION' && (
            <button
              onClick={() => onAction('skip', item.id)}
              disabled={!!actionLoading}
              className="btn-ghost text-xs py-1.5 px-3"
            >
              Skip
            </button>
          )}
          <button
            onClick={() => onAction('complete', item.id)}
            disabled={!!actionLoading}
            className="btn-secondary text-xs py-1.5 px-3 ml-auto"
          >
            {actionLoading === item.id + 'complete'
              ? <LoadingSpinner size="sm" />
              : '✅ Complete'}
          </button>
        </div>
      )}
    </div>
  );
};

export default TodayQueue;
