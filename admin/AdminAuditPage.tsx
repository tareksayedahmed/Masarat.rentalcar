import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';

interface AuditLog {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  action: string;
  details: string;
  entityType: 'car' | 'booking' | 'user';
  entityId: string;
  createdAt: string;
}

const AdminAuditPage: React.FC = () => {
  const { user } = useAuth();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    entityType: '',
    action: '',
    userId: '',
  });

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== '')
        ),
      });

      const response = await fetch(`/api/audit?${queryParams}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const data = await response.json();
      setAuditLogs(data.auditLogs);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [page, filters]);

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPage(1); // Reset to first page when filters change
  };

  const resetFilters = () => {
    setFilters({
      entityType: '',
      action: '',
      userId: '',
    });
    setPage(1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEntityTypeLabel = (type: string) => {
    const labels = {
      car: 'سيارة',
      booking: 'حجز',
      user: 'مستخدم',
    };
    return labels[type as keyof typeof labels] || type;
  };

  if (loading && auditLogs.length === 0) {
    return <div className="flex justify-center items-center h-64">جاري التحميل...</div>;
  }

  if (error) {
    return <div className="text-red-600 text-center">{error}</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">سجل العمليات</h1>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <Select
            label="نوع الكيان"
            value={filters.entityType}
            onChange={(e) => handleFilterChange('entityType', e.target.value)}
          >
            <option value="">جميع الأنواع</option>
            <option value="car">سيارة</option>
            <option value="booking">حجز</option>
            <option value="user">مستخدم</option>
          </Select>

          <Input
            label="الإجراء"
            placeholder="مثال: إضافة سيارة"
            value={filters.action}
            onChange={(e) => handleFilterChange('action', e.target.value)}
          />

          <Input
            label="معرف المستخدم"
            placeholder="معرف المستخدم"
            value={filters.userId}
            onChange={(e) => handleFilterChange('userId', e.target.value)}
          />

          <Button variant="secondary" onClick={resetFilters}>
            إعادة تعيين الفلاتر
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="text-sm text-gray-600">
          إجمالي السجلات: {total} | الصفحة {page} من {totalPages}
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full whitespace-no-wrap">
          <thead>
            <tr className="text-right font-semibold tracking-wide text-gray-500 uppercase border-b bg-gray-50">
              <th className="px-4 py-3">التاريخ والوقت</th>
              <th className="px-4 py-3">المستخدم</th>
              <th className="px-4 py-3">الإجراء</th>
              <th className="px-4 py-3">نوع الكيان</th>
              <th className="px-4 py-3">التفاصيل</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y">
            {auditLogs.map((log) => (
              <tr key={log._id} className="text-gray-700">
                <td className="px-4 py-3 text-sm">
                  {formatDate(log.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="text-sm">
                    <p className="font-semibold">{log.userId.name}</p>
                    <p className="text-xs text-gray-500">{log.userId.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">{log.action}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                    {getEntityTypeLabel(log.entityType)}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm max-w-xs truncate" title={log.details}>
                  {log.details}
                </td>
              </tr>
            ))}
            {auditLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-500">
                  لا توجد سجلات مطابقة للبحث.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2 mt-6">
          <Button
            variant="outline"
            onClick={() => setPage(prev => Math.max(prev - 1, 1))}
            disabled={page === 1}
          >
            السابق
          </Button>
          <span className="text-sm text-gray-600">
            الصفحة {page} من {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
            disabled={page === totalPages}
          >
            التالي
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminAuditPage;
