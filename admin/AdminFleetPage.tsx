import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCars } from '../../context/CarContext';
import { BRANCHES } from '../../constants';
import { UserRole, Car, FullCarDetails, CarModel } from '../../types';
import Button from '../../components/ui/Button';
import CarFormModal from '../../components/admin/CarFormModal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';

const AdminFleetPage: React.FC = () => {
    const { user } = useAuth();
    const { cars, createCar, updateCar, deleteCar, toggleAvailability } = useCars();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [selectedCar, setSelectedCar] = useState<Car | null>(null);
    const [carToDelete, setCarToDelete] = useState<Car | null>(null);
    
    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [branchFilter, setBranchFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState<'all' | Car['status']>('all');

    const fullCarDetails: FullCarDetails[] = useMemo(() => {
        const details = cars.map(car => {
            // Fetch model details from database instead of constants
            // This will be populated by the backend getCars controller
            return {
                ...car,
                make: car.make || 'غير محدد',
                model: car.model || 'غير محدد',
                year: car.year || 2023,
                category: car.category || 'غير محدد',
                daily_price: car.daily_price || car.dailyPrice || 0,
                weekly_price: car.weekly_price || car.weeklyPrice || 0,
                monthly_price: car.monthly_price || car.monthlyPrice || 0,
                images: car.images || ['https://via.placeholder.com/400x300?text=No+Image'],
            };
        });

        if (user?.role === UserRole.BranchAdmin) {
            return details.filter(c => c.branchId === user.branchId);
        }
        return details;
    }, [cars, user]);

    const filteredCars = useMemo(() => {
        return fullCarDetails.filter(car => {
            const searchLower = searchQuery.toLowerCase();
            const matchesSearch = searchLower === '' ||
                car.make.toLowerCase().includes(searchLower) ||
                car.model.toLowerCase().includes(searchLower) ||
                car.licensePlate.toLowerCase().includes(searchLower);

            const matchesBranch = user?.role !== UserRole.HeadAdmin || branchFilter === 'all' || car.branchId === branchFilter;
            const matchesStatus = statusFilter === 'all' || car.status === statusFilter;

            return matchesSearch && matchesBranch && matchesStatus;
        });
    }, [fullCarDetails, searchQuery, branchFilter, statusFilter, user]);

    const handleOpenModal = (car: Car | null = null) => {
        setSelectedCar(car);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedCar(null);
    };

    const handleSaveCar = async (carToSave: Car) => {
        try {
            if (selectedCar) {
                await updateCar(selectedCar._id, carToSave);
            } else {
                await createCar(carToSave);
            }
            handleCloseModal();
        } catch (error) {
            console.error('Error saving car:', error);
        }
    };

    const handleToggleAvailability = async (carId: string) => {
        try {
            await toggleAvailability(carId);
        } catch (error) {
            console.error('Error toggling availability:', error);
        }
    };

    const handleDeleteCar = async () => {
        if (!carToDelete) return;
        try {
            await deleteCar(carToDelete._id);
            setIsDeleteConfirmOpen(false);
            setCarToDelete(null);
        } catch (error) {
            console.error('Error deleting car:', error);
        }
    };

    const handleOpenDeleteConfirm = (car: Car) => {
        setCarToDelete(car);
        setIsDeleteConfirmOpen(true);
    };

    const getStatusChip = (status: Car['status']) => {
      const styles = {
        available: 'bg-green-100 text-green-800',
        maintenance: 'bg-yellow-100 text-yellow-800',
        booked: 'bg-blue-100 text-blue-800',
      };
      const text = {
        available: 'متاحة',
        maintenance: 'صيانة',
        booked: 'محجوزة',
      };
      return <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>{text[status]}</span>
    };
    
    const resetFilters = () => {
        setSearchQuery('');
        setBranchFilter('all');
        setStatusFilter('all');
    };

    const handleConfirmReset = () => {
        resetFilters();
        setIsResetConfirmOpen(false);
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800">إدارة الأسطول الفعلي</h1>
                <Button onClick={() => handleOpenModal()}>إضافة سيارة للأسطول</Button>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <Input
                        label="بحث شامل"
                        placeholder="الصانع, الموديل, اللوحة..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {user?.role === UserRole.HeadAdmin && (
                        <Select label="فلترة حسب الفرع" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
                            <option value="all">كل الفروع</option>
                            {BRANCHES.filter(b => b.id !== 'e-branch').map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </Select>
                    )}
                    <Select label="فلترة حسب الحالة" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
                        <option value="all">كل الحالات</option>
                        <option value="available">متاحة</option>
                        <option value="maintenance">صيانة</option>
                        <option value="booked">محجوزة</option>
                    </Select>
                     <Button variant="secondary" onClick={() => setIsResetConfirmOpen(true)}>إعادة تعيين الفلاتر</Button>
                </div>
            </div>

            {/* Desktop Table */}
            <div className="bg-white rounded-lg shadow overflow-x-auto hidden lg:block">
                <table className="w-full whitespace-no-wrap">
                    <thead>
                        <tr className="text-right font-semibold tracking-wide text-gray-500 uppercase border-b bg-gray-50">
                            <th className="px-4 py-3">السيارة</th>
                            <th className="px-4 py-3 hidden xl:table-cell">الفئة</th>
                            {user?.role === UserRole.HeadAdmin && <th className="px-4 py-3">الفرع</th>}
                            <th className="px-4 py-3">السعر/يوم</th>
                            <th className="px-4 py-3">الحالة</th>
                            <th className="px-4 py-3">تفعيل للحجز</th>
                            <th className="px-4 py-3">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y">
                        {filteredCars.map(car => {
                            const branch = BRANCHES.find(b => b.id === car.branchId);
                            return (
                                <tr key={car._id} className="text-gray-700">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center text-sm">
                                            <div className="relative w-8 h-8 me-3 rounded-full md:block">
                                                <img className="object-cover w-full h-full rounded-full" src={car.images[0]} alt="" loading="lazy" />
                                            </div>
                                            <div>
                                                <p className="font-semibold">{car.make} {car.model}</p>
                                                <p className="text-xs text-gray-600">L.P: {car.licensePlate} | {car.year}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 hidden xl:table-cell">{car.category}</td>
                                    {user?.role === UserRole.HeadAdmin && <td className="px-4 py-3">{branch?.name}</td>}
                                    <td className="px-4 py-3 font-semibold">{car.daily_price} ريال</td>
                                    <td className="px-4 py-3">{getStatusChip(car.status)}</td>
                                    <td className="px-4 py-3">
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={car.available} onChange={() => handleToggleAvailability(car._id)} className="sr-only peer" />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                                        </label>
                                    </td>
                                    <td className="px-4 py-3">
                                        <button onClick={() => handleOpenModal(car)} className="text-orange-600 hover:text-orange-800 ml-2">تعديل</button>
                                        <button onClick={() => handleOpenDeleteConfirm(car)} className="text-red-600 hover:text-red-800">حذف</button>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredCars.length === 0 && (
                            <tr><td colSpan={user?.role === UserRole.HeadAdmin ? 7 : 6} className="text-center py-10 text-gray-500">لا توجد سيارات مطابقة للبحث.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
                {filteredCars.map(car => {
                    const branch = BRANCHES.find(b => b.id === car.branchId);
                    return (
                        <div key={car._id} className="bg-white p-4 rounded-lg shadow space-y-3">
                             <div className="flex items-center space-i-3">
                                <img className="object-cover w-16 h-16 rounded-md" src={car.images[0]} alt="" loading="lazy" />
                                <div className="flex-1">
                                    <p className="font-bold">{car.make} {car.model} <span className="text-sm font-normal text-gray-500">({car.year})</span></p>
                                    <p className="text-xs text-gray-500">L.P: {car.licensePlate} {user?.role === UserRole.HeadAdmin && ` - ${branch?.name}`}</p>
                                    <p className="font-semibold text-orange-600">{car.daily_price} ريال/يوم</p>
                                </div>
                                {getStatusChip(car.status)}
                            </div>
                            <div className="flex justify-between items-center mt-4 pt-4 border-t">
                                <div className="flex items-center space-i-2">
                                    <span className="text-sm font-medium">متاحة للحجز:</span>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={car.available} onChange={() => handleToggleAvailability(car._id)} className="sr-only peer" />
                                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                                    </label>
                                </div>
                                <Button size="sm" variant="outline" onClick={() => handleOpenModal(car)}>تعديل</Button>
                                <Button size="sm" variant="danger" onClick={() => handleOpenDeleteConfirm(car)} className="ml-2">حذف</Button>
                            </div>
                        </div>
                    );
                })}
                 {filteredCars.length === 0 && <p className="text-center text-gray-500 md:col-span-2">لا توجد سيارات مطابقة للبحث.</p>}
            </div>


            <CarFormModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSave={handleSaveCar}
                car={selectedCar}
                user={user}
            />

            <Modal
                isOpen={isResetConfirmOpen}
                onClose={() => setIsResetConfirmOpen(false)}
                title="تأكيد إعادة التعيين"
            >
                <p>هل أنت متأكد أنك تريد إعادة تعيين جميع الفلاتر؟</p>
                <div className="flex justify-end space-i-2 pt-4 mt-4 border-t">
                    <Button variant="secondary" onClick={() => setIsResetConfirmOpen(false)}>إلغاء</Button>
                    <Button variant="danger" onClick={handleConfirmReset}>نعم، أعد التعيين</Button>
                </div>
            </Modal>

            <Modal
                isOpen={isDeleteConfirmOpen}
                onClose={() => setIsDeleteConfirmOpen(false)}
                title="تأكيد حذف السيارة"
            >
                <p>هل أنت متأكد أنك تريد حذف السيارة {carToDelete?.make} {carToDelete?.model} (لوحة: {carToDelete?.licensePlate})؟</p>
                <p className="text-red-600 text-sm mt-2">هذا الإجراء لا يمكن التراجع عنه.</p>
                <div className="flex justify-end space-i-2 pt-4 mt-4 border-t">
                    <Button variant="secondary" onClick={() => setIsDeleteConfirmOpen(false)}>إلغاء</Button>
                    <Button variant="danger" onClick={handleDeleteCar}>نعم، احذف</Button>
                </div>
            </Modal>
        </div>
    );
};

export default AdminFleetPage;