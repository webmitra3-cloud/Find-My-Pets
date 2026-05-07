import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';

const VendorReportsPage = () => {
  const reportsQuery = useQuery({
    queryKey: ['vendor', 'reports'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/vendor/reports');
      return res.data;
    }
  });

  const downloadReport = async (format: 'csv' | 'pdf') => {
    const res = await apiClient.get(`/listings/vendor/reports?format=${format}`, {
      responseType: 'blob'
    });
    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vendor-report.${format}`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Reports</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <p>Total listings: {reportsQuery.data?.total ?? 0}</p>
        <p>Active: {reportsQuery.data?.active ?? 0}</p>
        <p>Adopted: {reportsQuery.data?.adopted ?? 0}</p>
        <p>Pending approval: {reportsQuery.data?.pending ?? 0}</p>
        <div className="mt-4 flex gap-3">
          <Button variant="outline" onClick={() => downloadReport('csv')}>
            Download CSV
          </Button>
          <Button variant="outline" onClick={() => downloadReport('pdf')}>
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VendorReportsPage;
