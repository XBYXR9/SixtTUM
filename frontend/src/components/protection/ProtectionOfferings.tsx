import { useEffect, useMemo, useState } from 'react';
import { ProtectionPackage, getProtections, selectProtection } from '../../api/protections';
import RiskSpeedometer from './RiskSpeedometer';
import { RiskAnswers, calculateRiskScore, getRiskBand } from './riskScoring';
import './ProtectionOfferings.css';

interface ProtectionOfferingsProps {
  bookingId: string;
  onDone?: () => void;
  onBack?: () => void;
  onProtectionSelected?: (pkg: ProtectionPackage | null) => void;
}

interface CollapsibleState {
  [key: string]: boolean;
}

const DEFAULT_ANSWERS: RiskAnswers = {
  experience: '3-5',
  trip: 'mixed',
  weather: 'good',
  passengers: 'couple',
};

export default function ProtectionOfferings({ bookingId, onDone, onBack, onProtectionSelected }: ProtectionOfferingsProps) {
  const [protections, setProtections] = useState<ProtectionPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [showRisk, setShowRisk] = useState<boolean>(false);
  const [collapsedIncludes, setCollapsedIncludes] = useState<CollapsibleState>({});
  const [riskAnswers, setRiskAnswers] = useState<RiskAnswers>(DEFAULT_ANSWERS);

  const selectedPackage = useMemo(
    () => protections.find((pkg) => pkg.id === selectedId) || null,
    [selectedId, protections],
  );

  const risk = useMemo(() => calculateRiskScore(selectedPackage, riskAnswers), [selectedPackage, riskAnswers]);

  const loadProtections = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = await getProtections(bookingId);
      const packages = data.protectionPackages || [];
      setProtections(packages);
      const preselected =
        packages.find((pkg) => pkg.isSelected) ||
        packages.find((pkg) => pkg.isPreviouslySelected) ||
        packages[0];
      if (preselected) {
        setSelectedId(preselected.id);
        onProtectionSelected?.(preselected);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load protection packages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!bookingId) {
      setError('Missing booking ID. Please restart your booking.');
      return;
    }
    loadProtections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId]);

  const handleSelect = (pkg: ProtectionPackage) => {
    setSelectedId(pkg.id);
    setSuccess('');
    onProtectionSelected?.(pkg);
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await selectProtection(bookingId, selectedId);
      setSuccess('Protection saved for your booking.');
      onDone?.();
    } catch (err: any) {
      setError(err?.message || 'Could not save your selection');
    } finally {
      setSaving(false);
    }
  };

  const toggleIncludes = (id: string) => {
    setCollapsedIncludes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const band = getRiskBand(risk.score);

  return (
    <div className="protection-layout">
      <div className="protection-header">
        <div>
          <p className="eyebrow">Coverage options</p>
          <h1>Choose your protection</h1>
          <p className="muted">Smart picks from SIXT to keep your trip stress-free.</p>
        </div>
        <div className="protection-actions-inline">
          <button className="ghost" type="button" onClick={() => setShowRisk(true)} disabled={!protections.length}>
            Understand my risk
          </button>
          {onBack && (
            <button className="ghost" type="button" onClick={onBack}>
              Go back
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="inline-error">
          <div>
            <strong>Something went wrong.</strong>
            <p className="muted">{error}</p>
          </div>
          <button className="ghost" type="button" onClick={loadProtections}>
            Retry
          </button>
        </div>
      )}
      {success && <div className="inline-success">{success}</div>}

      <div className="protection-grid">
        {loading &&
          Array.from({ length: 3 }).map((_, idx) => (
            <div className="protection-card skeleton" key={`skeleton-${idx}`}>
              <div className="skeleton-bar" />
              <div className="skeleton-bar short" />
              <div className="skeleton-pill" />
            </div>
          ))}

        {!loading && protections.length === 0 && (
          <div className="empty-state">
            <p>No protection packages are available for this booking.</p>
          </div>
        )}

        {!loading &&
          protections.map((pkg) => {
            const isSelected = pkg.id === selectedId;
            const showAllIncludes = collapsedIncludes[pkg.id];
            const displayedIncludes = showAllIncludes ? pkg.includes : pkg.includes.slice(0, 3);

            return (
              <article
                key={pkg.id}
                className={`protection-card ${isSelected ? 'selected' : ''} ${pkg.isNudge ? 'nudge' : ''}`}
                onClick={() => handleSelect(pkg)}
              >
                <div className="protection-card__top">
                  <div>
                    <div className="protection-card__title">
                      <h3>{pkg.name}</h3>
                      {pkg.isNudge && <span className="chip chip-nudge">Recommended</span>}
                      {pkg.isPreviouslySelected && <span className="chip chip-ghost">Previously chosen</span>}
                    </div>
                    <p className="muted">{pkg.isDeductibleAvailable ? 'Includes deductible cover' : 'Basic protection'}</p>
                  </div>
                  <div className="protection-rating" aria-label={`${pkg.ratingStars} star protection`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <span key={idx} className={idx < pkg.ratingStars ? 'star filled' : 'star'}>
                        ★
                      </span>
                    ))}
                  </div>
                </div>

                <div className="protection-price">
                  <div>
                    <p className="price">{`${pkg.price.displayPrice.currency} ${pkg.price.displayPrice.amount}${
                      pkg.price.displayPrice.suffix ? ` ${pkg.price.displayPrice.suffix}` : ''
                    }`}</p>
                    {pkg.price.discountPercentage && pkg.price.discountPercentage > 0 && pkg.price.listPrice && (
                      <p className="muted line-through">{`${pkg.price.listPrice.currency} ${pkg.price.listPrice.amount}`}</p>
                    )}
                  </div>
                  <div className="deductible">
                    <span className="pill">{`Deductible: ${
                      pkg.isDeductibleAvailable && pkg.deductibleAmount
                        ? `${pkg.deductibleAmount.currency} ${pkg.deductibleAmount.value}`
                        : 'Not included'
                    }`}</span>
                  </div>
                </div>

                <div className="protection-includes">
                  <div className="section-label">Includes</div>
                  <ul>
                    {displayedIncludes.map((item) => (
                      <li key={item.id}>
                        <div>
                          <strong>{item.title}</strong>
                          <p className="muted">{item.description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {pkg.includes.length > 3 && (
                    <button
                      type="button"
                      className="ghost small"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleIncludes(pkg.id);
                      }}
                    >
                      {showAllIncludes ? 'Show less' : `Show ${pkg.includes.length - displayedIncludes.length} more`}
                    </button>
                  )}
                </div>

                {pkg.excludes?.length > 0 && (
                  <div className="protection-excludes">
                    <div className="section-label">Does not include</div>
                    <ul>
                      {pkg.excludes.slice(0, 3).map((item) => (
                        <li key={item.id}>
                          <span>•</span>
                          <p>{item.title}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="selection-indicator">{isSelected ? 'Selected' : 'Tap to choose'}</div>
              </article>
            );
          })}
      </div>

      <div className="protection-footer">
        <div>
          <p className="muted">Only one protection can be active. You can always change it later.</p>
        </div>
        <button type="button" onClick={handleSave} disabled={!selectedId || saving || !protections.length}>
          {saving ? 'Saving...' : selectedId ? 'Continue / Save protection' : 'Select a protection to continue'}
        </button>
      </div>

      {showRisk && (
        <div className="risk-modal">
          <div className="risk-modal__dialog">
            <div className="risk-modal__header">
              <div>
                <p className="eyebrow">Risk calculator</p>
                <h3>See how your choices affect risk</h3>
              </div>
              <button className="ghost" type="button" onClick={() => setShowRisk(false)}>
                Close
              </button>
            </div>

            {selectedPackage ? (
              <>
                <div className={`risk-banner risk-${band}`}>
                  <RiskSpeedometer
                    score={risk.score}
                    label={band === 'low' ? 'Low risk' : band === 'medium' ? 'Medium risk' : 'High risk'}
                  />
                  <div className="risk-summary">
                    <h4>{selectedPackage.name}</h4>
                    <p className="muted">{risk.explanation}</p>
                  </div>
                </div>

                <div className="risk-questions">
                  <div className="question">
                    <label>Driving experience</label>
                    <div className="options">
                      {[
                        ['0-1', '0-1 year'],
                        ['1-3', '1-3 years'],
                        ['3-5', '3-5 years'],
                        ['5+', '5+ years'],
                      ].map(([value, label]) => (
                        <button
                          type="button"
                          key={value}
                          className={riskAnswers.experience === value ? 'chip active' : 'chip ghost-chip'}
                          onClick={() => setRiskAnswers((prev) => ({ ...prev, experience: value as any }))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="question">
                    <label>Trip context</label>
                    <div className="options">
                      {[
                        ['city', 'City'],
                        ['highway', 'Highway'],
                        ['mixed', 'Mixed'],
                        ['roadtrip', 'Long road trip'],
                      ].map(([value, label]) => (
                        <button
                          type="button"
                          key={value}
                          className={riskAnswers.trip === value ? 'chip active' : 'chip ghost-chip'}
                          onClick={() => setRiskAnswers((prev) => ({ ...prev, trip: value as any }))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="question">
                    <label>Weather expectation</label>
                    <div className="options">
                      {[
                        ['good', 'Mostly good'],
                        ['mixed', 'Mixed'],
                        ['bad', 'Bad-weather areas'],
                      ].map(([value, label]) => (
                        <button
                          type="button"
                          key={value}
                          className={riskAnswers.weather === value ? 'chip active' : 'chip ghost-chip'}
                          onClick={() => setRiskAnswers((prev) => ({ ...prev, weather: value as any }))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="question">
                    <label>Cargo & passengers</label>
                    <div className="options">
                      {[
                        ['solo', 'Solo'],
                        ['couple', 'Couple'],
                        ['family', 'Family with kids'],
                        ['group', 'Group'],
                      ].map(([value, label]) => (
                        <button
                          type="button"
                          key={value}
                          className={riskAnswers.passengers === value ? 'chip active' : 'chip ghost-chip'}
                          onClick={() => setRiskAnswers((prev) => ({ ...prev, passengers: value as any }))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <p>Select a protection package to see your personalized risk score.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
