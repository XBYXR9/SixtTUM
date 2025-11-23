import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { confirmBooking, fetchBooking } from '../api/booking';
import { useBooking } from '../context/BookingContext';
import { buildBookingTotals, formatMoney } from '../utils/pricing';
import { useRecommendedActivities } from '../utils/recommendations';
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

  const totals = useMemo(
    () => buildBookingTotals({ vehicle: selectedVehicle, protection: selectedProtection, addons: selectedAddons }),
    [selectedVehicle, selectedProtection, selectedAddons],
  );
  const activities = useRecommendedActivities(selectedVehicle);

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

        <section className="selected-vehicle-card">
          <div className="selected-vehicle-visual">
            {selectedVehicle?.images?.[0] ? (
              <img src={selectedVehicle.images[0]} alt={selectedVehicle?.name || 'Selected vehicle'} />
            ) : (
              <div className="image-fallback">SIXT</div>
            )}
            <div className="glow" />
          </div>
          <div className="selected-vehicle-info">
            <p className="eyebrow">Selected vehicle</p>
            <h3>
              {selectedVehicle?.brand} {selectedVehicle?.model || selectedVehicle?.name}
            </h3>
            <p className="muted">{selectedVehicle?.category || selectedVehicle?.class || 'Category pending'}</p>
            <div className="vehicle-meta">
              <span>{selectedVehicle?.seats || selectedVehicle?.passengerCapacity || '—'} seats</span>
              {selectedVehicle?.luggageCapacity && <span>{selectedVehicle.luggageCapacity} luggage</span>}
              {selectedVehicle?.transmission && <span>{selectedVehicle.transmission}</span>}
              {selectedVehicle?.fuelType && <span>{selectedVehicle.fuelType}</span>}
            </div>
            {activities.length > 0 && (
              <div className="recommended-activities">
                <p className="label">Recommended for this car</p>
                <div className="chips">
                  {activities.map((activity) => (
                    <span key={activity} className="pill chip">
                      {activity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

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
          <span>{formatMoney(totals.vehicle)}</span>
        </div>
        <div className="summary-row">
          <span>Protection</span>
          <span>{formatMoney(totals.protection)}</span>
        </div>
        <div className="summary-row">
          <span>Add-ons</span>
          <span>{formatMoney(totals.addons)}</span>
        </div>
        <div className="summary-row total">
          <span>Total</span>
          <span>{formatMoney(totals.total)}</span>
        </div>

        {totals.discountedTotal && totals.discountedTotal.amount < (totals.total?.amount || 0) && (
          <div className="summary-row">
            <span>Pickup discounted total</span>
            <span className="highlighted-price">{formatMoney(totals.discountedTotal)}</span>
          </div>
        )}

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
