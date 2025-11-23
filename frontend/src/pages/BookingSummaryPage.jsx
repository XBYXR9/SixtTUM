import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext.tsx';
import { useRecommendedActivities } from '../utils/recommendations';
import './BookingSummaryPage.css';

function formatList(values) {
  if (!values || values.length === 0) return '—';
  return values.join(', ');
}

export default function BookingSummaryPage() {
  const navigate = useNavigate();
  const { completedBooking, selectedVehicle, selectedProtection, intake, smartGuardTips, resetBooking } = useBooking();
  const activities = useRecommendedActivities(selectedVehicle);

  const vehicleName = selectedVehicle?.name || selectedVehicle?.model || selectedVehicle?.displayName || 'Vehicle';
  const protectionName = selectedProtection?.name || selectedProtection?.tag || 'Protection';
  const bookingReference = completedBooking?.id || completedBooking?.bookingId || completedBooking?.reference || null;

  if (!completedBooking) {
    return (
      <div className="card summary-card">
        <h2>Booking not ready</h2>
        <p className="muted">Complete the intake, car, and protection steps to see the final summary.</p>
        <div className="actions">
          <button type="button" onClick={() => navigate('/')}>Start a booking</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card summary-card">
      <p className="eyebrow">SmartGuard summary</p>
      <h2>Booking confirmed</h2>
      <p className="muted">{bookingReference ? `Reference: ${bookingReference}` : 'Your selections were saved.'}</p>
      <p className="muted payment-note">Payment was collected via a placeholder checkout. No real charge was made.</p>

      <div className="selected-vehicle-highlight">
        {selectedVehicle?.images?.[0] && (
          <div className="image-wrapper">
            <img src={selectedVehicle.images[0]} alt={vehicleName} />
          </div>
        )}
        <div>
          <p className="eyebrow">Your ride</p>
          <h3>
            {selectedVehicle?.brand} {selectedVehicle?.model || vehicleName}
          </h3>
          <p className="muted">{selectedVehicle?.category || 'Category'}</p>
          <div className="meta-row">
            <span>{selectedVehicle?.seats || '—'} seats</span>
            {selectedVehicle?.transmission && <span>{selectedVehicle.transmission}</span>}
            {selectedVehicle?.fuelType && <span>{selectedVehicle.fuelType}</span>}
          </div>
          {activities.length > 0 && (
            <div className="activities">
              {activities.map((activity) => (
                <span key={activity} className="pill chip">
                  {activity}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="summary-grid">
        <div>
          <h3>Vehicle</h3>
          <p className="value">{vehicleName}</p>
          <p className="muted">Category: {selectedVehicle?.category || '—'}</p>
          <p className="muted">Seats: {selectedVehicle?.seats || '—'}</p>
        </div>
        <div>
          <h3>Protection</h3>
          <p className="value">{protectionName}</p>
          <p className="muted">{selectedProtection?.description || selectedProtection?.tag || 'Saved with booking'}</p>
        </div>
        {intake && (
          <div>
            <h3>Trip context</h3>
            <p className="muted">Passengers: {intake.group.totalPassengers || '—'}</p>
            <p className="muted">Purpose: {intake.trip.purpose || '—'}</p>
            <p className="muted">Priorities: {formatList(intake.preferences.priorities)}</p>
          </div>
        )}
      </div>

      {smartGuardTips && (
        <div className="hint-box">
          <p className="eyebrow">SmartGuard tip</p>
          <p>{smartGuardTips}</p>
        </div>
      )}

      <div className="actions">
        <button
          className="ghost"
          type="button"
          onClick={() => {
            resetBooking();
            navigate('/');
          }}
        >
          New booking
        </button>
        <button type="button" onClick={() => navigate('/')}>Home</button>
      </div>
    </div>
  );
}
