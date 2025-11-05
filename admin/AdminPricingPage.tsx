import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CarModel } from '../../types';
import CarModelFormModal from '../../components/admin/CarModelFormModal';
import { FaEdit, FaPlus, FaTrash, FaSearch, FaSort } from 'react-icons/fa';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';

const AdminPricingPage: React.FC = () => {
  const { user } = useAuth();
  const [carModels, setCarModels] = useState<CarModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingModel, setEditingModel] = useState<CarModel | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'make' | 'year' | 'daily_price' | 'weekly_price' | 'monthly_price'>('make');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchCarModels();
  }, []);

  const fetchCarModels = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/car-models', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch car models');
      const data = await response.json();
      setCarModels(data);
    } catch (err) {
      setError('Failed to load car models');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (modelData: Partial<CarModel>) => {
    try {
      const token = localStorage.getItem('token');
      const url = editingModel ? `/api/car-models/${editingModel.key}` : '/api/car-models';
      const method = editingModel ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(modelData),
      });

      if (!response.ok) throw new Error('Failed to save car model');

      await fetchCarModels();
      setShowModal(false);
      setEditingModel(null);

      // Trigger refresh of cars in CarContext to reflect updated prices
      window.location.reload();
    } catch (err) {
      setError('Failed to save car model');
      console.error(err);
    }
  };

  const handleDelete = async (modelKey: string) => {
    if (!confirm('Are you sure you want to delete this car model?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/car-models/${modelKey}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete car model');

      await fetchCarModels();
    } catch (err) {
      setError('Failed to delete car model');
      console.error(err);
    }
  };

  const filteredAndSortedModels = useMemo(() => {
    let filtered = carModels.filter(model =>
      model.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.year.toString().includes(searchTerm)
    );

    filtered.sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortBy) {
        case 'make':
          aValue = a.make.toLowerCase();
          bValue = b.make.toLowerCase();
          break;
        case 'year':
          aValue = a.year;
          bValue = b.year;
          break;
        case 'daily_price':
          aValue = a.daily_price;
          bValue = b.daily_price;
          break;
        case 'weekly_price':
          aValue = a.weekly_price;
          bValue = b.weekly_price;
          break;
        case 'monthly_price':
          aValue = a.monthly_price;
          bValue = b.monthly_price;
          break;
        default:
          return 0;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      } else {
        return sortOrder === 'asc' ? (aValue as number) - (bValue as number) : (bValue as number) - (aValue as number);
      }
    });

    return filtered;
  }, [carModels, searchTerm, sortBy, sortOrder]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">إدارة أسعار نماذج السيارات</h1>
        <button
          onClick={() => {
            setEditingModel(null);
            setShowModal(true);
          }}
          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <FaPlus /> إضافة نموذج جديد
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            label="البحث"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث بالماركة أو الموديل أو الفئة أو السنة"
            icon={<FaSearch />}
          />
          <Select
            label="الترتيب حسب"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          >
            <option value="make">الماركة</option>
            <option value="year">السنة</option>
            <option value="daily_price">السعر اليومي</option>
            <option value="weekly_price">السعر الأسبوعي</option>
            <option value="monthly_price">السعر الشهري</option>
          </Select>
          <Select
            label="ترتيب"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
          >
            <option value="asc">تصاعدي</option>
            <option value="desc">تنازلي</option>
          </Select>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setSortBy('make');
                setSortOrder('asc');
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg"
            >
              إعادة تعيين
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                النموذج
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                السنة
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                الفئة
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                يومي
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                أسبوعي
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                شهري
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                الإجراءات
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedModels.map((model) => (
              <tr key={model.key} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {model.make} {model.model}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {model.year}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {model.category}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {model.daily_price} ريال
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {model.weekly_price} ريال
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {model.monthly_price} ريال
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingModel(model);
                        setShowModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => handleDelete(model.key)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CarModelFormModal
          model={editingModel}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditingModel(null);
          }}
        />
      )}
    </div>
  );
};

export default AdminPricingPage;
