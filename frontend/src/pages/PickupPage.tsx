import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchBooking, BookingDetails } from '../api/booking';
import { blinkCar, lockCar, unlockCar } from '../api/backendApi';
import { buildPickupTotals, formatMoney } from '../utils/pricing';
import './BookingSummaryPage.css';

export default function PickupPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [carConfirmed, setCarConfirmed] = useState(false);
  const [protectionConfirmed, setProtectionConfirmed] = useState(false);
  const [addonsConfirmed, setAddonsConfirmed] = useState(false);

  useEffect(() => {
    async function load() {
      if (!bookingId) return;
      setLoading(true);
      setError('');
      try {
        const data = await fetchBooking(bookingId);
        setBooking(data);
        setCarConfirmed(false);
        setProtectionConfirmed(!data?.protection);
        setAddonsConfirmed(!data?.addons || data.addons.length === 0);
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
  const totals = useMemo(
    () => buildPickupTotals({ vehicle: booking?.vehicle, protection: booking?.protection, addons: booking?.addons }),
    [booking?.addons, booking?.protection, booking?.vehicle],
  );
  const allConfirmed = carConfirmed && protectionConfirmed && addonsConfirmed;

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
        <>
          <div className="summary-card">
            <div className="summary-row">
              <h3>{vehicleName}</h3>
              <span className="pill">Ready</span>
            </div>
            <p className="muted">Location: {location}</p>
            <p className="muted">{dates}</p>
            {totals.discountPercentage && (
              <div className="highlight-box">
                <strong>{totals.discountPercentage}% pickup discount</strong>
                <p className="muted" style={{ margin: 0 }}>
                  Campus pickups receive a reduced total — now {formatMoney(totals.discounted)} (was {formatMoney(totals.original)}).
                </p>
              </div>
            )}
          </div>

          <div className="confirmation-grid">
            <div className="confirmation-card">
              <div className="summary-row">
                <div>
                  <p className="eyebrow">Car selection</p>
                  <h4>{vehicleName}</h4>
                  <p className="muted">{booking?.vehicle?.category || booking?.vehicle?.class || 'Category pending'}</p>
                </div>
                <button type="button" className="ghost" onClick={() => setCarConfirmed(true)} disabled={carConfirmed}>
                  {carConfirmed ? 'Confirmed' : 'Confirm'}
                </button>
              </div>
              <p className="muted">Seats: {booking?.vehicle?.seats || '—'} • Transmission: {booking?.vehicle?.transmission || '—'}</p>
            </div>

            <div className="confirmation-card">
              <div className="summary-row">
                <div>
                  <p className="eyebrow">Protection</p>
                  <h4>{booking?.protection?.name || 'Standard coverage'}</h4>
                  <p className="muted">{booking?.protection?.description || 'Saved with your booking.'}</p>
                </div>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setProtectionConfirmed(true)}
                  disabled={protectionConfirmed}
                >
                  {protectionConfirmed ? 'Confirmed' : 'Confirm'}
                </button>
              </div>
            </div>

            <div className="confirmation-card">
              <div className="summary-row">
                <div>
                  <p className="eyebrow">Add-ons</p>
                  <h4>{booking?.addons?.length ? `${booking.addons.length} selected` : 'No add-ons added'}</h4>
                  {booking?.addons?.length ? (
                    <ul className="muted addon-list">
                      {booking.addons.map((addon) => (
                        <li key={addon.id}>{addon.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">You skipped add-ons, so nothing extra to review.</p>
                  )}
                </div>
                <button type="button" className="ghost" onClick={() => setAddonsConfirmed(true)} disabled={addonsConfirmed}>
                  {addonsConfirmed ? 'Confirmed' : 'Confirm'}
                </button>
              </div>
              {totals.discountPercentage && (
                <p className="muted" style={{ marginBottom: 0 }}>
                  Add-ons keep your discounted car price locked in for pickup.
                </p>
              )}
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-row">
              <div>
                <p className="eyebrow">Car controls</p>
                <h3>Ready when you are</h3>
                {!allConfirmed && <p className="muted">Confirm your selections first to enable remote actions.</p>}
              </div>
            </div>

            <div className="summary-actions">
              <button
                type="button"
                disabled={actionLoading === 'Locking' || !allConfirmed}
                onClick={() => performAction('Locking', lockCar)}
              >
                {actionLoading === 'Locking' ? 'Locking…' : 'Lock car'}
              </button>
              <button
                type="button"
                disabled={actionLoading === 'Unlocking' || !allConfirmed}
                onClick={() => performAction('Unlocking', unlockCar)}
              >
                {actionLoading === 'Unlocking' ? 'Unlocking…' : 'Unlock car'}
              </button>
              <button
                type="button"
                disabled={actionLoading === 'Blinking' || !allConfirmed}
                onClick={() => performAction('Blinking', blinkCar)}
              >
                {actionLoading === 'Blinking' ? 'Blinking…' : 'Blink car'}
              </button>
            </div>
          </div>
        </>
      )}

      {actionMessage && <div className="inline-success">{actionMessage}</div>}
    </div>
  );
}
