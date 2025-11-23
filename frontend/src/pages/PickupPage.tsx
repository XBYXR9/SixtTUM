import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchBooking, BookingDetails } from '../api/booking';
import { blinkCar, lockCar, unlockCar } from '../api/backendApi';
import './BookingSummaryPage.css';

export default function PickupPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    async function load() {
      if (!bookingId) return;
      setLoading(true);
      setError('');
      try {
        const data = await fetchBooking(bookingId);
        setBooking(data);
      } catch (err: any) {
        setError(err?.message || 'Could not load booking');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [bookingId]);

  const performAction = async (label: string, fn: () => Promise<any>) => {
    if (!bookingId) return;
    setActionLoading(label);
    setActionMessage('');
    try {
      await fn();
      setActionMessage(`${label} succeeded for booking ${bookingId}.`);
    } catch (err: any) {
      setActionMessage(err?.message || `${label} failed.`);
    } finally {
      setActionLoading('');
    }
  };

  const vehicleName = booking?.vehicle?.name || booking?.vehicle?.model || 'Vehicle';
  const location = booking?.pickupLocation || booking?.trip?.start || 'Pickup location TBD';
  const dates = booking?.trip?.start || booking?.trip?.durationDays ? `${booking?.trip?.durationDays || ''} days` : '';

  return (
    <div className="card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Pick-up</p>
          <h2>Control your vehicle</h2>
          <p className="muted">Interact with the campus car once your booking is completed.</p>
        </div>
        {bookingId && <div className="pill">Booking {bookingId}</div>}
      </div>

      {loading && <p className="muted">Loading booking…</p>}
      {error && <div className="inline-error">{error}</div>}

      {booking && (
        <div className="summary-card">
          <div className="summary-row">
            <h3>{vehicleName}</h3>
            <span className="pill">Ready</span>
          </div>
          <p className="muted">Location: {location}</p>
          <p className="muted">{dates}</p>

          <div className="summary-actions">
            <button
              type="button"
              disabled={actionLoading === 'Locking'}
              onClick={() => performAction('Locking', lockCar)}
            >
              {actionLoading === 'Locking' ? 'Locking…' : 'Lock car'}
            </button>
            <button
              type="button"
              disabled={actionLoading === 'Unlocking'}
              onClick={() => performAction('Unlocking', unlockCar)}
            >
              {actionLoading === 'Unlocking' ? 'Unlocking…' : 'Unlock car'}
            </button>
            <button
              type="button"
              disabled={actionLoading === 'Blinking'}
              onClick={() => performAction('Blinking', blinkCar)}
            >
              {actionLoading === 'Blinking' ? 'Blinking…' : 'Blink car'}
            </button>
          </div>
        </div>
      )}

      {actionMessage && <div className="inline-success">{actionMessage}</div>}
    </div>
  );
}
