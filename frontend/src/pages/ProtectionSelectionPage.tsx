import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { postProtectionExplanation, postReservationSelections } from '../api/backendApi.js';
import { trackProtectionComparison, trackQuickContinue, trackStepTime } from '../analytics/behaviorTracker';
import { DEFAULT_PROTECTIONS, type ProtectionOption } from '../data/staticOptions';
import { formatMoney, normalizePrice } from '../utils/pricing';
import './ProtectionSelectionPage.css';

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
    intake,
    setSelectedProtection,
  } = useBooking();

  const normalizedProtections: ProtectionOption[] = useMemo(() => {
    if (protectionsOrdered && protectionsOrdered.length > 0) {
      return protectionsOrdered.map((option, idx) => {
        const pricing = normalizePrice(option?.price || option?.pricing);
        const discountedPrice =
          pricing.discounted && pricing.base && pricing.discounted.amount !== pricing.base.amount
            ? pricing.discounted
            : null;

        return {
          id: `${protectionId(option, idx)}`,
          name: option?.name || option?.title || `Protection ${idx + 1}`,
          tag: option?.tag || option?.packageType || 'Coverage',
          pricePerDay: pricing.base?.amount || 0,
          currency: pricing.base?.currency || 'USD',
          listPrice: pricing.base,
          discountedPrice,
          deductible:
            option?.deductibleAmount?.label || option?.deductibleAmount?.value || option?.deductible ||
            option?.deductibleText || 'See details',
          ratingStars: option?.ratingStars || option?.rating || 3,
          description: option?.description,
          perks:
            option?.includes?.map((p: any) => p.title || p.description) ||
            option?.coverageItems ||
            ['Collision & theft cover', 'Roadside support', 'Interior protection'],
          discountLabel: option?.price?.discountPercentage
            ? `Pickup special: save ${option.price.discountPercentage}%`
            : option?.discountLabel,
          bestFor: option?.bestFor,
        };
      });
    }

    return DEFAULT_PROTECTIONS;
  }, [protectionsOrdered]);

  const recommendedIds = useMemo(() => {
    const ids = new Set<string>();
    const duration = intake?.trip?.durationDays || intake?.trip?.duration || 0;
    const passengers = intake?.trip?.passengers || intake?.driver?.passengers || 1;
    const driverAge = intake?.driver?.age || 30;

    if (duration >= 10 || passengers >= 3) ids.add('all-inclusive');
    if (duration >= 5 || driverAge < 25) ids.add('smart');
    if (!ids.size) ids.add('basic');

    return ids;
  }, [intake]);

  const recommendedProtection = useMemo(
    () => normalizedProtections.find((option) => recommendedIds.has(option.id)) || normalizedProtections[0],
    [normalizedProtections, recommendedIds]
  );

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
    const chosen = normalizedProtections.find(
      (option, idx) => protectionId(option, idx) === selectedId
    );
    const selectedProtection = chosen || recommendedProtection;
    setSelectedProtection(selectedProtection);
    if (bookingId) {
      trackProtectionComparison(
        bookingId,
        normalizedProtections.map((option, idx) => protectionId(option, idx))
      );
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

  const recommendedSet = useMemo(() => new Set(recommendedIds), [recommendedIds]);

  if (!normalizedProtections || normalizedProtections.length === 0) {
    return (
      <div className="card" style={{ marginTop: '24px' }}>
        <h2>No protection options available</h2>
        <p className="muted">Return to the recommendations to pick a car first.</p>
        <button type="button" onClick={() => navigate('/')}>Back</button>
      </div>
    );
  }

  return (
    <div className="protection-page">
      <header className="protection-hero sixt-hero">
        <div>
          <p className="eyebrow">Step 5 · Protection</p>
          <h2>Shield your trip</h2>
          <p className="subtitle">
            We surface every protection option, then highlight the ones that best match the details you shared.
          </p>
          {selectedVehicle && (
            <p className="muted small">Vehicle: {selectedVehicle?.name || selectedVehicle?.model}</p>
          )}
        </div>
        <div className="pill">SmartGuard recommendation ready</div>
      </header>

      {aiHint && <div className="hint-box">💡 {aiHint}</div>}
      {error && <div className="card error">{error}</div>}

      <div className="protection-grid">
        {normalizedProtections.map((option, idx) => {
          const id = protectionId(option, idx);
          const isSelected = selectedId === id;
          const isRecommended = recommendedSet.has(option.id);
          return (
            <label key={id} className={`protection-card ${isSelected ? 'selected' : ''}`}>
              <input
                type="radio"
                name="protection"
                checked={isSelected}
                onChange={() => setSelectedId(id)}
              />
              <div className="card-top">
                <div className="card-heading">
                  <div>
                    <div className="title-row">
                      <span className="name">{option.name}</span>
                      <span className="tag">{option.tag}</span>
                    </div>
                    {option.description && <p className="muted">{option.description}</p>}
                  </div>
                  <div className="price-col">
                    {isRecommended && <span className="badge">Recommended</span>}
                    {option.discountLabel && <span className="discount">{option.discountLabel}</span>}
                    <div className="price">
                      <span className={option.discountedPrice ? 'muted line-through' : ''}>
                        {formatMoney(option.listPrice || { amount: option.pricePerDay, currency: option.currency, suffix: '/day' })}
                      </span>
                      {option.discountedPrice && (
                        <span className="special-price">
                          {formatMoney({ ...option.discountedPrice, suffix: '/day' })}
                          <small className="muted"> potential pickup rate</small>
                        </span>
                      )}
                    </div>
                    <div className="deductible">Deductible: {option.deductible}</div>
                  </div>
                </div>
              </div>

              <div className="perks">
                <div className="stars" aria-label={`${option.ratingStars} star rating`}>
                  {'★'.repeat(Math.round(option.ratingStars)).padEnd(5, '☆')}
                </div>
                <ul>
                  {option.perks.map((perk, perkIdx) => (
                    <li key={perkIdx}>{perk}</li>
                  ))}
                </ul>
                {option.bestFor && <p className="muted best-for">Best for: {option.bestFor}</p>}
              </div>
            </label>
          );
        })}
      </div>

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
        <button type="button" className="ghost" onClick={() => navigate(`/booking/${bookingId}/vehicles`)}>
          Back to cars
        </button>
        <button type="button" onClick={handleConfirm} disabled={submitting}>
          {submitting ? 'Saving...' : 'Confirm protection'}
        </button>
      </div>
    </div>
  );
}
