import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      toast.success('Welcome back!');
      const role = loggedInUser.role;
      if (role === 'ADMIN') {
        navigate('/admin');
      } else if (role === 'VENDOR') {
        navigate('/vendor');
      } else {
        navigate((location.state as { from?: Location })?.from?.pathname || '/home');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="surface-glass w-full max-w-md rounded-3xl p-8">
        <h1 className="font-display text-3xl">Login</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          One login for users and vendors.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required />
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            required
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Login'}
          </Button>
        </form>
        <div className="mt-6 text-sm text-black/60 dark:text-white/60">
          <p>
            New here?{' '}
            <Link to="/register/user" className="font-semibold text-primary">
              Create user account
            </Link>
          </p>
          <p className="mt-2">
            Are you a shelter/vendor?{' '}
            <Link to="/register/vendor" className="font-semibold text-primary">
              Register vendor
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
