import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { submitTripForm } from '../api/backendApi';
import { StarRating } from '../components/StarRating.tsx';
import { TripFormData } from '../types/trip';

function formatPrice(amount?: number, currency?: string) {
  const safeAmount = typeof amount === 'number' ? amount : 0;
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: currency || 'EUR',
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

function formatPriceWithUnit(amount?: number, currency?: string, unit?: string) {
  const base = formatPrice(amount, currency);
  if (!unit) return base;
  if (/day/i.test(unit)) return `${base} / day`;
  if (/rental/i.test(unit)) return `${base} / rental`;
  return base;
}

export default function RecommendationsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const formData = (location.state as any)?.formData as TripFormData | undefined;
  const initialData = (location.state as any)?.initialData;

  const [data, setData] = useState(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(initialData?.recommendedVehicleId || null);
  const [selectedProtectionIds, setSelectedProtectionIds] = useState<string[]>(initialData?.recommendedProtectionIds || []);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>(initialData?.recommendedAddonIds || []);

  useEffect(() => {
    if (!formData || initialData) return;
    const run = async () => {
      setLoading(true);
      try {
        const response = await submitTripForm(formData);
        setData(response);
        setSelectedVehicleId(response.recommendedVehicleId);
        setSelectedProtectionIds(response.recommendedProtectionIds || []);
        setSelectedAddonIds(response.recommendedAddonIds || []);
      } catch (err: any) {
        setError(err?.message || 'Unable to load recommendations');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [formData, initialData]);

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setSelectedVehicleId(initialData.recommendedVehicleId);
      setSelectedProtectionIds(initialData.recommendedProtectionIds || []);
      setSelectedAddonIds(initialData.recommendedAddonIds || []);
    }
  }, [initialData]);

  const recommendedVehicle = useMemo(
    () => data?.vehicles?.find((v: any) => v.id === (selectedVehicleId || data?.recommendedVehicleId)),
    [data, selectedVehicleId],
  );

  const toggleProtection = (id: string) => {
    setSelectedProtectionIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const handleCheckout = () => {
    navigate('/checkout', {
      state: {
        formData,
        recommendation: data,
        selectedVehicleId: selectedVehicleId || data?.recommendedVehicleId,
        selectedProtectionIds,
        selectedAddonIds,
      },
    });
  };

  if (!formData) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <p>Please start with the trip form.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <p>Building your SIXT recommendations…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <p className="muted">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 space-y-8">
      <header className="sixt-hero">
        <p className="eyebrow">Personalized for your trip</p>
        <h1>Premium SIXT picks for your route</h1>
        <p className="subtitle">
          Tuned to your passengers, weather, and driving style. Swap anything below — prices are normalized to realistic SIXT
          daily rates with add-ons we actually offer at the counter.
        </p>
        {recommendedVehicle ? (
          <div className="sixt-price-tag" style={{ marginTop: 14 }}>
            <span>Lead car:</span>
            <span>
              {formatPriceWithUnit(
                recommendedVehicle.price?.amount,
                recommendedVehicle.price?.currency,
                recommendedVehicle.price?.unit,
              )}
            </span>
          </div>
        ) : null}
      </header>

      {recommendedVehicle && (
        <div className="card" style={{ border: '1px solid rgba(255,95,0,0.4)' }}>
          <div className="flex items-start gap-4 flex-col md:flex-row">
            {recommendedVehicle.image && (
              <img
                src={recommendedVehicle.image}
                alt={recommendedVehicle.name}
                style={{ width: 260, borderRadius: 14, objectFit: 'cover' }}
              />
            )}
            <div className="flex-1">
              <div className="pill" style={{ display: 'inline-block', marginBottom: 8 }}>
                Best match for your trip
              </div>
              <h2 style={{ margin: '4px 0' }}>{recommendedVehicle.name}</h2>
              <p className="muted" style={{ margin: '4px 0 12px 0' }}>
                {recommendedVehicle.seats || 0} seats • {recommendedVehicle.category || 'Comfort class'} •{' '}
                {recommendedVehicle.transmission || 'Auto'}
              </p>
              <p style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                {formatPriceWithUnit(
                  recommendedVehicle.price?.amount,
                  recommendedVehicle.price?.currency,
                  recommendedVehicle.price?.unit,
                )}
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="ghost" onClick={() => setSelectedVehicleId(recommendedVehicle.id)}>
                  Keep this vehicle
                </button>
                <button type="button" onClick={() => navigate('/trip-form')} className="ghost">
                  Adjust trip inputs
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <section>
        <div className="sixt-section-title">
          <h3 style={{ margin: 0 }}>All cars</h3>
          <div className="divider" aria-hidden />
          <p className="muted" style={{ margin: 0 }}>
            Pick a different ride if you prefer.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {data?.vehicles?.map((vehicle: any) => {
            const active = (selectedVehicleId || data?.recommendedVehicleId) === vehicle.id;
            return (
              <div
                key={vehicle.id}
                className="card"
                style={{
                  border: active ? '1px solid rgba(255,95,0,0.6)' : '1px solid var(--sixt-border)',
                  boxShadow: active ? '0 10px 40px rgba(255,95,0,0.18)' : undefined,
                }}
              >
                <div className="flex gap-3">
                  {vehicle.image && (
                    <img src={vehicle.image} alt={vehicle.name} style={{ width: 120, borderRadius: 10, objectFit: 'cover' }} />
                  )}
                  <div className="flex-1">
                    <h4 style={{ margin: '0 0 4px 0' }}>{vehicle.name}</h4>
                    <p className="muted" style={{ margin: 0 }}>
                      {vehicle.seats || 0} seats • {vehicle.category || 'Class'}
                    </p>
                    <p style={{ margin: '8px 0', fontWeight: 700 }}>
                      {formatPriceWithUnit(vehicle.price?.amount, vehicle.price?.currency, vehicle.price?.unit)}
                    </p>
                    <button type="button" onClick={() => setSelectedVehicleId(vehicle.id)}>
                      {active ? 'Selected' : 'Choose car'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="sixt-section-title">
          <h3 style={{ margin: 0 }}>Protection packages</h3>
          <div className="divider" aria-hidden />
          <p className="muted" style={{ margin: 0 }}>Stars inspired by SIXT tiers.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {data?.protections?.map((protection: any) => {
            const active = selectedProtectionIds.includes(protection.id);
            const recommended = data?.recommendedProtectionIds?.includes(protection.id);
            return (
              <div
                key={protection.id}
                className="card"
                style={{
                  border: recommended || active ? '1px solid rgba(255,95,0,0.6)' : '1px solid var(--sixt-border)',
                  position: 'relative',
                }}
              >
                {recommended && (
                  <span className="pill" style={{ position: 'absolute', top: 12, right: 12 }}>
                    Recommended
                  </span>
                )}
                <h4 style={{ margin: '0 0 6px 0' }}>{protection.name}</h4>
                <StarRating value={protection.starRating || 3} />
                <p className="muted" style={{ minHeight: 60 }}>{protection.description || 'Coverage tuned for your trip.'}</p>
                <p style={{ fontWeight: 700 }}>{formatPriceWithUnit(protection.price, protection.currency, protection.unit)}</p>
                <button type="button" onClick={() => toggleProtection(protection.id)}>
                  {active ? 'Remove' : 'Add protection'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="sixt-section-title">
          <h3 style={{ margin: 0 }}>Add-ons</h3>
          <div className="divider" aria-hidden />
          <p className="muted" style={{ margin: 0 }}>Family, business, and weather-aware picks.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {data?.addons?.map((addon: any) => {
            const active = selectedAddonIds.includes(addon.id);
            const recommended = data?.recommendedAddonIds?.includes(addon.id);
            return (
              <div
                key={addon.id}
                className="card"
                style={{ border: active ? '1px solid rgba(255,95,0,0.5)' : '1px solid var(--sixt-border)' }}
              >
                <div className="flex items-center justify-between">
                  <h4 style={{ margin: 0 }}>{addon.name}</h4>
                  {recommended && <span className="pill">Popular for your trip</span>}
                </div>
                <p className="muted" style={{ minHeight: 60 }}>{addon.description}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong>{formatPriceWithUnit(addon.finalPrice, addon.currency, addon.unit)}</strong>
                  {addon.originalPrice && (
                    <span className="muted" style={{ textDecoration: 'line-through' }}>
                      {formatPrice(addon.originalPrice, addon.currency)}
                    </span>
                  )}
                  {addon.discountPercentage ? (
                    <span className="pill" style={{ background: 'rgba(255,95,0,0.18)', borderColor: 'transparent' }}>
                      -{addon.discountPercentage}%
                    </span>
                  ) : null}
                </div>
                <button type="button" onClick={() => toggleAddon(addon.id)} style={{ marginTop: 8 }}>
                  {active ? 'Remove add-on' : 'Add to booking'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <div className="card sixt-footer-card">
        <div>
          <h3 style={{ margin: '0 0 4px 0' }}>Happy with these picks?</h3>
          <p className="muted" style={{ margin: 0 }}>You can still edit choices on checkout.</p>
        </div>
        <button type="button" onClick={handleCheckout}>Continue to checkout</button>
      </div>
    </div>
  );
}
