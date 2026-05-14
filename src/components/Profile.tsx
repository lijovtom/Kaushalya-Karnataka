import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc, setDoc, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, uploadBytesResumable, getDownloadURL, uploadString } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import { db, storage, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Service, PortfolioItem, Review } from '../types';
import { ArrowLeft, Star, MapPin, Image as ImageIcon, Camera, CheckCircle, MessageSquare, Phone } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { formatCurrency } from '../lib/utils';
import { format } from 'date-fns';
import BookingModal from './BookingModal';

interface ProfileProps {
  workerId: string;
  isOwnProfile: boolean;
  currentProfile: UserProfile;
  onBack: () => void;
  onProfileUpdate?: (profile: UserProfile) => void;
}

export default function Profile({ workerId, isOwnProfile, currentProfile, onBack, onProfileUpdate }: ProfileProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'services' | 'portfolio' | 'reviews'>('services');
  
  const [uploading, setUploading] = useState(false);
  const [activeUpload, setActiveUpload] = useState<'portfolio' | 'avatar' | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [localPreviews, setLocalPreviews] = useState<{ id: string; url: string; uploading: boolean }[]>([]);

  useEffect(() => {
    const fetchProfileData = async () => {
      setLoading(true);
      try {
        const profileDoc = await getDoc(doc(db, 'users', workerId));
        if (profileDoc.exists()) {
          setProfile(profileDoc.data() as UserProfile);
        }

        // Services
        const servicesQ = query(collection(db, 'services'), where('userId', '==', workerId));
        const servicesSnap = await getDocs(servicesQ);
        setServices(servicesSnap.docs.map(doc => doc.data() as Service));

        // Portfolio
        const portfolioQ = query(collection(db, 'portfolio'), where('userId', '==', workerId));
        const portfolioSnap = await getDocs(portfolioQ);
        const portfolioData = portfolioSnap.docs.map(doc => doc.data() as PortfolioItem);
        setPortfolio(portfolioData.sort((a, b) => b.createdAt - a.createdAt));

        // Reviews
        const reviewsQ = query(collection(db, 'reviews'), where('workerId', '==', workerId));
        const reviewsSnap = await getDocs(reviewsQ);
        const reviewsData = reviewsSnap.docs.map(doc => doc.data() as Review);
        setReviews(reviewsData.sort((a, b) => b.createdAt - a.createdAt));

      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `profile_data/${workerId}`);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [workerId]);

  const generateId = () => {
    try {
      return crypto.randomUUID();
    } catch {
      return Math.random().toString(36).substring(2) + Date.now().toString(36);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];
    
    // Size check - 3MB limit for faster processing
    if (file.size > 3 * 1024 * 1024) {
      toast.error('File too large for your network. Max 3MB.');
      return;
    }

    const inputElement = e.target;
    const imageId = generateId();
    
    // Create local preview immediately
    const localUrl = URL.createObjectURL(file);
    setLocalPreviews(prev => [{ id: imageId, url: localUrl, uploading: true }, ...prev]);
    
    setUploading(true);
    setActiveUpload('portfolio');
    setUploadProgress(0);

    try {
      const storageRef = ref(storage, `portfolio/${auth.currentUser?.uid}/${imageId}`);
      
      toast.loading('Processing...', { id: 'upload-toast' });
      
      let fileToUpload = file;
      try {
        const options = {
          maxSizeMB: 0.04,
          maxWidthOrHeight: 500,
          useWebWorker: false,
          initialQuality: 0.4
        };
        fileToUpload = await imageCompression(file, options);
      } catch (compressionError) {
        console.warn('Compression failed');
      }

      toast.loading('Finalizing...', { id: 'upload-toast' });
      
      if (!auth.currentUser) {
         throw new Error('Please sign in again.');
      }

      const toBase64 = (f: File | Blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(f);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
      });

      const base64data = await toBase64(fileToUpload);
      
      let url = '';
      const uploadWithTimeout = async () => {
        try {
          const snapshot = await uploadString(storageRef, base64data, 'data_url');
          return await getDownloadURL(snapshot.ref);
        } catch (e: any) {
          console.warn('Storage upload failed, attempting fallback:', e.message);
          return base64data; // Immediate fallback
        }
      };

      const timeoutPromise = new Promise<string>((_, reject) => 
        setTimeout(() => reject(new Error('timeout')), 55000)
      );

      try {
        toast.loading('Uploading...', { id: 'upload-toast' });
        url = await Promise.race([uploadWithTimeout(), timeoutPromise]);
      } catch (storageError: any) {
        if (storageError.message === 'timeout') {
          console.warn('Storage timed out, using direct save');
          url = base64data;
        } else {
          throw storageError;
        }
      }
      
      const newItem: PortfolioItem = {
        imageId,
        userId: auth.currentUser.uid,
        imageUrl: url,
        createdAt: Date.now()
      };

      await setDoc(doc(db, 'portfolio', imageId), newItem);
      
      setPortfolio(prev => [newItem, ...prev]);
      setLocalPreviews(prev => prev.filter(p => p.id !== imageId));
      toast.success('Added to portfolio!', { id: 'upload-toast' });
    } catch (error: any) {
      console.error('Portfolio Upload Error Details:', error);
      setLocalPreviews(prev => prev.filter(p => p.id !== imageId));
      
      if (error.message?.includes('permissions') || error.code?.includes('permission-denied')) {
        handleFirestoreError(error, OperationType.CREATE, `portfolio/${imageId}`);
      }
      
      let message = 'Connection failed. Try a smaller image.';
      if (error.code === 'storage/unauthorized' || error.message?.includes('permission')) {
        message = 'Access denied. Please ensure you are signed in.';
      } else if (error.message === 'timeout') {
        message = 'Upload timed out. Connection too slow.';
      } else if (error.message) {
        message = error.message;
      }
      toast.error(message, { duration: 5000 });
    } finally {
      setUploading(false);
      setActiveUpload(null);
      setUploadProgress(0);
      if (inputElement) inputElement.value = '';
      setTimeout(() => URL.revokeObjectURL(localUrl), 3000);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !profile) return;
    const file = e.target.files[0];
    const inputElement = e.target;
    
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image too large. Max 2MB.');
      return;
    }

    setUploading(true);
    setActiveUpload('avatar');

    try {
      const imageId = generateId();
      const storageRef = ref(storage, `avatars/${auth.currentUser?.uid}/${imageId}`);
      toast.loading('Preparing...', { id: 'avatar-toast' });
      
      let fileToUpload = file;
      try {
        const options = {
          maxSizeMB: 0.015, // Ultra-tiny (15KB)
          maxWidthOrHeight: 120, // Smallest reasonable size
          useWebWorker: false,
          initialQuality: 0.4
        };
        fileToUpload = await imageCompression(file, options);
      } catch (compressionError) {
        console.warn('Avatar compression failed');
      }

      const toBase64 = (f: File | Blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(f);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
      });

      const base64data = await toBase64(fileToUpload);
      toast.loading('Updating...', { id: 'avatar-toast' });
      
      let url = '';
      const uploadWithTimeout = async () => {
        try {
          const snapshot = await uploadString(storageRef, base64data, 'data_url');
          return await getDownloadURL(snapshot.ref);
        } catch (e: any) {
          console.warn('Avatar Storage failed, using fallback:', e.message);
          return base64data;
        }
      };

      const timeoutPromise = new Promise<string>((_, reject) => 
        setTimeout(() => reject(new Error('timeout')), 55000)
      );

      try {
        url = await Promise.race([uploadWithTimeout(), timeoutPromise]);
      } catch (storageError: any) {
        console.warn('Avatar storage slow, using direct save');
        url = base64data;
      }

      const updatedProfile = { ...profile, avatarUrl: url };
      await setDoc(doc(db, 'users', auth.currentUser!.uid), updatedProfile);
      setProfile(updatedProfile);
      if (onProfileUpdate) onProfileUpdate(updatedProfile);
      toast.success('Photo updated!', { id: 'avatar-toast' });
    } catch (error: any) {
      console.error('Avatar Update Error:', error);
      if (error.message?.includes('permissions')) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser?.uid}`);
      }
      toast.error('Update failed.');
    } finally {
      setUploading(false);
      setActiveUpload(null);
      if (inputElement) inputElement.value = '';
    }
  };

  const handleHire = () => {
    setShowBookingModal(true);
  };

  const submitReview = async () => {
    if (rating === 0) return toast.error('Please select a rating');
    setSubmittingReview(true);
    try {
      const reviewId = crypto.randomUUID();
      const newReview: Review = {
        reviewId,
        workerId,
        userId: currentProfile.userId,
        userName: currentProfile.name,
        rating,
        comment,
        createdAt: Date.now()
      };
      await setDoc(doc(db, 'reviews', reviewId), newReview);
      setReviews([newReview, ...reviews]);
      setRating(0);
      setComment('');
      toast.success('Review submitted!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'reviews');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const avgRating = reviews.length > 0 
    ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)
    : 'New';

  return (
    <div className="flex flex-col h-full bg-gray-100 overflow-y-auto">
      {/* Header Image Area */}
      <div className="relative h-48 bg-indigo-600">
        <button 
          onClick={onBack}
          className="absolute top-6 left-6 z-10 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="absolute -bottom-12 left-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl border-4 border-white overflow-hidden bg-gray-100 shadow-xl">
              <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
              {isOwnProfile && uploading && activeUpload === 'avatar' && (
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center">
                  <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-1" />
                  <span className="text-[10px] font-bold text-white">{uploadProgress}%</span>
                </div>
              )}
            </div>
            {isOwnProfile && (
              <label className="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 rounded-xl border-2 border-white flex items-center justify-center text-white cursor-pointer hover:bg-indigo-700 transition-colors shadow-lg">
                <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
                <Camera size={16} />
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="mt-16 px-6 pb-24">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900">{profile.name}</h2>
            <div className="flex flex-wrap gap-4 mt-3">
              <div className="flex items-center text-sm text-gray-500">
                <MapPin size={14} className="mr-1 text-indigo-500" />
                <span>Bengaluru, Karnataka</span>
              </div>
              {profile.phone && (
                <div className="flex items-center text-sm text-gray-500">
                  <Phone size={14} className="mr-1 text-indigo-500" />
                  <span>{profile.phone}</span>
                </div>
              )}
            </div>
            {profile.bio && (
              <p className="mt-4 text-sm text-gray-600 leading-relaxed italic border-l-4 border-indigo-100 pl-3">
                {profile.bio}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end ml-4">
            <div className="flex items-center bg-yellow-400 text-white px-2 py-1 rounded-lg text-sm font-bold shadow-sm">
              <Star size={14} className="mr-1 fill-white" />
              {avgRating}
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 mt-1">{reviews.length} reviews</span>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center text-xs text-gray-500 mb-1">
            <MessageSquare size={12} className="mr-1 text-indigo-400" /> Professional Email
          </div>
          <p className="text-sm font-medium text-gray-900">{profile.email}</p>
        </div>

        {/* Recent Works Section */}
        {portfolio.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Recent Works</h3>
              <button 
                onClick={() => setActiveTab('portfolio')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
              >
                View All
              </button>
            </div>
            <div className="flex space-x-3 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
              {portfolio.slice(0, 5).map((item) => (
                <div 
                  key={item.imageId} 
                  className="flex-shrink-0 w-32 h-32 rounded-xl overflow-hidden bg-gray-100 shadow-sm"
                  onClick={() => setActiveTab('portfolio')}
                >
                  <img src={item.imageUrl} alt="Recent work" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        {!isOwnProfile && currentProfile.role === 'customer' && (
          <button 
            onClick={handleHire}
            className="w-full mt-6 bg-indigo-600 text-white py-4 rounded-2xl font-bold uppercase tracking-widest shadow-lg shadow-indigo-100 active:scale-[0.98] transition-transform"
          >
            Hire Me Now
          </button>
        )}

        {/* Tabs */}
        <div className="mt-8 flex border-b border-gray-100">
          <button 
            onClick={() => setActiveTab('services')}
            className={`flex-1 pb-4 text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'services' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-400'}`}
          >
            Services
          </button>
          <button 
            onClick={() => setActiveTab('portfolio')}
            className={`flex-1 pb-4 text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'portfolio' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-400'}`}
          >
            Portfolio
          </button>
          <button 
            onClick={() => setActiveTab('reviews')}
            className={`flex-1 pb-4 text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'reviews' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-400'}`}
          >
            Reviews
          </button>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'services' && (
            <div className="space-y-4">
              {services.length > 0 ? (
                services.map(service => (
                  <div key={service.serviceId} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
                    <div>
                      <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded uppercase tracking-wider">{service.category}</span>
                      <h4 className="font-bold text-gray-900 mt-1">{service.serviceName}</h4>
                      <p className="text-xs text-gray-500 mt-1">{service.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900 text-lg">{formatCurrency(service.price)}</p>
                      <p className="text-[9px] text-gray-400 uppercase tracking-tighter">Starting at</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-400 text-sm italic">No services listed yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="grid grid-cols-2 gap-4">
              {isOwnProfile && (
                <label className="relative aspect-square rounded-2xl border-2 border-dashed border-indigo-200 flex flex-col items-center justify-center cursor-pointer hover:bg-indigo-50 transition-all overflow-hidden group">
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                  {uploading && activeUpload === 'portfolio' ? (
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2" />
                      <span className="text-[10px] font-bold text-indigo-600">{uploadProgress}%</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                        <Camera size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-2">Add Photo</span>
                    </>
                  )}
                </label>
              )}
              
              {/* Local Previews */}
              {localPreviews.map(preview => (
                <div key={preview.id} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 shadow-sm opacity-60">
                  <img src={preview.url} alt="Uploading..." className="w-full h-full object-cover grayscale blur-[1px]" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/10">
                    <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mb-1" />
                    <span className="text-[8px] font-bold text-indigo-700 uppercase">Wait...</span>
                  </div>
                </div>
              ))}

              {portfolio.map(item => (
                <div key={item.imageId} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-200 shadow-sm hover:shadow-md transition-shadow">
                  <img src={item.imageUrl} alt="Portfolio" className="w-full h-full object-cover" />
                </div>
              ))}
              {portfolio.length === 0 && !isOwnProfile && (
                <div className="col-span-2 text-center py-12">
                  <p className="text-gray-400 text-sm italic">No portfolio photos yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {!isOwnProfile && currentProfile.role === 'customer' && (
                <div className="bg-white p-5 rounded-3xl border border-indigo-100 shadow-sm space-y-4 mb-8">
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Rate this worker</h4>
                  <div className="flex space-x-2">
                    {[1, 2, 3, 4, 5].map(i => (
                      <button key={i} onClick={() => setRating(i)}>
                        <Star size={24} className={i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="w-full p-3 bg-gray-50 rounded-xl text-sm border-none outline-none focus:ring-1 focus:ring-indigo-200 resize-none"
                    placeholder="Share your experience..."
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <button 
                    onClick={submitReview}
                    disabled={submittingReview}
                    className="w-full py-3 bg-gray-900 text-white rounded-xl text-xs font-bold uppercase tracking-widest disabled:opacity-50"
                  >
                    {submittingReview ? 'Submitting...' : 'Post Review'}
                  </button>
                </div>
              )}

              {reviews.map(review => (
                <div key={review.reviewId} className="space-y-2 last:border-b-0 pb-6 border-b border-gray-100">
                  <div className="flex justify-between items-center">
                    <h5 className="font-bold text-sm text-gray-900">{review.userName}</h5>
                    <span className="text-[10px] text-gray-400 font-medium">
                      {format(review.createdAt, 'MMM d, yyyy')}
                    </span>
                  </div>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map(i => (
                      <Star key={i} size={12} className={i <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'} />
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed italic">"{review.comment}"</p>
                </div>
              ))}
              {reviews.length === 0 && (
                <div className="text-center py-12">
                   <MessageSquare size={32} className="mx-auto text-gray-200 mb-2" />
                  <p className="text-gray-400 text-sm italic">No reviews yet.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showBookingModal && profile && (
        <BookingModal
          workerId={workerId}
          workerName={profile.name}
          workerPhone={profile.phone}
          currentProfile={currentProfile}
          onClose={() => setShowBookingModal(false)}
          onSuccess={() => setShowBookingModal(false)}
        />
      )}
    </div>
  );
}
