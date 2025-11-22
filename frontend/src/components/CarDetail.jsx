import './CarDetail.css';

function vehicleName(vehicle) {
  return vehicle?.name || vehicle?.model || vehicle?.displayName || 'Vehicle';
}

function vehicleMeta(vehicle) {
  const parts = [];
  if (vehicle?.category) parts.push(vehicle.category);
  if (vehicle?.fuelType) parts.push(vehicle.fuelType);
  if (vehicle?.transmission) parts.push(vehicle.transmission);
  if (vehicle?.seats) parts.push(`${vehicle.seats} seats`);
  if (vehicle?.doors) parts.push(`${vehicle.doors} doors`);
  return parts.join(' · ');
}

export default function CarDetail({ vehicle, alternatives = [], onBack, onConfirm }) {
  if (!vehicle) return null;
  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 3 · Confirm car</p>
          <h2>{vehicleName(vehicle)}</h2>
          <p className="muted">Review the fit for your trip. We will tailor protections next.</p>
        </div>
        <div className="pill">Selected</div>
      </div>

      <div className="detail-body">
        <div className="detail-main">
          {vehicle?.image && <img src={vehicle.image} alt={vehicleName(vehicle)} />}
          <p className="muted">{vehicleMeta(vehicle) || 'SIXT fleet vehicle'}</p>
          {vehicle?.description && <p>{vehicle.description}</p>}
        </div>
        <div className="detail-actions">
          <button className="ghost" type="button" onClick={onBack}>
            Back to vehicles
          </button>
          <button type="button" onClick={() => onConfirm?.(vehicle)}>
            Continue to protection
          </button>
        </div>
      </div>

      {alternatives.length > 0 && (
        <div className="alt-list">
          <p className="muted">Similar picks</p>
          <div className="vehicle-grid">
            {alternatives.slice(0, 3).map((alt, idx) => (
              <button
                key={alt.id || idx}
                className="vehicle-card subtle"
                onClick={() => onConfirm?.(alt)}
                type="button"
              >
                <div className="vehicle-name">{vehicleName(alt)}</div>
                <div className="vehicle-meta">{vehicleMeta(alt) || 'In fleet'}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
