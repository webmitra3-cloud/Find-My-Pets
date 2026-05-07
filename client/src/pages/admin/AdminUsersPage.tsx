import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';

const AdminUsersPage = () => {
  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const res = await apiClient.get('/users');
      return res.data.users;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/users/${id}`),
    onSuccess: () => {
      toast.success('User deleted');
      usersQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => apiClient.patch(`/users/${id}`, { role }),
    onSuccess: () => {
      toast.success('User updated');
      usersQuery.refetch();
    }
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Users</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <div className="space-y-3">
          {(usersQuery.data ?? []).map((user: any) => (
            <div
              key={user._id}
              className="flex flex-col gap-4 rounded-2xl border border-black/5 p-4 dark:border-white/10 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-black/60 dark:text-white/60">{user.email}</p>
                <p className="text-xs uppercase tracking-[0.3em] text-black/40 dark:text-white/50">{user.role}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={user.role}
                  onChange={(e) => updateMutation.mutate({ id: user._id, role: e.target.value })}
                  className="rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value="USER">USER</option>
                  <option value="VENDOR">VENDOR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
                <Button variant="ghost" onClick={() => deleteMutation.mutate(user._id)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminUsersPage;
