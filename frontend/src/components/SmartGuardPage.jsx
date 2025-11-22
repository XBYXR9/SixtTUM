import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postRecommendations } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import CarSelection from './CarSelection.jsx';
import IntakeForm from './IntakeForm.jsx';
import './SmartGuardPage.css';

export default function SmartGuardPage() {
  const navigate = useNavigate();
  const {
    recommendationResult,
    vehiclesOrdered,
    protectionsOrdered,
    addonsSuggested,
    aiHint,
    setRecommendationResult,
    setSelectedVehicle,
    setSelectedProtection,
    resetBooking,
  } = useBooking();

  const [intake, setIntake] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('intake');

  const vehicles = vehiclesOrdered || [];
  const protections = protectionsOrdered || [];
  const addons = addonsSuggested || [];

  const riskLevel = (score) => {
    if (score >= 70) return 'High';
    if (score >= 40) return 'Medium';
    return 'Low';
  };

  const recommendedProtection = useMemo(() => protections[0] || null, [protections]);

  useEffect(() => {
    if (recommendationResult) {
      setStep('cars');
    }
  }, [recommendationResult]);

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
      setSelectedProtection(result?.protectionsOrdered?.[0] || null);
      setStep('cars');
    } catch (err) {
      setError(err.message || 'Unable to load recommendations');
    } finally {
      setLoadingRecommendations(false);
    }
  };

  const handleVehicleSelect = (vehicle) => {
    setSelectedVehicle(vehicle);
    const vehicleId = vehicle?.id || vehicle?._id;
    const fallbackIndex = vehicles.findIndex((v) => v === vehicle);
    const idForRoute =
      vehicleId !== undefined && vehicleId !== null
        ? vehicleId
        : fallbackIndex >= 0
          ? fallbackIndex
          : 'selected';
    navigate(`/car/${idForRoute}`, { state: { vehicle } });
  };

  useEffect(() => {
    if (recommendedProtection) {
      setSelectedProtection(recommendedProtection);
    }
  }, [recommendedProtection, setSelectedProtection]);

  const resetToIntake = () => {
    setStep('intake');
    resetBooking();
    setIntake(null);
    setError(null);
  };

  return (
    <div className="smartguard-grid">
      {step === 'intake' && (
        <IntakeForm onSubmit={handleIntakeSubmit} loading={loadingRecommendations} />
      )}

      {loadingRecommendations && <div className="card">Loading recommendations...</div>}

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

          {addons.length > 0 && (
            <div className="card">
              <div className="stage-header">
                <div>
                  <p className="eyebrow">Suggested add-ons</p>
                  <h2>Extras spotted for your trip</h2>
                  <p className="muted">
                    These will travel with you to the protection screen so you can finalize everything together.
                  </p>
                </div>
              </div>
              <div className="addon-tags">
                {addons.slice(0, 6).map((addon, idx) => (
                  <span key={addon.id || idx} className="pill">
                    {addon?.name || addon?.tag || 'Addon'}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
