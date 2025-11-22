import React, { useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useBooking } from '../context/BookingContext';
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
  const { vehiclesOrdered, selectedVehicle, setSelectedVehicle, bookingId } = useBooking();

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

  return (
    <div className="stage-card">
      <div className="stage-header">
        <div>
          <p className="eyebrow">Step 4 · Car details</p>
          <h2>{vehicleName(currentVehicle)}</h2>
          <p className="muted">
            Confirm this ride or switch to another nearby option. We will keep booking {bookingId || 'details'} in sync.
          </p>
        </div>
        <div className="pill">Selected</div>
      </div>

      <div className="detail-body">
        <div className="detail-main">
          {currentVehicle?.image && (
            <img src={currentVehicle.image} alt={vehicleName(currentVehicle)} />
          )}
          <p className="muted">{vehicleMeta(currentVehicle) || 'SIXT fleet vehicle'}</p>
          {currentVehicle?.description && <p>{currentVehicle.description}</p>}
        </div>
        <div className="detail-actions">
          <button type="button" onClick={() => navigate('/')}>Back</button>
          <button type="button" onClick={() => handleContinue(currentVehicle)}>
            Continue with this car
          </button>
        </div>
      </div>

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
