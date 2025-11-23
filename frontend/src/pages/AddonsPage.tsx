import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Addon, AddonsResponse, MoneyValue, getAddons, saveSelectedAddons } from '../api/addons';
import { useBooking } from '../context/BookingContext';
import {
  trackPriceOptionViewed,
  trackQuickContinue,
  trackStepTime,
} from '../analytics/behaviorTracker';
import { DEFAULT_ADDONS } from '../data/staticOptions';
import { normalizePrice } from '../utils/pricing';
import './AddonsPage.css';

type BehaviorContext = {
  hoveredPremium?: boolean;
  timeOnVehicleScreenSeconds?: number;
  exploredFamilies?: boolean;
};

function formatMoney(value?: MoneyValue) {
  if (!value) return '—';
  if (value.display) return value.display;
  return `${value.amount?.toFixed?.(2) || value.amount} ${value.currency || ''}`;
}

function useBehaviorContext(): BehaviorContext {
  try {
    const raw = localStorage.getItem('sixt_behavior');
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    return {};
  }
}

function scoreAddon(addon: Addon, opts: { intake: any; vehicle: any; behavior: BehaviorContext }) {
  const { intake, vehicle, behavior } = opts;
  let score = 0;

  const durationDays = intake?.trip?.durationDays || intake?.trip?.duration || 0;
  const passengers = intake?.trip?.passengers || intake?.driver?.passengers || 1;
  const carCategory = vehicle?.category || vehicle?.class || '';

  if (durationDays >= 7) score += 2;
  if (durationDays >= 14) score += 2;
  if (passengers > 2) score += 1.5;
  if (/SUV|premium|lux/i.test(carCategory)) score += 1.5;

  if (/child|booster/i.test(addon.name || '')) score += passengers > 3 ? 4 : 2;
  if (/navigation|wifi|hotspot|connect/i.test(addon.name || '')) score += durationDays >= 5 ? 2 : 1;
  if (/additional driver|extra driver/i.test(addon.name || '')) score += passengers > 1 ? 3 : 0;
  if (/fuel|battery|charging/i.test(addon.name || '')) score += durationDays >= 5 ? 2 : 0.5;
  if (/snow|ski|winter/i.test(addon.name || '')) score += intake?.trip?.destination === 'mountain' ? 3 : 1;

  if (behavior.hoveredPremium && /premium|vip/i.test(addon.name || '')) score += 2;
  if ((behavior.timeOnVehicleScreenSeconds || 0) > 120) score += 0.5;
  if (behavior.exploredFamilies && /seat|driver/i.test(addon.name || '')) score += 1.5;

  return score;
}

function groupAddons(addons: Addon[]): Record<string, Addon[]> {
  return addons.reduce<Record<string, Addon[]>>((acc, addon) => {
    const key = addon.category?.name || 'General';
    acc[key] = acc[key] || [];
    acc[key].push(addon);
    return acc;
  }, {});
}

