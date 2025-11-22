import React from 'react';
import { useNavigate } from 'react-router-dom';
import CarControlPanel from '../components/CarControlPanel.jsx';
import { useBooking } from '../context/BookingContext';

export default function SummaryPage() {
  const navigate = useNavigate();
  const { bookingId, selectedVehicle, selectedProtection, addonsSuggested } = useBooking();

  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 6 · Confirmation</p>
          <h2>Booking summary</h2>
          <p className="muted">Your choices are stored with SIXT. You can still control the vehicle remotely.</p>
        </div>
        {bookingId && <div className="pill">Booking {bookingId}</div>}
      </div>

      <div className="summary-grid">
        <div className="tile">
          <p className="label">Car</p>
          <p className="value">{selectedVehicle?.name || selectedVehicle?.model || 'Vehicle'}</p>
          <p className="muted">{selectedVehicle?.category || 'Category pending'}</p>
        </div>
        <div className="tile">
          <p className="label">Protection</p>
          <p className="value">
            {selectedProtection?.name || selectedProtection?.tag || 'Recommended protection'}
          </p>
          <p className="muted">Saved to the booking</p>
        </div>
      </div>

      {addonsSuggested?.length > 0 && (
        <div className="addon-tags" style={{ marginTop: '12px' }}>
          {addonsSuggested.slice(0, 4).map((addon, idx) => (
            <span key={addon?.id || idx} className="pill">
              {addon?.name || addon?.tag || 'Addon'}
            </span>
          ))}
        </div>
      )}

      <CarControlPanel />

      <div className="form-actions">
        <button type="button" className="ghost" onClick={() => navigate('/')}>Start over</button>
      </div>
    </div>
  );
}
