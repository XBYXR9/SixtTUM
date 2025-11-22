import './CarDetailPage.css';

export default function CarDetailPage({ recommendationResult, locationState }) {
  const currentRecommendations = locationState?.recommendationResult || recommendationResult;
  const vehicles = currentRecommendations?.vehiclesOrdered || [];

  if (!vehicles.length) {
    return (
      <div className="card">
        <h2>No car selected</h2>
        <p className="muted">Return to the car list to choose a vehicle.</p>
      </div>
    );
  }

  const vehicle = vehicles[0];

  return (
    <div className="card detail-card">
      <h2>{vehicle?.name || vehicle?.model || 'Vehicle detail'}</h2>
      <p className="muted">Category: {vehicle?.category || 'N/A'}</p>
      <div className="feature-grid">
        <div>
          <p className="label">Seats</p>
          <p className="value">{vehicle?.seats || '—'}</p>
        </div>
        <div>
          <p className="label">Gearbox</p>
          <p className="value">{vehicle?.gearbox || '—'}</p>
        </div>
        <div>
          <p className="label">Fuel</p>
          <p className="value">{vehicle?.fuel || '—'}</p>
        </div>
      </div>
      <p className="muted">This is a placeholder detail view. Use the intake form to refresh recommendations.</p>
    </div>
  );
}
