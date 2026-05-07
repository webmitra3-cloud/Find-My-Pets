import { useQuery } from '@tanstack/react-query';
import { Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import apiClient from '../../api/apiClient';
import Card from '../../components/ui/Card';

const AdminDashboardPage = () => {
  const { data } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => {
      const res = await apiClient.get('/admin/dashboard');
      return res.data;
    }
  });

  const listingTrend = (data?.listingTrend ?? []).map((item: any) => ({ date: item._id, count: item.count }));
  const approvalTrend = (data?.approvalTrend ?? []).map((item: any) => ({ date: item._id, count: item.count }));
  const distribution = (data?.distribution ?? []).map((item: any) => ({ name: item._id, value: item.count }));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Total Users</p>
          <p className="mt-2 text-2xl font-semibold">{data?.totalUsers ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Total Vendors</p>
          <p className="mt-2 text-2xl font-semibold">{data?.totalVendors ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Pending Approvals</p>
          <p className="mt-2 text-2xl font-semibold">{data?.pendingListings ?? 0}</p>
        </Card>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Total Products</p>
          <p className="mt-2 text-2xl font-semibold">{data?.totalProducts ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Pending Products</p>
          <p className="mt-2 text-2xl font-semibold">{data?.pendingProducts ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Active Orders</p>
          <p className="mt-2 text-2xl font-semibold">{data?.activeOrders ?? 0}</p>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="text-lg font-semibold">Listings Over Time</h3>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={listingTrend}>
                <Line type="monotone" dataKey="count" stroke="#F9B233" strokeWidth={2} />
                <Tooltip />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="text-lg font-semibold">Approvals Over Time</h3>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={approvalTrend}>
                <Line type="monotone" dataKey="count" stroke="#6CD4C5" strokeWidth={2} />
                <Tooltip />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card>
        <h3 className="text-lg font-semibold">Lost vs Adopt</h3>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={distribution} dataKey="value" nameKey="name" fill="#F9B233" />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboardPage;
