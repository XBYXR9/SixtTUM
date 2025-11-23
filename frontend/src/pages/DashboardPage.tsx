import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookingDetails, listCompletedBookings } from '../api/booking';
import './BookingSummaryPage.css';

export default function DashboardPage() {
  const [bookings, setBookings] = useState<BookingDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await listCompletedBookings();
        setBookings(data.bookings || []);
      } catch (err: any) {
        setError(err?.message || 'Could not load bookings');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const renderCard = (booking: BookingDetails) => {
    const vehicleName = booking.vehicle?.name || booking.vehicle?.model || 'Vehicle';
    const status = booking.status || 'Completed';
    const location = booking.pickupLocation || booking.trip?.start || 'Pickup TBD';
    const dates = booking.trip?.durationDays
      ? `${booking.trip.durationDays} days`
      : booking.trip?.start || 'Dates TBD';

    return (
      <div key={booking.id || booking.bookingId} className="summary-card">
        <div className="summary-row">
          <h3>{vehicleName}</h3>
          <span className="pill">{status}</span>
        </div>
        <p className="muted">Booking ID: {booking.id || booking.bookingId}</p>
        <p className="muted">{location}</p>
        <p className="muted">{dates}</p>
        <div className="summary-actions">
          <button
            type="button"
            onClick={() => navigate(`/booking/${booking.id || booking.bookingId}/pickup`)}
          >
            Go to pick-up
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h2>Completed bookings</h2>
          <p className="muted">Review your finished reservations and start the pick-up process.</p>
        </div>
      </div>

      {loading && <p className="muted">Loading bookings…</p>}
      {error && <div className="inline-error">{error}</div>}

      {!loading && bookings.length === 0 && <p className="muted">No completed bookings yet.</p>}

      <div className="summary-grid">{bookings.map(renderCard)}</div>
    </div>
  );
}
