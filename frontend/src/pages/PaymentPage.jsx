import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { buildBookingTotals, describePrice, formatMoney } from '../utils/pricing';
import { completeBooking } from '../api/booking';
import { persistBehaviorCategory } from '../analytics/behaviorTracker';
import './PaymentPage.css';

export default function PaymentPage() {
  const navigate = useNavigate();
  const {
    bookingId: ctxBookingId,
    selectedVehicle,
    selectedProtection,
    setCompletedBooking,
    setBehaviorCategory,
  } = useBooking();
  const { bookingId: routeBookingId } = useParams();
  const bookingId = routeBookingId || ctxBookingId || '';
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleComplete = async (event) => {
    event.preventDefault();
    if (!bookingId) {
      setError('Missing booking. Please start again.');
      return;
    }
    setNotice('');
    setError('');
    setSubmitting(true);
    try {
      const result = await completeBooking(bookingId);
      const category = await persistBehaviorCategory(bookingId);
      if (category) {
        setBehaviorCategory(category);
      }
      setCompletedBooking({ ...result, behaviorCategory: category || result?.behaviorCategory });
      navigate('/dashboard');
    } catch (err) {
      setError(err?.message || 'Could not complete booking. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const vehicleName = selectedVehicle?.name || selectedVehicle?.model || selectedVehicle?.displayName || 'Your vehicle';
  const protectionName = selectedProtection?.name || selectedProtection?.tag || 'Protection option';

  const totals = useMemo(
    () => buildBookingTotals({ vehicle: selectedVehicle, protection: selectedProtection, addons: [] }),
    [selectedVehicle, selectedProtection],
  );

  return (
    <div className="stage-card payment-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 4 · Payment</p>
          <h2>Checkout like on SIXT</h2>
          <p className="muted">
            We mirror the SIXT payment screen, but this flow is a safe placeholder. No cards are charged here.
          </p>
        </div>
        {bookingId && <div className="pill">Booking {bookingId}</div>}
      </div>

      {notice && <div className="hint-box">{notice}</div>}

      <div className="payment-grid">
        <form className="payment-form" onSubmit={handleComplete}>
          <div className="form-section">
            <div className="section-heading">
              <span className="label">Payment method</span>
              <div className="card-icons">
                <span className="card-pill">VISA</span>
                <span className="card-pill">Mastercard</span>
                <span className="card-pill">Amex</span>
              </div>
            </div>
            <label className="field">
              <span>Cardholder name</span>
              <input type="text" placeholder="Name as on card" autoComplete="cc-name" />
            </label>
            <label className="field">
              <span>Card number</span>
              <input type="text" placeholder="0000 0000 0000 0000" inputMode="numeric" autoComplete="cc-number" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Expiry</span>
                <input type="text" placeholder="MM / YY" inputMode="numeric" autoComplete="cc-exp" />
              </label>
              <label className="field">
                <span>CVC</span>
                <input type="text" placeholder="•••" inputMode="numeric" autoComplete="cc-csc" />
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="section-heading">
              <span className="label">Billing address</span>
              <span className="muted">Matches your SIXT profile</span>
            </div>
            <label className="field">
              <span>Street</span>
              <input type="text" placeholder="123 Sample Street" autoComplete="address-line1" />
            </label>
            <label className="field">
              <span>City</span>
              <input type="text" placeholder="Munich" autoComplete="address-level2" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Postal code</span>
                <input type="text" placeholder="00000" autoComplete="postal-code" />
              </label>
              <label className="field">
                <span>Country</span>
                <input type="text" placeholder="Germany" autoComplete="country-name" />
              </label>
            </div>
            <label className="checkbox-field">
              <input type="checkbox" defaultChecked />
              <span>Save card for future SIXT rentals</span>
            </label>
          </div>

          <div className="secure-note">
            <strong>Secure placeholder</strong>
            <p className="muted">
              These fields mirror SIXT checkout styling but are not connected to any payment provider. Continue to
              confirmation to wrap up your reservation.
            </p>
          </div>

          {error && <div className="hint-box error">{error}</div>}
          {notice && <div className="hint-box">{notice}</div>}

          <div className="form-actions">
            <button
              type="button"
              className="ghost"
              onClick={() => navigate(`/booking/${bookingId}/addons`)}
            >
              Back
            </button>
            <button type="submit" disabled={submitting}>
              {submitting ? 'Completing…' : 'Continue'}
            </button>
          </div>
        </form>

        <aside className="payment-summary">
          <div className="summary-section">
            <div className="summary-heading">
              <p className="label">Vehicle</p>
              <p className="value">{vehicleName}</p>
              <p className="muted">Protected with {protectionName}</p>
            </div>
            <ul className="summary-list">
              <li>
                <span>Pickup & return</span>
                <span>On arrival · Flexible</span>
              </li>
              <li>
                <span>Driver</span>
                <span>Primary</span>
              </li>
              <li>
                <span>Extras</span>
                <span>Managed on location</span>
              </li>
            </ul>
          </div>

          <div className="summary-section total">
            <div className="summary-row">
              <span>Estimated rental total</span>
              <span className="value">{formatMoney(totals.vehicle)}</span>
            </div>
            {selectedProtection && (
              <div className="summary-row">
                <span>Protection</span>
                <span className="value">{describePrice(selectedProtection?.price || selectedProtection?.pricing, true)}</span>
              </div>
            )}
            <div className="summary-row highlight">
              <span>Total for your trip</span>
              <span className="value accent">{formatMoney(totals.total)}</span>
            </div>
            <p className="muted small">Final amount and currency will be confirmed at pickup.</p>
            <div className="secure-badge">🔒 Placeholder checkout · No charge</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
