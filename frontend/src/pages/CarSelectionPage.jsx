import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext.tsx';
import './CarSelectionPage.css';

export default function CarSelectionPage() {
  const navigate = useNavigate();
  const {
    intake,
    recommendationResult,
    smartGuardTips,
    vehiclesOrdered,
    protectionsOrdered,
    addonsSuggested,
    setSelectedVehicle,
  } = useBooking();

  if (!recommendationResult) {
    return (
      <div className="card">
        <h2>No recommendations yet</h2>
        <p className="muted">Fill out the intake to see vehicles and protections.</p>
        <button type="button" onClick={() => navigate('/')}>Back to intake</button>
      </div>
    );
  }

  const vehicles = vehiclesOrdered?.length ? vehiclesOrdered : recommendationResult.vehiclesOrdered || [];
  const protections = protectionsOrdered?.length ? protectionsOrdered : recommendationResult.protectionsOrdered || [];
  const addons = addonsSuggested?.length ? addonsSuggested : recommendationResult.addonsSuggested || [];

  const handleVehicleSelect = (vehicle, idx) => {
    setSelectedVehicle(vehicle);
    const vehicleId = vehicle?.id || vehicle?._id || idx;
    navigate(`/car/${vehicleId}`);
  };

  return (
    <div className="selection-grid">
      <div className="card">
        <p className="eyebrow">Recommended category</p>
        <h2>{recommendationResult.vehicleCategoryRecommendation || 'Vehicle options'}</h2>
        <p className="muted">Top matches for your trip</p>
        <div className="vehicle-grid">
          {vehicles.slice(0, 6).map((vehicle, idx) => (
            <button
              key={vehicle?.id || vehicle?._id || idx}
              type="button"
              className="vehicle-tile"
              onClick={() => handleVehicleSelect(vehicle, idx)}
            >
              <h4>{vehicle?.name || vehicle?.model || 'Vehicle'}</h4>
              <p className="muted">Category: {vehicle?.category || 'N/A'}</p>
              <p className="muted">{vehicle?.seats ? `${vehicle.seats} seats` : 'View details'}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Protection suggestions</h3>
        <ul className="list">
          {protections.slice(0, 3).map((protection, idx) => (
            <li key={protection?.id || idx}>
              <strong>{protection?.name || 'Protection'}</strong>
              <span className="muted">{protection?.tag}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3>Add-ons</h3>
        <ul className="list wrap">
          {addons.slice(0, 5).map((addon, idx) => (
            <li key={addon?.id || idx} className="pill">
              {addon?.name || 'Add-on'}
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3>Why these matches</h3>
        <ul className="list">
          {(recommendationResult.explanations || []).map((text, idx) => (
            <li key={idx}>{text}</li>
          ))}
        </ul>
        {smartGuardTips && (
          <div className="tips">
            <p className="eyebrow">SmartGuard Tips</p>
            <p>{smartGuardTips}</p>
          </div>
        )}
      </div>

      {intake && (
        <div className="card">
          <h3>Trip snapshot</h3>
          <div className="snapshot">
            <div>
              <p className="label">Passengers</p>
              <p className="value">{intake.group.totalPassengers || '—'}</p>
            </div>
            <div>
              <p className="label">Purpose</p>
              <p className="value">{intake.trip.purpose || '—'}</p>
            </div>
            <div>
              <p className="label">Budget</p>
              <p className="value">{intake.preferences.budgetLevel || '—'}</p>
            </div>
            <div>
              <p className="label">Priorities</p>
              <p className="value">{intake.preferences.priorities?.length ? intake.preferences.priorities.join(', ') : '—'}</p>
            </div>
            <div>
              <p className="label">Weather</p>
              <p className="value">{intake.context.weatherCondition || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
