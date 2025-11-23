import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { applyUpsell, fetchBooking } from '../api/booking';
import { useBooking } from '../context/BookingContext';
import { buildPickupTotals, formatMoney } from '../utils/pricing';
import './CheckInPage.css';

function buildUpsellOffers(booking: any, behavior: any) {
  const offers = [] as any[];
  const duration = booking?.trip?.durationDays || 0;
  if (/premium|lux/i.test(booking?.vehicle?.category || '') || behavior.hoveredPremium) {
    offers.push({
      id: 'premium-upgrade',
      title: 'Upgrade to premium class',
      explanation: 'You spent time exploring premium models — enjoy an upgrade with 15% off.',
      deltaAmount: 59,
    });
  }
  if (duration > 7) {
    offers.push({
      id: 'unlimited-mileage',
      title: 'Unlimited mileage bundle',
      explanation: 'Longer road trip? Get unlimited miles for a flat reduced fee.',
      deltaAmount: 39,
    });
  }
  if (booking?.addons?.some((a: any) => /wifi|nav/i.test(a.name || '')) === false) {
    offers.push({
      id: 'connected-pack',
      title: 'Navigation & Wi‑Fi',
      explanation: 'Stay connected and never miss a turn with 10% off connectivity.',
      deltaAmount: 19,
    });
  }
  return offers.slice(0, 3);
}

