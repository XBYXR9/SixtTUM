import './CarSelection.css';

function vehicleName(vehicle) {
  return vehicle?.name || vehicle?.model || vehicle?.displayName || 'Vehicle';
}

function vehicleMeta(vehicle) {
  const parts = [];
  if (vehicle?.category) parts.push(vehicle.category);
  if (vehicle?.seats) parts.push(`${vehicle.seats} seats`);
  if (vehicle?.doors) parts.push(`${vehicle.doors} doors`);
  if (vehicle?.transmission) parts.push(vehicle.transmission);
  return parts.join(' · ');
}

export default function CarSelection({ vehicles = [], recommendedCategory, hint, onSelect }) {
  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 2 · Choose your ride</p>
          <h2>Recommended cars</h2>
          <p className="muted">
            SmartGuard preloads SIXT inventory for you. Pick a car to see details and finalize protections.
          </p>
        </div>
        {recommendedCategory && <div className="pill">Prefers: {recommendedCategory}</div>}
      </div>

      {hint && <div className="hint-box">💡 {hint}</div>}

      <div className="vehicle-grid">
        {vehicles.length === 0 && <p className="muted">No vehicles available for this trip yet.</p>}
        {vehicles.map((vehicle, idx) => (
          <button
            key={vehicle.id || idx}
            className="vehicle-card"
            onClick={() => onSelect?.(vehicle)}
            type="button"
          >
            <div className="vehicle-name">{vehicleName(vehicle)}</div>
            <div className="vehicle-meta">{vehicleMeta(vehicle) || 'In fleet'}</div>
            {vehicle?.image && <img src={vehicle.image} alt={vehicleName(vehicle)} />}
          </button>
        ))}
      </div>
    </div>
  );
}