export default function AddonsPage() {
  const { bookingId: ctxBookingId, selectedVehicle, selectedProtection, intake, selectedAddons, setSelectedAddons } =
    useBooking();
  const params = useParams();
  const bookingId = params.bookingId || ctxBookingId || '';
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addonsResponse, setAddonsResponse] = useState<AddonsResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const behavior = useBehaviorContext();
  const stepStartRef = useRef<number | null>(null);

  useEffect(() => {
    stepStartRef.current = Date.now();
    async function load() {
      if (!bookingId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await getAddons(bookingId);
        setAddonsResponse(data);
        if (!selectedAddons?.length && data?.addons?.length) {
          setSelectedAddons([]);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load add-ons');
        setAddonsResponse({ addons: DEFAULT_ADDONS });
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      if (stepStartRef.current && bookingId) {
        const duration = Date.now() - stepStartRef.current;
        trackStepTime(bookingId, 'addons', duration);
      }
    };
  }, [bookingId, setSelectedAddons]);

  const availableAddons = useMemo(() => {
    const merged = new Map<string, Addon>();

    DEFAULT_ADDONS.forEach((addon) => merged.set(addon.id, addon));
    (addonsResponse?.addons || []).forEach((addon) => {
      const fallback = merged.get(addon.id);
      merged.set(addon.id, {
        ...fallback,
        ...addon,
        pricing: addon.pricing || fallback?.pricing,
        category: addon.category || fallback?.category,
        description: addon.description || fallback?.description,
      } as Addon);
    });

    return Array.from(merged.values());
  }, [addonsResponse]);

  const currency = useMemo(() => {
    return (
      selectedAddons?.[0]?.pricing?.total?.currency ||
      addonsResponse?.currency ||
      availableAddons?.[0]?.pricing?.total?.currency ||
      'USD'
    );
  }, [addonsResponse, availableAddons, selectedAddons]);

  const groupedAddons = useMemo(() => groupAddons(availableAddons), [availableAddons]);

  const recommendedAddons = useMemo(() => {
    const addons = availableAddons || [];
    const scored = addons
      .map((addon) => ({ addon, score: scoreAddon(addon, { intake, vehicle: selectedVehicle, behavior }) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((entry) => entry.addon);
    return scored;
  }, [availableAddons, intake, selectedVehicle, behavior]);

  const isSelected = (addon: Addon) => selectedAddons?.some((a) => a.id === addon.id);

  const toggleAddon = (addon: Addon) => {
    trackPriceOptionViewed(bookingId, addon.id, 'addon-toggle');
    const currentlySelected = isSelected(addon);
    if (currentlySelected) {
      setSelectedAddons(selectedAddons.filter((a) => a.id !== addon.id));
      return;
    }

    if (addon.exclusiveGroupId) {
      const filtered = selectedAddons.filter((a) => a.exclusiveGroupId !== addon.exclusiveGroupId);
      setSelectedAddons([...filtered, addon]);
    } else {
      setSelectedAddons([...(selectedAddons || []), addon]);
    }
  };

  const selectedTotal = useMemo(() => {
    const normalized = (selectedAddons || []).map((addon) =>
      normalizePrice(addon.pricing?.total || addon.pricing || addon.price)
    );
    const baseAmount = normalized.reduce((sum, price) => sum + (price.base?.amount || 0), 0);
    const discountedAmount = normalized.reduce(
      (sum, price) => sum + (price.discounted?.amount || price.base?.amount || 0),
      0,
    );
    return {
      baseAmount,
      discountedAmount,
    };
  }, [selectedAddons]);

  const handleSave = async () => {
    if (!bookingId) {
      setError('Missing booking. Please restart the flow.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveSelectedAddons(
        bookingId,
        (selectedAddons || []).map((addon) => addon.id)
      );
      const elapsed = stepStartRef.current ? Date.now() - stepStartRef.current : null;
      if (elapsed !== null && elapsed < 8000) {
        trackQuickContinue(bookingId, 'addons');
      }
      if (elapsed !== null && elapsed >= 0) {
        trackStepTime(bookingId, 'addons', elapsed);
      }
      stepStartRef.current = null;
      navigate(`/booking/${bookingId}/payment`);
    } catch (err: any) {
      setError(err?.message || 'Unable to save add-ons');
    } finally {
      setSaving(false);
    }
  };

  if (!bookingId) {
    return (
      <div className="stage-card">
        <p className="muted">No booking in progress. Start over to pick a vehicle.</p>
      </div>
    );
  }

  return (
    <div className="addons-grid">
      <div className="addons-main">
        <div className="stage-header">
          <div>
            <p className="eyebrow">Step 3 · Add-ons</p>
            <h2>Make your trip smoother</h2>
            <p className="muted">Choose extras tailored to your route, passengers, and driving style.</p>
          </div>
          <div className="pill">Booking {bookingId}</div>
        </div>

        {loading && <div className="skeleton">Loading add-ons…</div>}
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button type="button" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        )}

        {!loading && recommendedAddons.length > 0 && (
          <div className="recommended-block">
            <div className="block-heading">
              <h3>Recommended for your trip</h3>
              <p className="muted">Based on trip length, passengers, and your browsing behavior.</p>
            </div>
            <div className="addon-cards">
              {recommendedAddons.map((addon) => (
                <AddonCard
                  key={addon.id}
                  addon={addon}
                  bookingId={bookingId}
                  recommended
                  onToggle={() => toggleAddon(addon)}
                  selected={isSelected(addon)}
                />
              ))}
            </div>
          </div>
        )}

        {Object.entries(groupedAddons).map(([category, items]) => (
          <div key={category} className="category-block">
            <div className="block-heading">
              <h3>{category}</h3>
              <p className="muted">Pick one or more extras in this category.</p>
            </div>
            <div className="addon-cards">
              {items.map((addon) => (
                <AddonCard
                  key={addon.id}
                  addon={addon}
                  bookingId={bookingId}
                  recommended={recommendedAddons.some((a) => a.id === addon.id)}
                  onToggle={() => toggleAddon(addon)}
                  selected={isSelected(addon)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <aside className="addons-summary">
        <h4>Trip summary</h4>
        <div className="summary-box">
          <p className="label">Vehicle</p>
          <p className="value">{selectedVehicle?.name || selectedVehicle?.model || 'Not selected'}</p>
          <p className="muted small">{selectedProtection?.name || 'Protection pending'}</p>
        </div>

          <div className="summary-box">
            <p className="label">Selected add-ons</p>
            {(selectedAddons || []).map((addon) => (
              <div key={addon.id} className="summary-row">
                <span>{addon.name}</span>
                <span>{formatMoney(addon.pricing?.total || addon.price)}</span>
              </div>
            ))}
            {(!selectedAddons || selectedAddons.length === 0) && <p className="muted">No add-ons yet.</p>}
            <div className="summary-row total">
              <span>Total add-ons</span>
              <span className="price-stack">
                <span className={selectedTotal.discountedAmount < selectedTotal.baseAmount ? 'line-through muted' : ''}>
                  {formatMoney({ amount: selectedTotal.baseAmount, currency })}
                </span>
                {selectedTotal.discountedAmount < selectedTotal.baseAmount && (
                  <strong className="special-price">
                    {formatMoney({ amount: selectedTotal.discountedAmount, currency })}
                  </strong>
                )}
              </span>
            </div>
          </div>

        <div className="actions">
          <button
            type="button"
            className="ghost"
            onClick={() => navigate(`/booking/${bookingId}/protections`)}
          >
            Back to protection
          </button>
          <button type="button" onClick={handleSave} disabled={saving || loading}>
            {saving ? 'Saving…' : 'Continue'}
          </button>
        </div>
      </aside>
    </div>
  );
}

function AddonCard({
  addon,
  onToggle,
  selected,
  recommended,
  bookingId,
}: {
  addon: Addon;
  onToggle: () => void;
  selected: boolean;
  recommended?: boolean;
  bookingId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const normalizedPrice = useMemo(
    () => normalizePrice(addon.pricing?.total || addon.pricing || addon.price),
    [addon],
  );
  const showDiscount =
    normalizedPrice.discounted &&
    normalizedPrice.base &&
    normalizedPrice.discounted.amount < normalizedPrice.base.amount;
  return (
    <div className={`addon-card ${selected ? 'selected' : ''}`}>
      <div className="card-header">
        <div>
          <p className="title">{addon.name}</p>
          {addon.description && (
            <p className={`muted ${expanded ? 'expanded' : ''}`}>
              {expanded ? addon.description : `${addon.description.substring(0, 120)}${addon.description.length > 120 ? '…' : ''}`}
            </p>
          )}
          {addon.description && addon.description.length > 120 && (
            <button
              className="link"
              type="button"
              onClick={() => {
                setExpanded((v) => !v);
                trackPriceOptionViewed(bookingId, addon.id, 'addon-description');
              }}
            >
              {expanded ? 'Show less' : 'More info'}
            </button>
          )}
          {addon.constraints?.length ? (
            <ul className="constraints">
              {addon.constraints.map((c, idx) => (
                <li key={idx}>{c.message || c.type}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="price-block">
          {recommended && <span className="badge">Recommended</span>}
          <div className="price-stack">
            <span className={showDiscount ? 'line-through muted' : ''}>
              {formatMoney(normalizedPrice.base || addon.pricing?.total || addon.price || addon.pricing?.displayPrice)}
            </span>
            {showDiscount && (
              <span className="special-price">
                {formatMoney(normalizedPrice.discounted)}
                <small className="muted"> pickup</small>
              </span>
            )}
          </div>
          {addon.pricing?.discountPercentage ? (
            <span className="discount">-{addon.pricing.discountPercentage}%</span>
          ) : null}
        </div>
      </div>
      <div className="card-actions">
        <label className="checkbox">
          <input type="checkbox" checked={selected} onChange={onToggle} />
          <span>{selected ? 'Added' : 'Add to trip'}</span>
        </label>
        {addon.tags?.length ? <div className="tags">{addon.tags.map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
      </div>
    </div>
  );
}
