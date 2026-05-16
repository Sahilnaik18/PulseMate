import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { PageLoader } from './ui/LoadingSpinner';

const ROLE_HOME = {
  SUPER_ADMIN: '/admin',
  CLINIC_OWNER: '/owner',
  DOCTOR: '/doctor',
  RECEPTIONIST: '/reception',
  PATIENT: '/patient',
};

/**
 * Protects routes that require authentication
 * Optionally restricts to specific roles
 */
const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user?.role)) {
    // Redirect to their correct dashboard
    const home = ROLE_HOME[user?.role] || '/login';
    return <Navigate to={home} replace />;
  }

  return children;
};

/**
 * Redirects authenticated users away from public pages (login, etc.)
 */
export const PublicRoute = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuthStore();

  if (isLoading) {
    return <PageLoader />;
  }

  if (isAuthenticated && user) {
    const home = ROLE_HOME[user.role] || '/patient';
    return <Navigate to={home} replace />;
  }

  return children;
};

export { ROLE_HOME };
export default ProtectedRoute;