export default function CheckInPage() {
  const navigate = useNavigate();
  const params = useParams();
  const { bookingId: ctxBookingId, selectedAddons, setSelectedAddons, completedBooking } = useBooking();
  const bookingId = params.bookingId || ctxBookingId || '';
  const [bookingDetails, setBookingDetails] = useState<any>(completedBooking || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offerApplying, setOfferApplying] = useState<string | null>(null);
  const [checkInState, setCheckInState] = useState({
    name: 'Alex Driver',
    email: 'alex@example.com',
    phone: '+49 170 000000',
    licenseNumber: '',
    licenseExpiry: '',
    acceptedTerms: false,
  });
  const behaviorContext = useMemo(() => {
    try {
      const raw = localStorage.getItem('sixt_behavior');
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }, []);

  const pickupTotals = useMemo(
    () =>
      buildPickupTotals({
        vehicle: bookingDetails?.vehicle,
        protection: bookingDetails?.protection,
        addons: selectedAddons,
      }),
    [bookingDetails, selectedAddons],
  );

  useEffect(() => {
    async function load() {
      if (!bookingId) return;
      setLoading(true);
      setError(null);
      try {
        const details = await fetchBooking(bookingId);
        setBookingDetails(details);
        if (details?.addons?.length && !selectedAddons?.length) {
          setSelectedAddons(details.addons);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load booking');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [bookingId]);

  const upsellOffers = useMemo(() => buildUpsellOffers(bookingDetails, behaviorContext), [bookingDetails, behaviorContext]);

  const handleUpsell = async (offer: any) => {
    setOfferApplying(offer.id);
    try {
      const updated = await applyUpsell(bookingId, offer);
      setBookingDetails(updated);
      if (offer.id === 'connected-pack') {
        setSelectedAddons([...(selectedAddons || []), { id: 'connected-pack', name: offer.title, pricing: { total: { amount: offer.deltaAmount, currency: 'EUR' } } }]);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to apply offer');
    } finally {
      setOfferApplying(null);
    }
  };

  const canCheckIn =
    !!checkInState.name &&
    !!checkInState.email &&
    !!checkInState.phone &&
    !!checkInState.licenseNumber &&
    !!checkInState.licenseExpiry &&
    checkInState.acceptedTerms;

  if (!bookingId) {
    return <p className="muted">No booking available.</p>;
  }

  return (
    <div className="checkin-grid">
      <div>
        <div className="stage-header">
          <div>
            <p className="eyebrow">Step 8 · Digital check-in</p>
            <h2>Welcome back! Finish check-in online.</h2>
            <p className="muted">Confirm your details, accept terms, and head straight to your car.</p>
          </div>
          <div className="pill">Booking {bookingId}</div>
        </div>

        {loading && <div className="skeleton">Loading booking…</div>}
        {error && <div className="error-banner">{error}</div>}

        {bookingDetails?.vehicle && (
          <section className="checkin-hero">
            <div>
              <p className="eyebrow">You're ready to drive</p>
              <h3>
                {bookingDetails.vehicle.brand} {bookingDetails.vehicle.model}
              </h3>
              <p className="muted">Pickup exclusive pricing applied.</p>
              <div className="price-highlight">
                <span className="line-through muted">{formatMoney(pickupTotals.original)}</span>
                <span className="new-price">{formatMoney(pickupTotals.discounted)}</span>
                <span className="badge">-{pickupTotals.discountPercentage}%</span>
              </div>
            </div>
            <div className="hero-image">
              {bookingDetails.vehicle?.images?.[0] ? (
                <img src={bookingDetails.vehicle.images[0]} alt={bookingDetails.vehicle.model} />
              ) : (
                <div className="image-fallback">SIXT</div>
              )}
            </div>
          </section>
        )}

        <section className="checkin-card">
          <h3>Driver details</h3>
          <div className="form-grid">
            <label>
              <span>Name</span>
              <input
                value={checkInState.name}
                onChange={(e) => setCheckInState({ ...checkInState, name: e.target.value })}
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                value={checkInState.email}
                onChange={(e) => setCheckInState({ ...checkInState, email: e.target.value })}
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                value={checkInState.phone}
                onChange={(e) => setCheckInState({ ...checkInState, phone: e.target.value })}
              />
            </label>
            <label>
              <span>Driver license</span>
              <input
                value={checkInState.licenseNumber}
                onChange={(e) => setCheckInState({ ...checkInState, licenseNumber: e.target.value })}
                placeholder="ABCD1234"
              />
            </label>
            <label>
              <span>License expiry</span>
              <input
                type="month"
                value={checkInState.licenseExpiry}
                onChange={(e) => setCheckInState({ ...checkInState, licenseExpiry: e.target.value })}
              />
            </label>
          </div>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={checkInState.acceptedTerms}
              onChange={(e) => setCheckInState({ ...checkInState, acceptedTerms: e.target.checked })}
            />
            <span>I accept SIXT rental terms & privacy.</span>
          </label>
          <div className="actions">
            <button type="button" className="ghost" onClick={() => navigate('/review')}>
              Back to review
            </button>
            <button type="button" disabled={!canCheckIn} onClick={() => alert('Check-in completed!')}>
              Complete check-in
            </button>
          </div>
        </section>

        <section className="checkin-card">
          <h3>Personalized upsells</h3>
          <p className="muted">Special prices based on your browsing and trip details.</p>
          <div className="addon-cards">
            {upsellOffers.map((offer) => (
              <div key={offer.id} className="addon-card">
                <p className="title">{offer.title}</p>
                <p className="muted">{offer.explanation}</p>
                <div className="card-actions">
                  <span className="value">+{offer.deltaAmount} EUR</span>
                  <button type="button" onClick={() => handleUpsell(offer)} disabled={offerApplying === offer.id}>
                    {offerApplying === offer.id ? 'Applying…' : 'Add this offer'}
                  </button>
                </div>
              </div>
            ))}
            {upsellOffers.length === 0 && <p className="muted">No upsells right now.</p>}
          </div>
        </section>

        <section className="checkin-card">
          <h3>Success QR</h3>
          <p className="muted">Show this code at pickup or head directly to the car if supported.</p>
          <div className="qr-placeholder">QR-{bookingId?.slice(-6) || 'XXXXXX'}</div>
        </section>
      </div>

      <aside className="checkin-summary">
        <h4>Booking summary</h4>
        <div className="summary-row">
          <span>Vehicle</span>
          <span>{bookingDetails?.vehicle?.name || bookingDetails?.vehicle?.model || 'Your car'}</span>
        </div>
        <div className="summary-row">
          <span>Protection</span>
          <span>{bookingDetails?.protection?.name || 'Selected earlier'}</span>
        </div>
        <div className="summary-row">
          <span>Add-ons</span>
          <span>{(selectedAddons || []).length}</span>
        </div>
        <div className="summary-row total">
          <span>Pick-up special</span>
          <span>
            <span className="line-through muted">{formatMoney(pickupTotals.original)}</span>
            <strong className="highlighted-price">{formatMoney(pickupTotals.discounted)}</strong>
          </span>
        </div>
      </aside>
    </div>
  );
}
