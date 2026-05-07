import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const RegisterVendorPage = () => {
  const navigate = useNavigate();
  const { registerVendor } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await registerVendor(form);
      toast.success('Vendor registration submitted. Please login.');
      navigate('/login');
    } catch (err: any) {
      const message =
        err.response?.status === 409
          ? 'That email is already registered. Log in or use a different email.'
          : err.response?.data?.message || 'Registration failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="surface-glass w-full max-w-md rounded-3xl p-8">
        <h1 className="font-display text-3xl">Register Vendor/Shelter</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          Admin approval is required before your listings appear publicly.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input name="name" value={form.name} onChange={handleChange} placeholder="Shelter name" required />
          <Input name="email" value={form.email} onChange={handleChange} placeholder="Email" type="email" required />
          <Input
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Password"
            type="password"
            required
          />
          <Input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone (optional)" />
          <Input name="address" value={form.address} onChange={handleChange} placeholder="Address (optional)" />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Submitting...' : 'Submit for Approval'}
          </Button>
        </form>
        <p className="mt-4 text-sm text-black/60 dark:text-white/60">
          Already approved?{' '}
          <Link to="/login" className="font-semibold text-primary">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterVendorPage;
