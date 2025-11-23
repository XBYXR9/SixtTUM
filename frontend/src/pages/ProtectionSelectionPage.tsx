import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { postProtectionExplanation, postReservationSelections } from '../api/backendApi.js';
import { trackProtectionComparison, trackQuickContinue, trackStepTime } from '../analytics/behaviorTracker';
import '../components/ProtectionPicker.css';

function protectionId(option: any, fallbackIndex: number) {
  return option?.id || option?._id || fallbackIndex;
}

export default function ProtectionSelectionPage() {
  const navigate = useNavigate();
  const {
    bookingId,
    protectionsOrdered,
    addonsSuggested,
    selectedVehicle,
    setSelectedProtection,
  } = useBooking();
  const recommendedProtection = useMemo(() => protectionsOrdered?.[0] || null, [protectionsOrdered]);
  const otherProtections = useMemo(() => protectionsOrdered?.slice(1) || [], [protectionsOrdered]);
  const [selectedId, setSelectedId] = useState<string | number | null>(
    protectionId(recommendedProtection, 0)
  );
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stepStartRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedId(protectionId(recommendedProtection, 0));
  }, [recommendedProtection]);

  useEffect(() => {
    stepStartRef.current = Date.now();
    return () => {
      if (stepStartRef.current && bookingId) {
        trackStepTime(bookingId, 'protections', Date.now() - stepStartRef.current);
      }
    };
  }, [bookingId]);

  useEffect(() => {
    async function fetchHint() {
      if (!recommendedProtection || !bookingId) return;
      try {
        const response = await postProtectionExplanation({
          bookingId,
          vehicle: selectedVehicle,
          protection: recommendedProtection,
        });
        if (response?.message) {
          setAiHint(response.message);
        }
      } catch (err) {
        console.warn('Unable to load AI hint', err);
      }
    }
    fetchHint();
  }, [recommendedProtection, bookingId, selectedVehicle]);

  const handleConfirm = async () => {
    const chosen = protectionsOrdered.find(
      (option, idx) => protectionId(option, idx) === selectedId
    );
    const selectedProtection = chosen || recommendedProtection;
    setSelectedProtection(selectedProtection);
    if (bookingId) {
      trackProtectionComparison(bookingId, protectionsOrdered.map((option, idx) => protectionId(option, idx)));
      const elapsed = stepStartRef.current ? Date.now() - stepStartRef.current : null;
      if (elapsed !== null && elapsed < 8000) {
        trackQuickContinue(bookingId, 'protections');
      }
      if (elapsed !== null && elapsed >= 0) {
        trackStepTime(bookingId, 'protections', elapsed);
      }
      stepStartRef.current = null;
    }
    setSubmitting(true);
    setError(null);
    try {
      await postReservationSelections({
        bookingId,
        vehicle: selectedVehicle,
        protection: selectedProtection,
        addons: addonsSuggested,
      });
      navigate(`/booking/${bookingId}/addons`);
    } catch (err: any) {
      setError(err?.message || 'Unable to confirm protection');
    } finally {
      setSubmitting(false);
    }
  };

  if (!protectionsOrdered || protectionsOrdered.length === 0) {
    return (
      <div className="card" style={{ marginTop: '24px' }}>
        <h2>No protection options available</h2>
        <p className="muted">Return to the recommendations to pick a car first.</p>
        <button type="button" onClick={() => navigate('/')}>Back</button>
      </div>
    );
  }

  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 5 · Protection</p>
          <h2>Choose your protection</h2>
          <p className="muted">
            Pick the coverage that fits your trip. SmartGuard already has a recommendation for you.
          </p>
        </div>
        {recommendedProtection && <div className="pill">Recommended</div>}
      </div>

      {aiHint && <div className="hint-box">💡 {aiHint}</div>}
      {error && <div className="card error">{error}</div>}

      {recommendedProtection && (
        <div className="protection-list">
          <label
            className={`protection-item ${
              selectedId === protectionId(recommendedProtection, 0) ? 'selected' : ''
            }`}
          >
            <input
              type="radio"
              name="protection"
              checked={selectedId === protectionId(recommendedProtection, 0)}
              onChange={() => setSelectedId(protectionId(recommendedProtection, 0))}
            />
            <div className="protection-body">
              <div className="protection-heading">
                <span className="name">{recommendedProtection?.name || 'Protection'}</span>
                <span className="tag">{recommendedProtection?.tag || 'Package'}</span>
              </div>
              <span className="rec-pill">Recommended</span>
              {recommendedProtection?.description && (
                <p className="muted">{recommendedProtection.description}</p>
              )}
            </div>
          </label>
        </div>
      )}

      {otherProtections.length > 0 && (
        <>
          <p className="muted" style={{ marginTop: '16px', marginBottom: '8px' }}>
            Other options
          </p>
          <div className="protection-list">
            {otherProtections.map((protection, idx) => {
              const id = protectionId(protection, idx + 1);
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
                    {protection?.description && <p className="muted">{protection.description}</p>}
                  </div>
                </label>
              );
            })}
          </div>
        </>
      )}

      {addonsSuggested?.length > 0 && (
        <div className="addon-box">
          <p className="muted">We also noticed these add-ons:</p>
          <div className="addon-tags">
            {addonsSuggested.slice(0, 4).map((addon, idx) => (
              <span key={addon?.id || idx} className="pill">
                {addon?.name || addon?.tag || 'Addon'}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="form-actions">
        <button type="button" onClick={handleConfirm} disabled={submitting}>
          {submitting ? 'Saving...' : 'Confirm protection'}
        </button>
      </div>
    </div>
  );
}
