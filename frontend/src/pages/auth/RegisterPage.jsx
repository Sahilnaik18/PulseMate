import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../../layouts/AuthLayout';
import { sendOtp, verifyOtp } from '../../api/auth.api';
import useAuthStore from '../../store/authStore';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const RegisterPage = () => {
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [formData, setFormData] = useState({ name: '', mobile: '' });
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [devOtp, setDevOtp] = useState('');

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error('Please enter your name');
    if (!formData.mobile.trim()) return toast.error('Please enter your mobile number');

    setIsLoading(true);
    try {
      const res = await sendOtp(formData.mobile, 'SIGNUP');
      toast.success('OTP sent!');
      setStep('otp');
      startCountdown();
      if (res.data.data?.devOtp) {
        setDevOtp(res.data.data.devOtp);
        toast(`Dev OTP: ${res.data.data.devOtp}`, { icon: '🔐', duration: 10000 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('Please enter a 6-digit OTP');

    setIsLoading(true);
    try {
      const res = await verifyOtp(formData.mobile, otp, 'SIGNUP', formData.name);
      const { accessToken, user } = res.data.data;
      setAuth(user, accessToken);
      toast.success('Account created successfully!');
      navigate('/patient');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-1">Create account</h2>
        <p className="text-text-muted text-sm mb-6">Join PulseMate as a patient</p>

        {step === 'details' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="label" htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                className="input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="label" htmlFor="mobile">Mobile Number</label>
              <input
                id="mobile"
                type="tel"
                className="input"
                placeholder="+91 9876543210"
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
              {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-sm text-text-muted">OTP sent to</p>
              <p className="font-semibold text-text-primary">{formData.mobile}</p>
              {devOtp && (
                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-xs text-yellow-700">Dev Mode OTP: <strong>{devOtp}</strong></p>
                </div>
              )}
            </div>
            <div>
              <label className="label" htmlFor="otp">Enter OTP</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                className="input text-center text-2xl tracking-widest font-bold"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                required
                autoFocus
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={isLoading || otp.length !== 6}>
              {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Verify & Create Account'}
            </button>
            <div className="text-center">
              {countdown > 0 ? (
                <p className="text-sm text-text-muted">Resend in {countdown}s</p>
              ) : (
                <button type="button" onClick={handleSendOtp} className="text-sm text-primary-600 hover:underline">
                  Resend OTP
                </button>
              )}
            </div>
            <button type="button" onClick={() => setStep('details')} className="w-full text-sm text-text-muted hover:text-text-primary">
              ← Go back
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <p className="text-sm text-text-muted">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default RegisterPage;
