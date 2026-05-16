import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../../layouts/AuthLayout';
import { sendOtp, verifyOtp, loginWithPassword } from '../../api/auth.api';
import useAuthStore from '../../store/authStore';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const STEPS = { MOBILE: 'mobile', OTP: 'otp', PASSWORD: 'password' };

const LoginPage = () => {
  const [step, setStep] = useState(STEPS.MOBILE);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [devOtp, setDevOtp] = useState('');
  const [loginMode, setLoginMode] = useState('otp'); // 'otp' | 'password'

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!mobile.trim()) return toast.error('Please enter your mobile number');

    setIsLoading(true);
    try {
      const res = await sendOtp(mobile, 'LOGIN');
      toast.success('OTP sent successfully!');
      setStep(STEPS.OTP);
      startCountdown();
      // Show dev OTP if available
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
      const res = await verifyOtp(mobile, otp, 'LOGIN');
      const { accessToken, user } = res.data.data;
      setAuth(user, accessToken);
      toast.success(res.data.message);
      navigate(getRedirectPath(user.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await loginWithPassword({ mobile, password });
      const { accessToken, user } = res.data.data;
      setAuth(user, accessToken);
      toast.success('Login successful!');
      navigate(getRedirectPath(user.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const getRedirectPath = (role) => {
    const paths = {
      SUPER_ADMIN: '/admin',
      CLINIC_OWNER: '/owner',
      DOCTOR: '/doctor',
      RECEPTIONIST: '/reception',
      PATIENT: '/patient',
    };
    return paths[role] || '/patient';
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-1">Welcome back</h2>
        <p className="text-text-muted text-sm mb-6">Sign in to your PulseMate account</p>

        {/* Login mode toggle */}
        <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
          <button
            onClick={() => { setLoginMode('otp'); setStep(STEPS.MOBILE); }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              loginMode === 'otp' ? 'bg-white text-primary-600 shadow-sm' : 'text-text-muted'
            }`}
          >
            OTP Login
          </button>
          <button
            onClick={() => { setLoginMode('password'); setStep(STEPS.MOBILE); }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              loginMode === 'password' ? 'bg-white text-primary-600 shadow-sm' : 'text-text-muted'
            }`}
          >
            Password Login
          </button>
        </div>

        {/* OTP Flow */}
        {loginMode === 'otp' && (
          <>
            {step === STEPS.MOBILE && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="label" htmlFor="mobile">Mobile Number</label>
                  <input
                    id="mobile"
                    type="tel"
                    className="input"
                    placeholder="+91 9876543210"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
                  {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Send OTP'}
                </button>
              </form>
            )}

            {step === STEPS.OTP && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="text-center mb-4">
                  <p className="text-sm text-text-muted">OTP sent to</p>
                  <p className="font-semibold text-text-primary">{mobile}</p>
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
                  {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Verify OTP'}
                </button>
                <div className="text-center">
                  {countdown > 0 ? (
                    <p className="text-sm text-text-muted">Resend OTP in {countdown}s</p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-sm text-primary-600 hover:underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(STEPS.MOBILE)}
                  className="w-full text-sm text-text-muted hover:text-text-primary"
                >
                  ← Change number
                </button>
              </form>
            )}
          </>
        )}

        {/* Password Flow */}
        {loginMode === 'password' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="label" htmlFor="mobile-pwd">Mobile Number</label>
              <input
                id="mobile-pwd"
                type="tel"
                className="input"
                placeholder="+91 9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
              {isLoading ? <LoadingSpinner size="sm" className="mx-auto" /> : 'Login'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <p className="text-sm text-text-muted">
            New patient?{' '}
            <Link to="/register" className="text-primary-600 font-medium hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
