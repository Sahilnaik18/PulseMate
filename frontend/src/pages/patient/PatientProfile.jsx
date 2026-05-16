import { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { getPatientProfile, updatePatientProfile } from '../../api/patient.api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';

const PatientProfile = () => {
  const { updateUser } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getPatientProfile();
        const user = res.data.data.user;
        setProfile(user);
        setFormData({
          name: user.name || '',
          email: user.email || '',
          age: user.patientProfile?.age || '',
          gender: user.patientProfile?.gender || '',
          address: user.patientProfile?.address || '',
          emergencyContact: user.patientProfile?.emergencyContact || '',
          bloodGroup: user.patientProfile?.bloodGroup || '',
        });
      } catch (err) {
        toast.error('Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await updatePatientProfile(formData);
      const user = res.data.data.user;
      setProfile(user);
      updateUser({ name: user.name });
      setIsEditing(false);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-64">
          <LoadingSpinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="page-container max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-text-primary">My Profile</h1>
          {!isEditing && (
            <button onClick={() => setIsEditing(true)} className="btn-outline">
              Edit Profile
            </button>
          )}
        </div>

        <div className="card">
          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-primary-700 font-bold text-2xl">
                {profile?.name?.charAt(0)?.toUpperCase() || 'P'}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-text-primary">{profile?.name || 'Patient'}</h2>
              <p className="text-text-muted">{profile?.mobile}</p>
            </div>
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    type="text"
                    className="input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Age</label>
                  <input
                    type="number"
                    className="input"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || '' })}
                    min={1}
                    max={120}
                  />
                </div>
                <div>
                  <label className="label">Gender</label>
                  <select
                    className="input"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="">Select gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="label">Blood Group</label>
                  <select
                    className="input"
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  >
                    <option value="">Select blood group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Emergency Contact</label>
                  <input
                    type="tel"
                    className="input"
                    value={formData.emergencyContact}
                    onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>
              <div>
                <label className="label">Address</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Your address"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsEditing(false)} className="btn-ghost flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1" disabled={isSaving}>
                  {isSaving ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Email', value: profile?.email || '—' },
                { label: 'Age', value: profile?.patientProfile?.age || '—' },
                { label: 'Gender', value: profile?.patientProfile?.gender || '—' },
                { label: 'Blood Group', value: profile?.patientProfile?.bloodGroup || '—' },
                { label: 'Emergency Contact', value: profile?.patientProfile?.emergencyContact || '—' },
                { label: 'Address', value: profile?.patientProfile?.address || '—' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-text-muted font-medium uppercase tracking-wide">{label}</p>
                  <p className="text-text-primary mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientProfile;
