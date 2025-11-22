import { useState } from 'react';
import { postRecommendations } from '../api/backendApi.js';
import IntakeChat from './IntakeChat.jsx';
import CarControlPanel from './CarControlPanel.jsx';
import './SmartGuardPage.css';

export default function SmartGuardPage() {
  const [intake, setIntake] = useState(null);
  const [recommendationResult, setRecommendationResult] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const handleIntakeComplete = async (updatedIntake) => {
    setIntake(updatedIntake);
    setLoadingRecommendations(true);
    try {
      const result = await postRecommendations(updatedIntake);
      setRecommendationResult(result);
    } catch (error) {
      setRecommendationResult({ error: error.message });
    } finally {
      setLoadingRecommendations(false);
    }
  };

  const riskLevel = (score) => {
    if (score >= 70) return 'High';
    if (score >= 40) return 'Medium';
    return 'Low';
  };

  return (
    <div className="smartguard-grid">
      {!recommendationResult && (
        <IntakeChat onIntakeComplete={handleIntakeComplete} />
      )}

      {loadingRecommendations && <div className="card">Loading recommendations...</div>}

      {recommendationResult && !recommendationResult.error && (
        <div className="recommendations">
          <div className="card">
            <h2>Risk overview</h2>
            <div className="risk-grid">
              {Object.entries(recommendationResult.riskScores || {}).map(([key, value]) => (
                <div key={key} className="risk-item">
                  <p className="label">{key}</p>
                  <p className="value">{Math.round(value)} / 100</p>
                  <p className="badge">{riskLevel(value)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Vehicle recommendations</h2>
            <p className="muted">Preferred category: {recommendationResult.vehicleCategoryRecommendation}</p>
            <div className="grid">
              {(recommendationResult.vehiclesOrdered || []).slice(0, 3).map((vehicle, idx) => (
                <div key={idx} className="tile">
                  <h4>{vehicle?.name || vehicle?.model || 'Vehicle'}</h4>
                  <p className="muted">Category: {vehicle?.category || 'N/A'}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Protection</h2>
            <div className="grid">
              {(recommendationResult.protectionsOrdered || []).slice(0, 3).map((protection, idx) => (
                <div key={idx} className="tile">
                  <h4>{protection?.name || 'Protection'}</h4>
                  <p className="muted">{protection?.tag}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Add-ons</h2>
            <div className="grid">
              {(recommendationResult.addonsSuggested || []).slice(0, 4).map((addon, idx) => (
                <div key={idx} className="tile">
                  <h4>{addon?.name || 'Add-on'}</h4>
                  <p className="muted">{addon?.tag}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Why these choices</h2>
            <ul className="explanations">
              {(recommendationResult.explanations || []).map((text, idx) => (
                <li key={idx}>{text}</li>
              ))}
            </ul>
          </div>

          <CarControlPanel />
        </div>
      )}

      {recommendationResult?.error && (
        <div className="card error">{recommendationResult.error}</div>
      )}
    </div>
  );
}
