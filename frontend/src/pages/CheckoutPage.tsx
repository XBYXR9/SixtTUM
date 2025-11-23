import { FormEvent, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { checkoutTrip } from '../api/backendApi';
import { StarRating } from '../components/StarRating.tsx';

function formatPrice(amount?: number, currency?: string) {
  const safeAmount = typeof amount === 'number' ? amount : 0;
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: currency || 'EUR',
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state || {}) as any;
  const { recommendation, formData, selectedVehicleId, selectedProtectionIds = [], selectedAddonIds = [] } = state;

  const [paymentInfo, setPaymentInfo] = useState({
    name: '',
    cardNumber: '4242 4242 4242 4242',
    expiry: '12/28',
    cvc: '123',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<any>(null);

  const vehicle = recommendation?.vehicles?.find((v: any) => v.id === (selectedVehicleId || recommendation?.recommendedVehicleId));
  const protections = recommendation?.protections?.filter((p: any) => selectedProtectionIds.includes(p.id)) || [];
  const addons = recommendation?.addons?.filter((a: any) => selectedAddonIds.includes(a.id)) || [];

  const total = useMemo(() => {
    const vehicleTotal = vehicle?.price?.amount || 0;
    const protectionTotal = protections.reduce((sum: number, p: any) => sum + (p.price || 0), 0);
    const addonTotal = addons.reduce((sum: number, a: any) => sum + (a.finalPrice || 0), 0);
    return vehicleTotal + protectionTotal + addonTotal;
  }, [vehicle, protections, addons]);

  if (!formData || !recommendation) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <p>Please restart from the trip form.</p>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await checkoutTrip({
        formData,
        bookingId: recommendation.bookingId,
        selectedVehicleId: vehicle?.id,
        selectedProtectionIds,
        selectedAddonIds,
        paymentInfo,
      });
      setConfirmation(response);
    } catch (err: any) {
      setError(err?.message || 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation?.success) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 space-y-3">
        <h1>Booking confirmed 🎉</h1>
        <p className="muted">Booking ID: {confirmation.bookingId || confirmation.booking?.id}</p>
        <p>Vehicle: {vehicle?.name}</p>
        <p>Pickup: {formData.pickupTimeOfDay} • {formData.destinationType}</p>
        <button type="button" onClick={() => navigate('/')}>Back home</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 grid gap-6 md:grid-cols-[2fr,1fr]">
      <div className="card space-y-4">
        <h2 style={{ margin: 0 }}>Checkout</h2>
        <p className="muted">Fake card form for demo purposes only.</p>

        <div className="card" style={{ background: 'rgba(255,95,0,0.04)' }}>
          <h3 style={{ marginTop: 0 }}>Trip summary</h3>
          <p className="muted" style={{ marginTop: 0 }}>
            {formData.passengers} passengers • {formData.destinationType} • {formData.expectedWeather}
          </p>
          {vehicle && (
            <div className="flex gap-3">
              {vehicle.image && <img src={vehicle.image} alt={vehicle.name} style={{ width: 120, borderRadius: 10 }} />}
              <div>
                <p className="pill" style={{ display: 'inline-block' }}>
                  Selected vehicle
                </p>
                <h4 style={{ margin: '4px 0' }}>{vehicle.name}</h4>
                <p className="muted" style={{ margin: 0 }}>
                  {vehicle.seats} seats • {vehicle.category}
                </p>
              </div>
            </div>
          )}

          <div>
            <h4>Protections</h4>
            {protections.length === 0 && <p className="muted">None selected</p>}
            {protections.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between">
                <div>
                  <p style={{ margin: 0 }}>{p.name}</p>
                  <StarRating value={p.starRating || 3} />
                </div>
                <strong>{formatPrice(p.price, p.currency)}</strong>
              </div>
            ))}
          </div>

          <div>
            <h4>Add-ons</h4>
            {addons.length === 0 && <p className="muted">None selected</p>}
            {addons.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between">
                <p style={{ margin: 0 }}>{a.name}</p>
                <strong>{formatPrice(a.finalPrice, a.currency)}</strong>
              </div>
            ))}
          </div>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-2">
            <span>Cardholder name</span>
            <input
              type="text"
              value={paymentInfo.name}
              onChange={(e) => setPaymentInfo({ ...paymentInfo, name: e.target.value })}
              required
            />
          </label>
          <label className="flex flex-col gap-2">
            <span>Card number</span>
            <input
              type="text"
              value={paymentInfo.cardNumber}
              onChange={(e) => setPaymentInfo({ ...paymentInfo, cardNumber: e.target.value })}
              required
            />
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span>Expiry</span>
              <input
                type="text"
                value={paymentInfo.expiry}
                onChange={(e) => setPaymentInfo({ ...paymentInfo, expiry: e.target.value })}
                required
              />
            </label>
            <label className="flex flex-col gap-2">
              <span>CVC</span>
              <input
                type="text"
                value={paymentInfo.cvc}
                onChange={(e) => setPaymentInfo({ ...paymentInfo, cvc: e.target.value })}
                required
              />
            </label>
          </div>

          {error && <p className="muted" style={{ color: '#ff8a8a' }}>{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Finalizing booking…' : 'Book now'}
          </button>
        </form>
      </div>

      <aside className="card space-y-3">
        <h3 style={{ marginTop: 0 }}>Total</h3>
        <p className="muted" style={{ margin: 0 }}>Est. price for selected vehicle + extras.</p>
        <p style={{ fontSize: '1.8rem', margin: '8px 0' }}>{formatPrice(total, vehicle?.price?.currency)}</p>
      </aside>
    </div>
  );
}
