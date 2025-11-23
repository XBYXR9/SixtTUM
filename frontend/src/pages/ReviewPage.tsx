import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { confirmBooking, fetchBooking } from '../api/booking';
import { useBooking } from '../context/BookingContext';
import './ReviewPage.css';

export default function ReviewPage() {
  const navigate = useNavigate();
  const params = useParams();
  const {
    bookingId: ctxBookingId,
    selectedVehicle,
    selectedProtection,
    selectedAddons,
    setCompletedBooking,
    setSelectedAddons,
  } = useBooking();
  const bookingId = params.bookingId || ctxBookingId || '';
  const [bookingDetails, setBookingDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    async function load() {
      if (!bookingId) return;
      setLoading(true);
      setError(null);
      try {
        const details = await fetchBooking(bookingId);
        setBookingDetails(details);
        if (details?.addons && details.addons.length && !selectedAddons?.length) {
          setSelectedAddons(details.addons);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load booking details');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [bookingId]);

  const totalAddonsAmount = (selectedAddons || []).reduce(
    (sum, addon) => sum + (addon.pricing?.total?.amount || addon.pricing?.displayPrice?.amount || addon.price?.amount || 0),
    0,
  );

  const handleConfirm = async () => {
    setConfirming(true);
    setError(null);
    try {
      const confirmation = await confirmBooking(bookingId);
      setCompletedBooking({ ...bookingDetails, confirmation });
      navigate(`/check-in`);
    } catch (err: any) {
      setError(err?.message || 'Unable to confirm booking');
    } finally {
      setConfirming(false);
    }
  };

  if (!bookingId) {
    return <p className="muted">No booking found. Start again.</p>;
  }

  return (
    <div className="review-grid">
      <div>
        <div className="stage-header">
          <div>
            <p className="eyebrow">Step 7 · Review & Confirm</p>
            <h2>Check everything before confirming</h2>
            <p className="muted">Vehicle, protection, add-ons, and totals summarized below.</p>
          </div>
          <div className="pill">Booking {bookingId}</div>
        </div>

        {loading && <div className="skeleton">Loading booking…</div>}
        {error && <div className="error-banner">{error}</div>}

        <section className="review-card">
          <h3>Vehicle</h3>
          <p className="value">{selectedVehicle?.name || selectedVehicle?.model || 'Vehicle pending'}</p>
          <p className="muted">{selectedVehicle?.brand}</p>
        </section>

        <section className="review-card">
          <h3>Protection</h3>
          <p className="value">{selectedProtection?.name || 'Not chosen yet'}</p>
          {selectedProtection?.description && <p className="muted">{selectedProtection.description}</p>}
        </section>

        <section className="review-card">
          <h3>Add-ons</h3>
          {(selectedAddons || []).length === 0 && <p className="muted">No add-ons selected.</p>}
          {(selectedAddons || []).map((addon) => (
            <div key={addon.id} className="summary-row">
              <span>{addon.name}</span>
              <span>{addon.pricing?.total?.amount || addon.price?.amount || '—'} {addon.pricing?.total?.currency || 'EUR'}</span>
            </div>
          ))}
        </section>
      </div>

      <aside className="review-summary">
        <h4>Price overview</h4>
        <div className="summary-row">
          <span>Vehicle</span>
          <span>{selectedVehicle?.price ? `${selectedVehicle.price} EUR` : '—'}</span>
        </div>
        <div className="summary-row">
          <span>Protection</span>
          <span>{selectedProtection?.price ? `${selectedProtection.price} EUR` : 'Included'}</span>
        </div>
        <div className="summary-row">
          <span>Add-ons</span>
          <span>{totalAddonsAmount.toFixed(2)} EUR</span>
        </div>
        <div className="summary-row total">
          <span>Total</span>
          <span>
            {(
              (selectedVehicle?.price || 0) +
              (Number(selectedProtection?.price) || 0) +
              totalAddonsAmount
            ).toFixed(2)}{' '}
            EUR
          </span>
        </div>

        <div className="actions">
          <button type="button" className="ghost" onClick={() => navigate('/addons')}>
            Back to add-ons
          </button>
          <button type="button" onClick={handleConfirm} disabled={confirming || loading}>
            {confirming ? 'Confirming…' : 'Confirm booking'}
          </button>
        </div>
      </aside>
    </div>
  );
}
