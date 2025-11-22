import './CarSelectionPage.css';

export default function CarSelectionPage({ intake, recommendationResult, smartGuardTips, locationState }) {
  const currentIntake = locationState?.intake || intake;
  const currentRecommendations = locationState?.recommendationResult || recommendationResult;
  const tips = locationState?.smartGuardTips || smartGuardTips;

  if (!currentRecommendations) {
    return (
      <div className="card">
        <h2>No recommendations yet</h2>
        <p className="muted">Fill out the intake to see vehicles and protections.</p>
      </div>
    );
  }

  const vehicles = currentRecommendations.vehiclesOrdered || [];
  const protections = currentRecommendations.protectionsOrdered || [];
  const addons = currentRecommendations.addonsSuggested || [];

  return (
    <div className="selection-grid">
      <div className="card">
        <p className="eyebrow">Recommended category</p>
        <h2>{currentRecommendations.vehicleCategoryRecommendation || 'Vehicle options'}</h2>
        <p className="muted">Top matches for your trip</p>
        <div className="vehicle-grid">
          {vehicles.slice(0, 4).map((vehicle, idx) => (
            <div key={idx} className="vehicle-tile">
              <h4>{vehicle?.name || vehicle?.model || 'Vehicle'}</h4>
              <p className="muted">Category: {vehicle?.category || 'N/A'}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Protection suggestions</h3>
        <ul className="list">
          {protections.slice(0, 3).map((protection, idx) => (
            <li key={idx}>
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
            <li key={idx} className="pill">
              {addon?.name || 'Add-on'}
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3>Why these matches</h3>
        <ul className="list">
          {(currentRecommendations.explanations || []).map((text, idx) => (
            <li key={idx}>{text}</li>
          ))}
        </ul>
        {tips && (
          <div className="tips">
            <p className="eyebrow">SmartGuard Tips</p>
            <p>{tips}</p>
          </div>
        )}
      </div>

      {currentIntake && (
        <div className="card">
          <h3>Trip snapshot</h3>
          <div className="snapshot">
            <div>
              <p className="label">Passengers</p>
              <p className="value">{currentIntake.group.totalPassengers || '—'}</p>
            </div>
            <div>
              <p className="label">Purpose</p>
              <p className="value">{currentIntake.trip.purpose || '—'}</p>
            </div>
            <div>
              <p className="label">Budget</p>
              <p className="value">{currentIntake.preferences.budgetLevel || '—'}</p>
            </div>
            <div>
              <p className="label">Priorities</p>
              <p className="value">
                {currentIntake.preferences.priorities?.length
                  ? currentIntake.preferences.priorities.join(', ')
                  : '—'}
              </p>
            </div>
            <div>
              <p className="label">Weather</p>
              <p className="value">{currentIntake.context.weatherCondition || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
