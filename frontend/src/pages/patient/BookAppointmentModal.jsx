import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import { bookAppointment } from '../../api/patient.api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const BookAppointmentModal = ({ doctor, clinic, defaultType = 'OFFLINE', onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    appointmentType: defaultType,
    appointmentDate: '',
    slotTime: '',
    symptoms: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.appointmentDate) return toast.error('Please select a date');

    setIsLoading(true);
    try {
      await bookAppointment({
        doctorId: doctor.id,
        clinicId: clinic.id,
        appointmentType: formData.appointmentType,
        appointmentDate: formData.appointmentDate,
        slotTime: formData.slotTime || undefined,
        symptoms: formData.symptoms || undefined,
      });
      toast.success('Appointment booked successfully!');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Book Appointment">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Doctor & Clinic Info */}
        <div className="bg-primary-50 rounded-lg p-4">
          <p className="font-semibold text-text-primary">{doctor.user?.name}</p>
          <p className="text-sm text-primary-600">{doctor.specialization}</p>
          <p className="text-sm text-text-muted mt-1">📍 {clinic.name}, {clinic.city}</p>
        </div>

        {/* Appointment Type */}
        <div>
          <label className="label">Appointment Type</label>
          <div className="flex gap-3">
            {['OFFLINE', 'ONLINE'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFormData({ ...formData, appointmentType: type })}
                className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-medium transition-colors ${
                  formData.appointmentType === type
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-border text-text-muted hover:border-gray-300'
                }`}
              >
                {type === 'OFFLINE' ? '🏥 In-Person' : '💻 Online'}
              </button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="label" htmlFor="date">Appointment Date</label>
          <input
            id="date"
            type="date"
            className="input"
            min={today}
            value={formData.appointmentDate}
            onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
            required
          />
        </div>

        {/* Slot Time (optional) */}
        <div>
          <label className="label" htmlFor="slot">Preferred Time (optional)</label>
          <input
            id="slot"
            type="time"
            className="input"
            value={formData.slotTime}
            onChange={(e) => setFormData({ ...formData, slotTime: e.target.value })}
          />
        </div>

        {/* Symptoms */}
        <div>
          <label className="label" htmlFor="symptoms">Symptoms / Reason (optional)</label>
          <textarea
            id="symptoms"
            className="input resize-none"
            rows={3}
            placeholder="Describe your symptoms or reason for visit..."
            value={formData.symptoms}
            onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
            maxLength={1000}
          />
        </div>

        {/* Fee info */}
        <div className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
          <span className="text-sm text-text-muted">Consultation Fee</span>
          <span className="font-semibold text-text-primary">₹{doctor.consultationFee}</span>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
            {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default BookAppointmentModal;
