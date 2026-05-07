import { Navigate, useLocation } from 'react-router-dom';
import { Role, useAuth } from '../../contexts/AuthContext';

interface RequireAuthProps {
  children: JSX.Element;
  roles?: Role[];
}

const RequireAuth = ({ children, roles }: RequireAuthProps) => {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-lg">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default RequireAuth;
