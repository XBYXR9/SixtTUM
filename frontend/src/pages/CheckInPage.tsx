import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { applyUpsell, fetchBooking } from '../api/booking';
import { useBooking } from '../context/BookingContext';
import { buildPickupTotals, formatMoney } from '../utils/pricing';
import { BehaviorCategory, classifyUserForBooking, getBehaviorEvents } from '../analytics/behaviorTracker';
import './CheckInPage.css';

function buildUpsellOffers(booking: any, category: BehaviorCategory, intake?: any) {
  const offers = [] as any[];
  const duration = booking?.trip?.durationDays || 0;
  const baseVehicle = booking?.vehicle?.model || booking?.vehicle?.name || 'your car';
  const driverAge = intake?.driver?.age;
  const weather = intake?.context?.weatherCondition || intake?.trip?.weather;

  if (driverAge && driverAge < 25) {
    offers.push({
      id: 'young-driver-shield',
      title: 'Young driver protection',
      explanation: 'Extra coverage tailored for newer drivers with lower pickup pricing.',
      deltaAmount: Math.max(24, booking?.protection?.price?.displayPrice?.amount || 0),
      discountPercentage: booking?.protection?.price?.discountPercentage || 15,
    });
  }

  if (weather === 'snow') {
    offers.push({
      id: 'winter-ready',
      title: 'Winter ready bundle',
      explanation: 'Snow tires, windshield coverage, and roadside support tuned for snowy roads.',
      deltaAmount: 22,
      discountPercentage: 10,
    });
  }

  if (category === 'RISK_AWARE') {
    offers.push({
      id: 'premium-protection',
      title: 'Premium protection upgrade',
      explanation: 'Extra coverage, glass & tire protection, and zero deductible for peace of mind.',
      deltaAmount: 54,
    });
    offers.push({
      id: 'roadside-safe',
      title: 'Roadside assistance+',
      explanation: 'Priority roadside help and incident support tailored for cautious drivers.',
      deltaAmount: 18,
    });
  } else if (category === 'PRICE_AWARE') {
    offers.push({
      id: 'value-bundle',
      title: 'Best value bundle',
      explanation: 'Save 15% when you combine navigation, an extra driver, and basic protection.',
      deltaAmount: 29,
    });
    offers.push({
      id: 'fuel-deal',
      title: 'Prepaid fuel saver',
      explanation: `Lock in today’s low fuel rate and return ${baseVehicle} with an empty tank.`,
      deltaAmount: 22,
    });
  } else if (category === 'FAST_TRACK') {
    offers.push({
      id: 'one-tap-upgrade',
      title: 'Simple comfort boost',
      explanation: 'Our most popular add-on — priority counter + Wi‑Fi for a flat low price.',
      deltaAmount: 15,
    });
  } else {
    offers.push({
      id: 'balanced-protection',
      title: 'Recommended protection',
      explanation: 'Well-rounded coverage picked for your trip conditions.',
      deltaAmount: 32,
    });
    offers.push({
      id: 'balanced-upgrade',
      title: 'Comfort seat & nav',
      explanation: 'Add navigation and comfort seating together for a special rate.',
      deltaAmount: 24,
    });
  }

  if (duration > 7 && category !== 'FAST_TRACK') {
    offers.push({
      id: 'unlimited-mileage',
      title: 'Unlimited mileage bundle',
      explanation: 'Longer road trip? Get unlimited miles for a flat reduced fee.',
      deltaAmount: 39,
    });
  }

  if (booking?.addons?.some((a: any) => /wifi|nav/i.test(a.name || '')) === false && category !== 'RISK_AWARE') {
    offers.push({
      id: 'connected-pack',
      title: 'Navigation & Wi‑Fi',
      explanation: 'Stay connected and never miss a turn with 10% off connectivity.',
      deltaAmount: 19,
    });
  }

  return offers.slice(0, category === 'FAST_TRACK' ? 1 : 3);
}

export default function CheckInPage() {
  const navigate = useNavigate();
  const params = useParams();
  const { bookingId: ctxBookingId, selectedAddons, setSelectedAddons, completedBooking, intake } = useBooking();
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
  const behaviorCategory: BehaviorCategory = useMemo(() => {
    if (bookingDetails?.behaviorCategory) {
      return bookingDetails.behaviorCategory as BehaviorCategory;
    }
    const events = bookingId ? getBehaviorEvents(bookingId) : [];
    if (events.length) {
      return classifyUserForBooking(events);
    }
    return 'BALANCED';
  }, [bookingDetails?.behaviorCategory, bookingId]);

  const pickupTotals = useMemo(
    () =>
      buildPickupTotals({
        vehicle: bookingDetails?.vehicle,
        protection: bookingDetails?.protection,
        addons: selectedAddons,
      }),
    [bookingDetails, selectedAddons],
  );

  const [stageProgress, setStageProgress] = useState(
    ['Verification', 'Protection upsell', 'Add-ons upsell', 'Final confirmation'].map((label) => ({
      label,
      status: 'pending',
    })),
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

  useEffect(() => {
    let idx = 0;
    const interval = setInterval(() => {
      setStageProgress((prev) =>
        prev.map((stage, stageIdx) => ({
          ...stage,
          status: stageIdx <= idx ? 'done' : 'pending',
        }))
      );
      idx += 1;
      if (idx >= stageProgress.length) {
        clearInterval(interval);
      }
    }, 450);

    return () => clearInterval(interval);
  }, [bookingId]);

  const upsellOffers = useMemo(
    () => buildUpsellOffers(bookingDetails, behaviorCategory, intake),
    [bookingDetails, behaviorCategory, intake],
  );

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

        <div className="stage-progress" aria-label="Pickup stages">
          {stageProgress.map((stage) => (
            <span key={stage.label} className={`stage-pill ${stage.status}`}>
              {stage.label}
            </span>
          ))}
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
