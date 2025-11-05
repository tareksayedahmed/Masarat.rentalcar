import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Car, Branch, FullCarDetails, Booking } from '../types';
import { BRANCHES, CAR_MODELS, E_BRANCH_VISIBLE_REGIONS } from '../constants';
import CarCard from '../components/booking/CarCard';
import Modal from '../components/ui/Modal';
import BookingForm from '../components/booking/BookingForm';
import Select from '../components/ui/Select';
import { useAuth } from '../context/AuthContext';
import { useBookings } from '../context/BookingContext';
import { useCars } from '../context/CarContext';

const CarsPage: React.FC = () => {
  const { branchId } = useParams<{ branchId: string }>();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [selectedCar, setSelectedCar] = useState<FullCarDetails | null>(null);
  const [isBookingModalOpen, setBookingModalOpen] = useState(false);
  const [isConfirmationOpen, setConfirmationOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');
  const { user } = useAuth();
  const { addBooking } = useBookings();
  const { cars } = useCars();
  
  const branchCars: (FullCarDetails & { branchName?: string })[] = useMemo(() => {
    const branchesMap = new Map(BRANCHES.map(b => [b.id, b]));

    let physicalCarsInBranch: Car[];
    if (branchId === 'e-branch') {
        const allowedBranchIds = new Set(
            BRANCHES
                .filter(b => E_BRANCH_VISIBLE_REGIONS.includes(b.region))
                .map(b => b.id)
        );
        physicalCarsInBranch = cars.filter(c => c.available && allowedBranchIds.has(c.branchId));
    } else {
        physicalCarsInBranch = cars.filter(c => c.branchId === branchId);
    }


    return physicalCarsInBranch.map((car): (FullCarDetails & { branchName?: string }) | null => {
        const carBranch = branchesMap.get(car.branchId);

        return {
            ...car,
            make: car.make || 'غير محدد',
            model: car.model || 'غير محدد',
            year: car.year || 2023,
            category: car.category || 'غير محدد',
            daily_price: car.dailyPrice || car.daily_price || 0,
            weekly_price: car.weeklyPrice || car.weekly_price || 0,
            monthly_price: car.monthlyPrice || car.monthly_price || 0,
            images: car.images || ['https://via.placeholder.com/400x300?text=No+Image'],
            branchName: branchId === 'e-branch' ? carBranch?.name : undefined,
        };
    }).filter((c): c is (FullCarDetails & { branchName?: string }) => c !== null);
  }, [branchId, cars]);

  const availableYears = useMemo(() => {
    const years = new Set(branchCars.map(car => car.year));
    return Array.from(years).sort((a, b) => b - a); // Sort years descending
  }, [branchCars]);

  const processedCars = useMemo(() => {
    let cars = [...branchCars];

    // Apply category filter
    if (categoryFilter !== 'all') {
        cars = cars.filter(car => car.category === categoryFilter);
    }

    // Apply year filter
    if (yearFilter !== 'all') {
        cars = cars.filter(car => car.year.toString() === yearFilter);
    }

    // Apply sorting
    switch (sortOrder) {
        case 'price_asc':
            cars.sort((a, b) => a.daily_price - b.daily_price);
            break;
        case 'price_desc':
            cars.sort((a, b) => b.daily_price - a.daily_price);
            break;
        default:
            // Default sort (e.g., by model year or make) can be added here
            break;
    }

    return cars;
  }, [branchCars, categoryFilter, yearFilter, sortOrder]);


  useEffect(() => {
    const currentBranch = BRANCHES.find(b => b.id === branchId) || null;
    setBranch(currentBranch);
  }, [branchId]);

  const handleBook = (car: FullCarDetails) => {
    setSelectedCar(car);
    setBookingModalOpen(true);
  };
  
  const handleConfirmBooking = async (bookingData: Omit<Booking, 'id' | 'bookingNumber' | 'status'>) => {
    try {
      console.log('Sending booking data:', bookingData); // Debug log
      await addBooking(bookingData);
      setBookingModalOpen(false);
      setConfirmationOpen(true);
    } catch (error) {
      console.error('Error creating booking:', error);
      // Log more details if available
      if (error.response && error.response.data) {
        console.error('Server error details:', error.response.data);
        alert('حدث خطأ أثناء إنشاء الحجز: ' + (error.response.data.msg || error.response.data.message || 'خطأ غير معروف'));
      } else {
        alert('حدث خطأ أثناء إنشاء الحجز. يرجى المحاولة مرة أخرى.');
      }
    }
  }
  
  if (!branch) {
    return <div>الفرع غير موجود.</div>;
  }

  return (
    <div>
      <Link to="/branches" className="inline-flex items-center text-orange-600 hover:text-orange-800 mb-4 group transition-colors duration-200">
        <span>العودة لاختيار فرع آخر</span>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ms-2 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </Link>
      <h1 className="text-4xl font-extrabold mb-2">السيارات المتاحة في {branch.name}</h1>
      <p className="text-lg text-gray-500 mb-8">تصفح أسطولنا واختر ما يناسبك.</p>
      
      <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select id="categoryFilter" label="تصفية حسب الفئة" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">الكل</option>
            <option value="سيدان">سيدان</option>
            <option value="SUV">SUV</option>
            <option value="اقتصادية">اقتصادية</option>
            <option value="شاحنة">شاحنة</option>
        </Select>
         <Select id="yearFilter" label="تصفية حسب السنة" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="all">كل السنوات</option>
            {availableYears.map(year => (
                <option key={year} value={year}>{year}</option>
            ))}
        </Select>
        <Select id="sortOrder" label="ترتيب حسب" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="default">افتراضي</option>
            <option value="price_asc">السعر: من الأقل للأعلى</option>
            <option value="price_desc">السعر: من الأعلى للأقل</option>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {processedCars.map(car => (
          <CarCard key={car._id} car={car} onBook={handleBook} />
        ))}
        {processedCars.length === 0 && <p>لا توجد سيارات مطابقة لمعايير البحث.</p>}
      </div>

      {selectedCar && (
        <Modal isOpen={isBookingModalOpen} onClose={() => setBookingModalOpen(false)} title={user ? `حجز ${selectedCar.make} ${selectedCar.model}` : "تسجيل الدخول للمتابعة"}>
          <BookingForm car={selectedCar} onClose={() => setBookingModalOpen(false)} onConfirm={handleConfirmBooking} />
        </Modal>
      )}

       <Modal isOpen={isConfirmationOpen} onClose={() => setConfirmationOpen(false)} title="تم استلام طلبك">
          <div className="text-center">
            <p className="text-lg">شكراً لك! تم إرسال طلب الحجز بنجاح.</p>
            <p className="text-gray-600 mt-2">سيتم التواصل معك للتأكيد. يمكنك متابعة حالة الحجز من صفحتك الشخصية.</p>
          </div>
        </Modal>
    </div>
  );
};

export default CarsPage;