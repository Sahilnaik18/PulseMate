import { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { getAdminClinics, approveClinic } from '../../api/admin.api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const ClinicApprovals = () => {
  const [clinics, setClinics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'all' | 'pending' | 'verified'
  const [actionLoading, setActionLoading] = useState(null);

  const fetchClinics = async () => {
    setIsLoading(true);
    try {
      const params = filter === 'pending' ? { verified: false } : filter === 'verified' ? { verified: true } : {};
      const res = await getAdminClinics(params);
      setClinics(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load clinics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchClinics(); }, [filter]);

  const handleApprove = async (id, approved) => {
    setActionLoading(id);
    try {
      await approveClinic(id, approved);
      toast.success(`Clinic ${approved ? 'approved' : 'rejected'}`);
      fetchClinics();
    } catch (err) {
      toast.error('Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="page-container">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Clinic Management</h1>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {['all', 'pending', 'verified'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
                filter === f ? 'bg-primary-600 text-white' : 'bg-white border border-border text-text-muted hover:border-primary-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : clinics.length === 0 ? (
          <EmptyState icon="🏥" title="No clinics found" description="No clinics match the current filter" />
        ) : (
          <div className="space-y-4">
            {clinics.map((clinic) => (
              <div key={clinic.id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-text-primary">{clinic.name}</h3>
                      <span className={`badge ${clinic.isVerified ? 'badge-success' : 'badge-warning'}`}>
                        {clinic.isVerified ? '✓ Verified' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-sm text-text-muted mt-1">📍 {clinic.address}, {clinic.city}</p>
                    <p className="text-sm text-text-muted">
                      Owner: {clinic.owner?.name} ({clinic.owner?.mobile})
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                      Staff: {clinic._count?.staff || 0} | Appointments: {clinic._count?.appointments || 0}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {!clinic.isVerified ? (
                      <button
                        onClick={() => handleApprove(clinic.id, true)}
                        disabled={actionLoading === clinic.id}
                        className="btn-secondary text-sm py-2 px-3"
                      >
                        {actionLoading === clinic.id ? <LoadingSpinner size="sm" /> : '✓ Approve'}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleApprove(clinic.id, false)}
                        disabled={actionLoading === clinic.id}
                        className="btn-danger text-sm py-2 px-3"
                      >
                        {actionLoading === clinic.id ? <LoadingSpinner size="sm" /> : 'Revoke'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ClinicApprovals;
