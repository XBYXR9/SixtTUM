import { useEffect, useState } from 'react';
import './ProtectionPicker.css';

export default function ProtectionPicker({ protections = [], addons = [], onConfirm }) {
  const recommendedProtection = protections?.[0];
  const [selectedId, setSelectedId] = useState(recommendedProtection?.id || recommendedProtection?._id || null);

  useEffect(() => {
    setSelectedId(recommendedProtection?.id || recommendedProtection?._id || null);
  }, [recommendedProtection]);

  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 4 · Protect the trip</p>
          <h2>SmartGuard coverage</h2>
          <p className="muted">We pre-select a package based on your intake. Adjust if you prefer something else.</p>
        </div>
        {recommendedProtection && <div className="pill">Recommended</div>}
      </div>

      <div className="protection-list">
        {protections.map((protection, idx) => {
          const id = protection.id || protection._id || idx;
          const isRecommended = idx === 0;
          const isSelected = selectedId === id;
          return (
            <label key={id} className={`protection-item ${isSelected ? 'selected' : ''}`}>
              <input
                type="radio"
                name="protection"
                checked={isSelected}
                onChange={() => setSelectedId(id)}
              />
              <div className="protection-body">
                <div className="protection-heading">
                  <span className="name">{protection?.name || 'Protection'}</span>
                  <span className="tag">{protection?.tag || 'Package'}</span>
                </div>
                {isRecommended && <span className="rec-pill">Recommended</span>}
                {protection?.description && <p className="muted">{protection.description}</p>}
              </div>
            </label>
          );
        })}
        {protections.length === 0 && <p className="muted">No protections available.</p>}
      </div>

      {addons?.length > 0 && (
        <div className="addon-box">
          <p className="muted">We also noticed these add-ons:</p>
          <div className="addon-tags">
            {addons.slice(0, 4).map((addon, idx) => (
              <span key={addon.id || idx} className="pill">{addon?.name || addon?.tag || 'Addon'}</span>
            ))}
          </div>
        </div>
      )}

      <div className="form-actions">
        <button type="button" onClick={() => onConfirm?.(selectedId)}>
          Confirm protection
        </button>
      </div>
    </div>
  );
}
