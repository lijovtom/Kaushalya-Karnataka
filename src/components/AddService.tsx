import React, { useState } from 'react';
import { collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Service } from '../types';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface AddServiceProps {
  profile: UserProfile;
  onBack: () => void;
}

const CATEGORIES = ['Electrician', 'Plumber', 'Carpenter', 'Painter', 'Cleaner', 'Mechanic'];

export default function AddService({ profile, onBack }: AddServiceProps) {
  const [serviceName, setServiceName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName || !price || !category) {
      return toast.error('Please fill all required fields');
    }

    setLoading(true);
    const serviceId = crypto.randomUUID();
    try {
      const newService: Service = {
        serviceId,
        userId: profile.userId,
        serviceName,
        price: parseFloat(price),
        category,
        description
      };

      await setDoc(doc(db, 'services', serviceId), newService);
      toast.success('Service added successfully');
      onBack();
    } catch (error: any) {
      handleFirestoreError(error, OperationType.CREATE, `services/${serviceId}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      <header className="px-6 py-6 border-b border-gray-100 flex items-center space-x-4">
        <button onClick={onBack} className="text-gray-500">
          <ArrowLeft size={24} />
        </button>
        <h2 className="text-xl font-bold text-gray-900">Add New Service</h2>
      </header>

      <form onSubmit={handleSubmit} className="px-6 py-8 space-y-6 overflow-y-auto">
        <div>
          <label className="block text-sm font-medium text-gray-700">Service Name</label>
          <input
            type="text"
            required
            className="mt-1 block w-full px-4 py-3 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
            placeholder="e.g. Ceiling Fan Installation"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Price (₹)</label>
          <input
            type="number"
            required
            className="mt-1 block w-full px-4 py-3 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
            placeholder="500"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <select
            className="mt-1 block w-full px-4 py-3 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 transition-all bg-white"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description (Optional)</label>
          <textarea
            rows={4}
            className="mt-1 block w-full px-4 py-3 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600 transition-all resize-none"
            placeholder="Briefly describe the service and what's included..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-2xl shadow-lg ring-offset-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-all uppercase tracking-widest"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <CheckCircle size={20} className="mr-2" />
              Save Service
            </>
          )}
        </button>
      </form>
    </div>
  );
}
