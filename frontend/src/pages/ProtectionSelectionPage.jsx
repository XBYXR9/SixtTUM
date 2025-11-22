import './ProtectionSelectionPage.css';

export default function ProtectionSelectionPage({ recommendationResult, locationState }) {
  const protections = locationState?.recommendationResult?.protectionsOrdered || recommendationResult?.protectionsOrdered || [];

  if (!protections.length) {
    return (
      <div className="card">
        <h2>No protection options yet</h2>
        <p className="muted">Complete the intake to see SmartGuard protection suggestions.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Protection options</h2>
      <ul className="protections">
        {protections.map((protection, idx) => (
          <li key={idx}>
            <div>
              <strong>{protection?.name || 'Protection'}</strong>
              <p className="muted">{protection?.description || protection?.tag}</p>
            </div>
            <button type="button">Add</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
