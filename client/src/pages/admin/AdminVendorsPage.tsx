import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import { useNavigate } from 'react-router-dom';

const AdminVendorsPage = () => {
  const navigate = useNavigate();
  const usersQuery = useQuery({
    queryKey: ['admin', 'vendors'],
    queryFn: async () => {
      const res = await apiClient.get('/users');
      return res.data.users.filter((user: any) => user.role === 'VENDOR');
    }
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, approved }: { id: string; approved: boolean }) =>
      apiClient.patch(`/vendors/${id}/approve`, { approved }),
    onSuccess: () => {
      toast.success('Vendor updated');
      usersQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed')
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/vendors/${id}`),
    onSuccess: () => {
      toast.success('Vendor deleted');
      usersQuery.refetch();
    }
  });

  const editMutation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => apiClient.patch(`/vendors/${id}`, { name }),
    onSuccess: () => {
      toast.success('Vendor updated');
      usersQuery.refetch();
    }
  });

  const chatMutation = useMutation({
    mutationFn: async (id: string) => apiClient.post('/chat/conversations', { participantId: id }),
    onSuccess: () => {
      toast.success('Conversation opened');
      navigate('/admin/chat');
    }
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Vendor Approvals</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <div className="space-y-3">
          {(usersQuery.data ?? []).map((vendor: any) => (
            <div
              key={vendor._id}
              className="flex flex-col gap-4 rounded-2xl border border-black/5 p-4 dark:border-white/10 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="font-semibold">{vendor.name}</p>
                <p className="text-sm text-black/60 dark:text-white/60">{vendor.email}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() => approveMutation.mutate({ id: vendor._id, approved: !vendor.isApprovedVendor })}
                >
                  {vendor.isApprovedVendor ? 'Revoke' : 'Approve'}
                </Button>
                <Button variant="outline" onClick={() => chatMutation.mutate(vendor._id)}>
                  Chat
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const name = prompt('Update vendor name', vendor.name);
                    if (name) editMutation.mutate({ id: vendor._id, name });
                  }}
                >
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => deleteMutation.mutate(vendor._id)}>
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

export default AdminVendorsPage;
