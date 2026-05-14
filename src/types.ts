export type UserRole = 'worker' | 'customer';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  bio?: string;
}

export interface Service {
  serviceId: string;
  userId: string;
  serviceName: string;
  price: number;
  category: string;
  description?: string;
}

export interface PortfolioItem {
  imageId: string;
  userId: string;
  imageUrl: string;
  createdAt: number;
}

export interface Review {
  reviewId: string;
  workerId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Booking {
  bookingId: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  workerPhone?: string;
  serviceName: string;
  status: BookingStatus;
  bookingDate: string;
  address: string;
  phone: string;
  createdAt: number;
}
