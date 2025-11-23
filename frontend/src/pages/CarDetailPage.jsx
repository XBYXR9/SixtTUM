import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { assignVehicle } from '../api/booking';
import { useBooking } from '../context/BookingContext.tsx';
import './CarDetailPage.css';

export default function CarDetailPage() {
  const params = useParams();
  const { vehicleId, bookingId: routeBookingId } = params;
  const navigate = useNavigate();
  const location = useLocation();
  const { bookingId, vehiclesOrdered, selectedVehicle, setSelectedVehicle, recommendationResult } = useBooking();
  const bookingIdFromParams = routeBookingId || bookingId;

  const vehicles = vehiclesOrdered?.length ? vehiclesOrdered : recommendationResult?.vehiclesOrdered || [];
  const vehicleFromState = location.state?.vehicle;
  const vehicleFromList = vehicles.find((v, idx) => `${v?.id || v?._id || idx}` === vehicleId);
  const vehicle = vehicleFromState || vehicleFromList || selectedVehicle || vehicles[0];

  if (!vehicle) {
    return (
      <div className="card">
        <h2>No car selected</h2>
        <p className="muted">Return to the car list to choose a vehicle.</p>
        <button type="button" onClick={() => navigate(`/booking/${bookingIdFromParams}/vehicles`)}>
          Back to cars
        </button>
      </div>
    );
  }

  const handleConfirm = async () => {
    setSelectedVehicle(vehicle);
    if (bookingIdFromParams && vehicle?.id) {
      try {
        await assignVehicle(bookingIdFromParams, `${vehicle.id}`);
      } catch (error) {
        console.error('Failed to assign vehicle', error);
      }
    }
    navigate(`/booking/${bookingIdFromParams}/protections`);
  };

  return (
    <div className="card detail-card">
      <h2>{vehicle?.name || vehicle?.model || 'Vehicle detail'}</h2>
      <p className="muted">Category: {vehicle?.category || 'N/A'}</p>
      <div className="feature-grid">
        <div>
          <p className="label">Seats</p>
          <p className="value">{vehicle?.seats || '—'}</p>
        </div>
        <div>
          <p className="label">Gearbox</p>
          <p className="value">{vehicle?.gearbox || vehicle?.transmission || '—'}</p>
        </div>
        <div>
          <p className="label">Fuel</p>
          <p className="value">{vehicle?.fuel || '—'}</p>
        </div>
        <div>
          <p className="label">Doors</p>
          <p className="value">{vehicle?.doors || '—'}</p>
        </div>
      </div>
      <div className="detail-actions">
        <button
          type="button"
          className="ghost"
          onClick={() => navigate(`/booking/${bookingIdFromParams}/vehicles`)}
        >
          Back to list
        </button>
        <button type="button" onClick={handleConfirm}>
          Confirm vehicle
        </button>
      </div>
    </div>
  );
}
