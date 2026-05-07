import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';

const VendorProfilePage = () => {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', address: '', avatar: '' });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        avatar: user.avatar || ''
      });
    }
  }, [user]);

  const saveProfile = async () => {
    try {
      const res = await apiClient.patch('/users/me', form);
      setUser(res.data.user);
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Vendor Profile</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <div className="grid gap-4 md:grid-cols-2">
          <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name" />
          <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="Phone" />
          <Input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} placeholder="Address" />
          <Input value={form.avatar} onChange={(e) => setForm((p) => ({ ...p, avatar: e.target.value }))} placeholder="Avatar URL" />
        </div>
        <Button className="mt-4" onClick={saveProfile}>
          Save Profile
        </Button>
      </div>
    </div>
  );
};

export default VendorProfilePage;
