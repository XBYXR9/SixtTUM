import { ApiError } from './addons';

export interface BookingPriceDetail {
  amount: number;
  currency: string;
  description?: string;
}

export interface BookingPricing {
  basePrice?: BookingPriceDetail;
  protectionPrice?: BookingPriceDetail;
  addonsTotal?: BookingPriceDetail;
  totalPrice?: BookingPriceDetail;
}

export interface BookingDetails {
  id: string;
  vehicle?: any;
  protection?: any;
  addons?: any[];
  pricing?: BookingPricing;
  pickupLocation?: string;
  returnLocation?: string;
  trip?: {
    start?: string;
    end?: string;
    durationDays?: number;
  };
  confirmationNumber?: string;
  appliedOffer?: any;
  behaviorCategory?: string;
  behaviorSummary?: any;
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let details: any;
    try {
      details = await res.json();
    } catch (err) {
      details = await res.text();
    }
    throw new ApiError(details?.error || 'Request failed', res.status, details);
  }
  return res.json();
}

export async function fetchBooking(bookingId: string): Promise<BookingDetails> {
  const res = await fetch(`/api/booking/${bookingId}`);
  return handle<BookingDetails>(res);
}

export async function confirmBooking(bookingId: string): Promise<BookingDetails> {
  const res = await fetch(`/api/booking/${bookingId}/confirm`, { method: 'POST' });
  return handle<BookingDetails>(res);
}

export async function assignVehicle(bookingId: string, vehicleId: string): Promise<BookingDetails> {
  const res = await fetch(`/api/booking/${bookingId}/vehicles/${vehicleId}`, { method: 'POST' });
  return handle<BookingDetails>(res);
}

export async function completeBooking(bookingId: string): Promise<BookingDetails> {
  const res = await fetch(`/api/booking/${bookingId}/complete`, { method: 'POST' });
  return handle<BookingDetails>(res);
}

export async function listCompletedBookings(): Promise<{ bookings: BookingDetails[] }> {
  const res = await fetch('/api/bookings?status=completed');
  return handle<{ bookings: BookingDetails[] }>(res);
}

export async function applyUpsell(bookingId: string, offer: any): Promise<BookingDetails> {
  const res = await fetch(`/api/booking/${bookingId}/upsell`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ offer }),
  });
  return handle<BookingDetails>(res);
}
