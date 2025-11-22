import { useEffect, useMemo, useState } from 'react';
import { postRecommendations } from '../api/backendApi.js';
import CarControlPanel from './CarControlPanel.jsx';
import CarDetail from './CarDetail.jsx';
import CarSelection from './CarSelection.jsx';
import IntakeForm from './IntakeForm.jsx';
import ProtectionPicker from './ProtectionPicker.jsx';
import './SmartGuardPage.css';

export default function SmartGuardPage() {
  const [intake, setIntake] = useState(null);
  const [recommendationResult, setRecommendationResult] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('intake');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [confirmedProtection, setConfirmedProtection] = useState(null);

  const vehicles = recommendationResult?.vehiclesOrdered || [];
  const protections = recommendationResult?.protectionsOrdered || [];
  const addons = recommendationResult?.addonsSuggested || [];
  const aiHint = recommendationResult?.explanations?.[0];

  const riskLevel = (score) => {
    if (score >= 70) return 'High';
    if (score >= 40) return 'Medium';
    return 'Low';
  };

  const recommendedProtection = useMemo(() => protections[0] || null, [protections]);

  const handleIntakeSubmit = async (updatedIntake) => {
    setIntake(updatedIntake);
    setLoadingRecommendations(true);
    setError(null);
    try {
      const result = await postRecommendations(updatedIntake);
      if (result?.success === false) {
        throw new Error(result.error || (result.errors || []).join(', '));
      }
      setRecommendationResult(result);
      setStep('cars');
    } catch (err) {
      setError(err.message || 'Unable to load recommendations');
    } finally {
      setLoadingRecommendations(false);
    }
  };

  const handleVehicleSelect = (vehicle) => {
    setSelectedVehicle(vehicle);
    setStep('vehicleDetail');
  };

  const handleVehicleConfirm = (vehicle) => {
    setSelectedVehicle(vehicle);
    setStep('protection');
  };

  const handleProtectionConfirm = (protectionId) => {
    const picked = protections.find(
      (protection) => (protection.id || protection._id || protection) === protectionId
    );
    setConfirmedProtection(picked || recommendedProtection || null);
    setStep('summary');
  };

  useEffect(() => {
    if (recommendedProtection) {
      setConfirmedProtection(recommendedProtection);
    }
  }, [recommendedProtection]);

  const resetToIntake = () => {
    setStep('intake');
    setRecommendationResult(null);
    setSelectedVehicle(null);
    setConfirmedProtection(null);
    setError(null);
  };

  return (
    <div className="smartguard-grid">
      {step === 'intake' && (
        <IntakeForm onSubmit={handleIntakeSubmit} loading={loadingRecommendations} />
      )}

      {loadingRecommendations && (
        <div className="card">Loading recommendations...</div>
      )}

      {error && <div className="card error">{error}</div>}

      {step !== 'intake' && recommendationResult && (
        <div className="recommendations">
          <div className="card">
            <div className="stage-header">
              <div>
                <p className="eyebrow">SmartGuard status</p>
                <h2>Risk overview</h2>
              </div>
              <button className="ghost" type="button" onClick={resetToIntake}>
                Start over
              </button>
            </div>
            <div className="risk-grid">
              {Object.entries(recommendationResult.riskScores || {}).map(([key, value]) => (
                <div key={key} className="risk-item">
                  <p className="label">{key}</p>
                  <p className="value">{Math.round(value)} / 100</p>
                  <p className={`badge ${riskLevel(value).toLowerCase()}`}>{riskLevel(value)}</p>
                </div>
              ))}
            </div>
          </div>

          {step === 'cars' && (
            <CarSelection
              vehicles={vehicles}
              recommendedCategory={recommendationResult.vehicleCategoryRecommendation}
              hint={aiHint}
              onSelect={handleVehicleSelect}
            />
          )}

          {step === 'vehicleDetail' && (
            <CarDetail
              vehicle={selectedVehicle}
              alternatives={vehicles.filter((v) => v !== selectedVehicle)}
              onBack={() => setStep('cars')}
              onConfirm={handleVehicleConfirm}
            />
          )}

          {step === 'summary' && (
            <div className="stage-card">
              <div className="stage-header">
                <div>
                  <p className="eyebrow">Step 5 · Review</p>
                  <h2>Trip summary</h2>
                  <p className="muted">Your car and protection choices are locked in. Add-ons remain optional.</p>
                </div>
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
                    {confirmedProtection?.name || confirmedProtection?.tag || 'Recommended package'}
                  </p>
                  <p className="muted">Top option auto-selected by SmartGuard</p>
                </div>
              </div>
              <div className="addon-tags">
                {addons.slice(0, 4).map((addon, idx) => (
                  <span key={addon.id || idx} className="pill">
                    {addon?.name || addon?.tag || 'Addon'}
                  </span>
                ))}
              </div>
              <CarControlPanel />
            </div>
          )}

          {step === 'protection' && (
            <ProtectionPicker protections={protections} addons={addons} onConfirm={handleProtectionConfirm} />
          )}
        </div>
      )}
    </div>
  );
}
