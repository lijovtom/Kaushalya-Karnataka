import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, limit, updateDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Service, PortfolioItem, Booking, BookingStatus } from '../types';
import { Search, Plus, LogOut, Briefcase, Users, Star, MapPin, Calendar, Clock, Check, XCircle, Phone } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn, formatCurrency } from '../lib/utils';
import { format } from 'date-fns';

interface DashboardProps {
  profile: UserProfile;
  onNavigate: (screen: 'login' | 'register' | 'dashboard' | 'profile' | 'addService', params?: any) => void;
}

const CATEGORIES = ['All', 'Electrician', 'Plumber', 'Carpenter', 'Painter', 'Cleaner', 'Mechanic'];

export default function Dashboard({ profile, onNavigate }: DashboardProps) {
  const [workers, setWorkers] = useState<UserProfile[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [allPortfolio, setAllPortfolio] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (profile.role === 'customer') {
          // Fetch workers
          let workersData: UserProfile[] = [];
          let servicesData: Service[] = [];
          
          try {
            const workersQuery = query(collection(db, 'users'), where('role', '==', 'worker'));
            const workersSnap = await getDocs(workersQuery);
            workersData = workersSnap.docs.map(doc => doc.data() as UserProfile);
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, 'users');
          }
          
          try {
            const servicesSnap = await getDocs(collection(db, 'services'));
            servicesData = servicesSnap.docs.map(doc => doc.data() as Service);
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, 'services');
          }
          
          try {
            const portfolioSnap = await getDocs(query(collection(db, 'portfolio'), limit(20)));
            const portfolioData = portfolioSnap.docs.map(doc => doc.data() as PortfolioItem);
            setAllPortfolio(portfolioData.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
          } catch (e) {
            console.error("Error fetching portfolio previews", e);
          }
          
          setWorkers(workersData);
          setServices(servicesData);

          // Fetch Customer Bookings
          try {
            const bookingsQ = query(collection(db, 'bookings'), where('customerId', '==', profile.userId));
            const bookingsSnap = await getDocs(bookingsQ);
            const bookingsData = bookingsSnap.docs.map(doc => doc.data() as Booking);
            setBookings(bookingsData.sort((a, b) => b.createdAt - a.createdAt));
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, 'bookings');
          }
        } else {
          // Fetch worker's own services
          try {
            const q = query(collection(db, 'services'), where('userId', '==', profile.userId));
            const querySnapshot = await getDocs(q);
            const servicesData = querySnapshot.docs.map(doc => doc.data() as Service);
            setServices(servicesData);
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, 'services');
          }

          // Fetch Worker Service Requests
          try {
            const bookingsQ = query(collection(db, 'bookings'), where('workerId', '==', profile.userId));
            const bookingsSnap = await getDocs(bookingsQ);
            const bookingsData = bookingsSnap.docs.map(doc => doc.data() as Booking);
            setBookings(bookingsData.sort((a, b) => b.createdAt - a.createdAt));
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, 'bookings');
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  const updateBookingStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status });
      setBookings(bookings.map(b => b.bookingId === bookingId ? { ...b, status } : b));
      toast.success(`Booking ${status}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const getStatusColor = (status: BookingStatus) => {
    switch (status) {
      case 'pending': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'confirmed': return 'bg-green-50 text-green-600 border-green-100';
      case 'completed': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'cancelled': return 'bg-red-50 text-red-600 border-red-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  const filteredWorkers = workers.filter(worker => {
    const matchesSearch = worker.name.toLowerCase().includes(search.toLowerCase());
    const workerServices = services.filter(s => s.userId === worker.userId);
    const matchesCategory = selectedCategory === 'All' || 
      workerServices.some(s => s.category.toLowerCase() === selectedCategory.toLowerCase());
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col h-full bg-gray-100 pb-20">
      {/* Header */}
      <header className="bg-white px-6 py-6 border-b border-gray-100 flex items-center justify-between sticky top-0 z-10">
        <div>
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-widest mb-1">Hello,</p>
          <h2 className="text-xl font-bold text-gray-900">{profile.name.split(' ')[0]}</h2>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => onNavigate('profile', { workerId: profile.userId })}
            className="w-10 h-10 rounded-full border-2 border-indigo-100 overflow-hidden"
          >
            <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
          </button>
          <button 
            onClick={handleLogout}
            className="w-10 h-10 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition-colors"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <div className="px-6 py-6 space-y-6 overflow-y-auto">
        {profile.role === 'customer' ? (
          <>
            {/* Search Bar */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-3 border border-transparent bg-white rounded-2xl shadow-sm focus:ring-2 focus:ring-indigo-600 outline-none placeholder-gray-400 text-sm transition-all"
                placeholder="Search for services or workers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 px-1">Categories</h3>
              <div className="flex space-x-3 overflow-x-auto pb-2 scrollbar-hide">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all border",
                      selectedCategory === cat 
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100" 
                        : "bg-white border-gray-100 text-gray-600 hover:border-indigo-200"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Bookings for Customer */}
            {bookings.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 px-1">My Hired Workers</h3>
                <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
                  {bookings.map(booking => (
                    <div key={booking.bookingId} className="flex-shrink-0 w-64 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Hired</p>
                          <h4 className="font-bold text-gray-900">{booking.workerName}</h4>
                        </div>
                        <span className={cn("text-[9px] font-bold px-2 py-1 rounded-full uppercase border", getStatusColor(booking.status))}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center text-xs text-gray-500">
                        <Calendar size={12} className="mr-1" />
                        {booking.bookingDate}
                      </div>
                      <div className="mt-1 flex items-center text-xs text-gray-500">
                        <Briefcase size={12} className="mr-1" />
                        {booking.serviceName || 'General Service'}
                      </div>
                      {booking.workerPhone && (
                        <div className="mt-2 pt-2 border-t border-gray-50 flex items-center text-[10px] font-bold text-indigo-600">
                          <Phone size={10} className="mr-1" /> Contact: {booking.workerPhone}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Works Slider */}
            {allPortfolio.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 px-1">Recent Works Completed</h3>
                <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
                  {allPortfolio.map(item => {
                    const worker = workers.find(w => w.userId === item.userId);
                    return (
                      <button 
                        key={item.imageId} 
                        onClick={() => worker && onNavigate('profile', { workerId: worker.userId })}
                        className="flex-shrink-0 w-48 group text-left"
                      >
                        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 shadow-sm transition-transform group-hover:scale-[0.98]">
                          <img src={item.imageUrl} alt="Recent Work" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                            <p className="text-white text-[10px] font-bold uppercase truncate">{worker?.name || 'Worker'}</p>
                          </div>
                        </div>
                        {worker && (
                          <div className="flex items-center mt-2 px-1">
                            <img src={worker.avatarUrl} className="w-4 h-4 rounded-full mr-1.5 object-cover" alt="" />
                            <span className="text-[10px] font-medium text-gray-500 truncate">{worker.name}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Workers List */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 px-1">Top Rated Workers</h3>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : filteredWorkers.length > 0 ? (
                filteredWorkers.map(worker => (
                  <button
                    key={worker.userId}
                    onClick={() => onNavigate('profile', { workerId: worker.userId })}
                    className="w-full bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4 hover:border-indigo-200 transition-all text-left"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                      <img src={worker.avatarUrl} alt={worker.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-gray-900 truncate">{worker.name}</h4>
                      <div className="flex items-center text-xs text-gray-500 mt-1">
                        <MapPin size={12} className="mr-1" />
                        <span>Bengaluru, KA</span>
                      </div>
                      
                      {/* Work Preview */}
                      <div className="flex space-x-1 mt-2">
                        {allPortfolio.filter(p => p.userId === worker.userId).slice(0, 3).map(p => (
                          <div key={p.imageId} className="w-8 h-8 rounded-md overflow-hidden bg-gray-100">
                            <img src={p.imageUrl} alt="Work" className="w-full h-full object-cover opacity-80" />
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center mt-2">
                        <div className="flex items-center bg-yellow-50 text-yellow-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
                          <Star size={10} className="mr-1 fill-yellow-400 text-yellow-400" />
                          4.8
                        </div>
                        <span className="text-[10px] text-gray-400 ml-2">120+ reviews</span>
                      </div>
                    </div>
                    <div className="text-indigo-600 font-bold text-xl leading-none">&rarr;</div>
                  </button>
                ))
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No workers found matching your search.</p>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Worker Dashboard Header */}
            <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-200">
              <p className="text-indigo-100 text-xs font-medium uppercase tracking-wider mb-2">Service Stats</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-3xl font-bold">{services.length}</h4>
                  <p className="text-indigo-200 text-xs mt-1">Total Services</p>
                </div>
                <div>
                  <h4 className="text-3xl font-bold">45</h4>
                  <p className="text-indigo-200 text-xs mt-1">Jobs Completed</p>
                </div>
              </div>
              <button 
                onClick={() => onNavigate('profile', { workerId: profile.userId })}
                className="w-full mt-4 bg-white/20 backdrop-blur-md text-white py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-white/30 transition-all border border-white/20"
              >
                View Public Profile & Bio
              </button>
            </div>

            {/* Service Requests for Worker */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-gray-900">Service Requests</h3>
                <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded text-[10px] font-bold">
                  {bookings.filter(b => b.status === 'pending').length} NEW
                </span>
              </div>
              
              {bookings.length > 0 ? (
                <div className="space-y-3">
                  {bookings.map(booking => (
                    <div key={booking.bookingId} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                            {booking.customerName.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900">{booking.customerName}</h4>
                            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Client</p>
                          </div>
                        </div>
                        <span className={cn("text-[9px] font-bold px-2 py-1 rounded-md uppercase border", getStatusColor(booking.status))}>
                          {booking.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter block text-right">Service Date</label>
                          <div className="flex items-center justify-end text-xs font-bold text-gray-700">
                            <Calendar size={12} className="mr-1 text-indigo-400" />
                            {booking.bookingDate}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter block">Contact</label>
                          <div className="flex items-center text-xs font-bold text-gray-700">
                            <Clock size={12} className="mr-1 text-indigo-400" />
                            {booking.phone}
                          </div>
                        </div>
                      </div>

                      <div className="bg-gray-50 p-3 rounded-xl mb-4">
                        <div className="flex items-start">
                          <MapPin size={12} className="mt-0.5 mr-2 text-gray-400" />
                          <p className="text-[11px] text-gray-600 leading-tight italic">{booking.address}</p>
                        </div>
                      </div>

                      {booking.status === 'pending' && (
                        <div className="flex space-x-3">
                          <button 
                            onClick={() => updateBookingStatus(booking.bookingId, 'cancelled')}
                            className="flex-1 py-2.5 rounded-xl border border-red-100 text-red-500 text-[10px] font-bold uppercase tracking-widest hover:bg-red-50 transition-colors flex items-center justify-center"
                          >
                            <XCircle size={14} className="mr-1" /> Decline
                          </button>
                          <button 
                            onClick={() => updateBookingStatus(booking.bookingId, 'confirmed')}
                            className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-green-700 transition-shadow shadow-md shadow-green-100 flex items-center justify-center"
                          >
                            <Check size={14} className="mr-1" /> Accept
                          </button>
                        </div>
                      )}

                      {booking.status === 'confirmed' && (
                        <button 
                          onClick={() => updateBookingStatus(booking.bookingId, 'completed')}
                          className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-700 transition-shadow shadow-md shadow-indigo-100 flex items-center justify-center"
                        >
                          <Check size={14} className="mr-1" /> Mark as Completed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white p-8 rounded-3xl border border-dashed border-gray-200 text-center">
                  <Clock size={32} className="mx-auto text-gray-200 mb-2" />
                  <p className="text-gray-400 text-sm italic">No service requests yet.</p>
                </div>
              )}
            </div>

            {/* Service Controls */}
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-gray-900">Your Services</h3>
              <button 
                onClick={() => onNavigate('addService')}
                className="text-indigo-600 flex items-center text-xs font-bold uppercase tracking-wider"
              >
                <Plus size={16} className="mr-1" />
                Add New
              </button>
            </div>

            {/* Worker's Services List */}
            <div className="space-y-4">
              {loading ? (
                <div className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
              ) : services.length > 0 ? (
                services.map(service => (
                  <div 
                    key={service.serviceId}
                    className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full uppercase tracking-wider">
                          {service.category}
                        </span>
                        <h4 className="font-bold text-gray-900 mt-2">{service.serviceName}</h4>
                      </div>
                      <div className="text-lg font-bold text-gray-900">
                        {formatCurrency(service.price)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2">{service.description || 'Professional quality work guaranteed.'}</p>
                    <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
                      <button className="text-xs font-bold text-gray-400 uppercase tracking-wider hover:text-red-500 transition-colors">Delete</button>
                      <button className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Edit Details</button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-3xl border-2 border-dashed border-gray-200">
                  <Briefcase size={40} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 text-sm">You haven't listed any services yet.</p>
                  <button 
                    onClick={() => onNavigate('addService')}
                    className="mt-4 text-indigo-600 font-bold text-sm"
                  >
                    Create your first service
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Bottom Nav Mockup */}
      <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-100 px-6 py-4 flex items-center justify-around z-20">
        <button className="flex flex-col items-center text-indigo-600">
          <Briefcase size={20} />
          <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">Explore</span>
        </button>
        <button className="flex flex-col items-center text-gray-400">
          <Users size={20} />
          <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">Community</span>
        </button>
        <button 
          onClick={() => onNavigate('profile', { workerId: profile.userId })}
          className="flex flex-col items-center text-gray-400"
        >
          <Star size={20} />
          <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">Account</span>
        </button>
      </nav>
    </div>
  );
}
