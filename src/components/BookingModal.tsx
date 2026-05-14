import React, { useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { Booking, UserProfile } from '../types';
import { X, Calendar, Phone, MapPin, Briefcase } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface BookingModalProps {
  workerId: string;
  workerName: string;
  workerPhone?: string;
  currentProfile: UserProfile;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BookingModal({ workerId, workerName, workerPhone, currentProfile, onClose, onSuccess }: BookingModalProps) {
  const [serviceName, setServiceName] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [phone, setPhone] = useState(currentProfile.phone || '');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDate || !phone || !address) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    const bookingId = crypto.randomUUID();
    try {
      const newBooking: Booking = {
        bookingId,
        customerId: currentProfile.userId,
        customerName: currentProfile.name,
        workerId,
        workerName,
        workerPhone,
        serviceName,
        status: 'pending',
        bookingDate,
        address,
        phone,
        createdAt: Date.now()
      };

      await setDoc(doc(db, 'bookings', bookingId), newBooking);
      toast.success('Wait for the worker to confirm!');
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="bg-indigo-600 p-6 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">Hire {workerName}</h3>
            <p className="text-indigo-100 text-xs mt-1 font-medium italic">Create a service request</p>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center">
              <Briefcase size={12} className="mr-1 text-indigo-500" /> Service Category / Type
            </label>
            <input
              type="text"
              placeholder="e.g. Electric Work, Plumbing"
              className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-100 text-sm"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center">
              <Calendar size={12} className="mr-1 text-indigo-500" /> Preferred Date
            </label>
            <input
              type="date"
              className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-100 text-sm"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center">
              <Phone size={12} className="mr-1 text-indigo-500" /> Your Contact Phone
            </label>
            <input
              type="tel"
              placeholder="Enter your phone number"
              className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-100 text-sm"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center">
              <MapPin size={12} className="mr-1 text-indigo-500" /> Service Location / Address
            </label>
            <textarea
              placeholder="Provide full address"
              className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-100 text-sm resize-none"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold uppercase tracking-widest shadow-lg shadow-indigo-100 active:scale-[0.98] transition-transform disabled:opacity-50 mt-4"
          >
            {submitting ? 'Sending Request...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  );
}
