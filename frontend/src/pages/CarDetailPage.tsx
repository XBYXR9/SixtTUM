import React, { useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
import { formatMoney, normalizePrice } from '../utils/pricing';
import '../components/CarDetail.css';

function vehicleName(vehicle: any) {
  return vehicle?.name || vehicle?.model || vehicle?.displayName || 'Vehicle';
}

function vehicleMeta(vehicle: any) {
  const parts: string[] = [];
  if (vehicle?.category) parts.push(vehicle.category);
  if (vehicle?.fuelType) parts.push(vehicle.fuelType);
  if (vehicle?.transmission) parts.push(vehicle.transmission);
  if (vehicle?.seats) parts.push(`${vehicle.seats} seats`);
  if (vehicle?.luggage) parts.push(`${vehicle.luggage} luggage`);
  if (vehicle?.doors) parts.push(`${vehicle.doors} doors`);
  return parts.join(' · ');
}

export default function CarDetailPage() {
  const { carId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { vehiclesOrdered, selectedVehicle, setSelectedVehicle, bookingId, intake, recommendationResult } = useBooking();

  const vehicleFromState = (location.state as { vehicle?: any })?.vehicle;
  const currentVehicle = useMemo(() => {
    if (vehicleFromState) return vehicleFromState;
    const found = vehiclesOrdered.find(
      (car, idx) => `${car?.id || car?._id || idx}` === (carId || '')
    );
    return found || selectedVehicle || vehiclesOrdered[0];
  }, [vehicleFromState, vehiclesOrdered, selectedVehicle, carId]);

  const similarOptions = useMemo(() => {
    if (!currentVehicle) return [];
    const currentIndex = vehiclesOrdered.findIndex((car) => car === currentVehicle);
    const start = Math.max(0, currentIndex - 1);
    const end = start + 4;
    const slice = vehiclesOrdered.slice(start, end);
    return slice.filter((car) => car !== currentVehicle).slice(0, 3);
  }, [currentVehicle, vehiclesOrdered]);

  const handleContinue = (vehicle: any) => {
    setSelectedVehicle(vehicle);
    navigate('/protection', { state: { from: 'car-detail' } });
  };

  if (!currentVehicle) {
    return (
      <div className="card" style={{ marginTop: '24px' }}>
        <h2>No car selected</h2>
        <p className="muted">Return to the recommendations to pick a vehicle first.</p>
        <button type="button" onClick={() => navigate('/')}>Back to SmartGuard</button>
      </div>
    );
  }

  const price = normalizePrice(currentVehicle?.pricing || currentVehicle?.price);
  const hasPickupDeal = Boolean(
    price.discounted && price.base && price.discounted.amount < price.base.amount,
  );

  const stats = useMemo(
    () => [
      { label: 'Seats', value: currentVehicle?.seats || currentVehicle?.passengerCapacity || '—' },
      { label: 'Luggage', value: currentVehicle?.luggage || currentVehicle?.luggageCapacity || currentVehicle?.bagsCount || '—' },
      { label: 'Transmission', value: currentVehicle?.transmission || currentVehicle?.transmissionType || 'Auto' },
      { label: 'Fuel', value: currentVehicle?.fuelType || currentVehicle?.fuel || '—' },
      { label: 'Category', value: currentVehicle?.category || currentVehicle?.class || 'SIXT fleet' },
      { label: 'Match score', value: currentVehicle?.matchScore ? `${Math.round(currentVehicle.matchScore)} pts` : 'Personalized' },
    ],
    [currentVehicle],
  );

  const isTopRecommendation =
    (recommendationResult?.recommendedVehicleId &&
      `${recommendationResult.recommendedVehicleId}` === `${currentVehicle?.id}`) ||
    similarOptions.length === 0;

  return (
    <div className="car-detail-page">
      <section className="car-hero">
        <div className="hero-copy">
          <p className="eyebrow">Step 4 · Car details</p>
          <div className="title-row">
            <h1>{vehicleName(currentVehicle)}</h1>
            {isTopRecommendation && <span className="hero-badge">Recommended for you</span>}
          </div>
          <p className="muted">
            Tuned to {intake?.group?.totalPassengers || 'your'} passenger party with{' '}
            {intake?.luggage?.largeSuitcases ? `${intake.luggage.largeSuitcases} suitcases` : 'roomy storage'} and{' '}
            {intake?.preferences?.budgetLevel ? ` ${intake.preferences.budgetLevel} budget preferences.` : ' balanced comfort.'}
          </p>

          <div className="price-callout">
            <div className="price-stack">
              <span className={hasPickupDeal ? 'muted line-through' : ''}>
                {formatMoney(price.base ? { ...price.base, suffix: price.base?.suffix || '/day' } : null)}
              </span>
              {hasPickupDeal && price.discounted && (
                <>
                  <span className="accent-price">{formatMoney({ ...price.discounted, suffix: '/day' })}</span>
                  <small className="muted">Potential discounted pickup rate</small>
                </>
              )}
            </div>
            {price.discountPercentage ? (
              <span className="pill subtle">-{price.discountPercentage}% pickup bonus</span>
            ) : null}
          </div>

          <div className="hero-actions">
            <button type="button" className="ghost" onClick={() => navigate('/cars')}>
              Back to cars
            </button>
            <button type="button" className="primary" onClick={() => handleContinue(currentVehicle)}>
              Continue with this car
            </button>
          </div>
        </div>
        <div className="hero-visual">
          <div className="glow" />
          {currentVehicle?.image ? (
            <img src={currentVehicle.image} alt={vehicleName(currentVehicle)} />
          ) : (
            <div className="image-fallback">SIXT</div>
          )}
          <div className="meta-chip">{vehicleMeta(currentVehicle) || 'SIXT fleet vehicle'}</div>
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            <p className="label">{stat.label}</p>
            <p className="value">{stat.value}</p>
          </div>
        ))}
      </section>

      {currentVehicle?.description && (
        <section className="detail-panel">
          <h3>What makes this special</h3>
          <p className="muted">{currentVehicle.description}</p>
        </section>
      )}

      {similarOptions.length > 0 && (
        <div className="alt-list">
          <p className="muted">Similar options</p>
          <div className="vehicle-grid">
            {similarOptions.map((alt, idx) => (
              <button
                key={alt?.id || alt?._id || idx}
                className="vehicle-card subtle"
                type="button"
                onClick={() => handleContinue(alt)}
              >
                <div className="vehicle-name">{vehicleName(alt)}</div>
                <div className="vehicle-meta">{vehicleMeta(alt) || 'In fleet'}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
