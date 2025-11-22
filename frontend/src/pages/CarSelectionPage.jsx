import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBookingVehicles } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import { normalizeVehiclesResponse } from '../utils/vehicleMapping.js';
import './CarSelectionPage.css';

function currencySymbol(currency) {
  if (!currency) return '€';
  const code = currency.toUpperCase();
  if (code === 'EUR') return '€';
  if (code === 'USD') return '$';
  return `${code} `;
}

export default function CarSelectionPage() {
  const navigate = useNavigate();
  const {
    intake,
    recommendationResult,
    smartGuardTips,
    vehiclesOrdered,
    protectionsOrdered,
    addonsSuggested,
    setSelectedVehicle,
    setRecommendationResult,
    bookingId,
  } = useBooking();

  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // Get vehicles from context or recommendation result
  const vehicles = vehiclesOrdered?.length ? vehiclesOrdered : recommendationResult?.vehiclesOrdered || [];
  const protections = protectionsOrdered?.length ? protectionsOrdered : recommendationResult?.protectionsOrdered || [];
  const addons = addonsSuggested?.length ? addonsSuggested : recommendationResult?.addonsSuggested || [];

  // Normalize vehicles so the board can render SIXT deal payloads
  const actualVehicles = normalizeVehiclesResponse(vehicles);

  const fetchVehicles = useCallback(async () => {
    if (!bookingId || loadingVehicles || actualVehicles.length > 0) return;

    setLoadingVehicles(true);
    setFetchError('');

    try {
      const response = await getBookingVehicles(bookingId);
      const vehiclesFromApi = normalizeVehiclesResponse(response);

      setRecommendationResult({
        ...(recommendationResult || {}),
        bookingId,
        vehiclesOrdered: vehiclesFromApi,
      });
    } catch (error) {
      setFetchError(error.message || 'Failed to load vehicles from SIXT');
    } finally {
      setLoadingVehicles(false);
    }
  }, [actualVehicles.length, bookingId, loadingVehicles, recommendationResult, setRecommendationResult]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const handleVehicleSelect = (vehicle, idx) => {
    setSelectedVehicle(vehicle);
    const vehicleId = vehicle?.id || vehicle?._id || idx;
    navigate(`/car/${vehicleId}`);
  };

  return (
    <div className="car-selection-page">
      <div className="page-header">
        <h1>Available Vehicles</h1>
        <p className="muted">Select a vehicle for your trip</p>
      </div>

      {actualVehicles.length === 0 ? (
        <div className="card">
          <h2>No vehicles available</h2>
          {loadingVehicles ? (
            <p className="muted">Loading available vehicles from SIXT...</p>
          ) : (
            <p className="muted">Please try again or contact support.</p>
          )}
          {fetchError && <p className="muted">{fetchError}</p>}
          {bookingId && (
            <button type="button" onClick={fetchVehicles} disabled={loadingVehicles}>
              Retry fetching vehicles
            </button>
          )}
          <button type="button" onClick={() => navigate('/')}>Back to intake</button>
        </div>
      ) : (
        <div className="vehicle-grid">
          {actualVehicles.map((vehicle, idx) => {
            const vehicleId = vehicle?.id || vehicle?._id || idx;
            const vehicleName = vehicle?.name || vehicle?.model || vehicle?.brand || 'Vehicle';
            const price = vehicle?.price ?? vehicle?.dailyRate ?? vehicle?.rate ?? vehicle?.cost;
            const category = vehicle?.category || vehicle?.class || 'Standard';
            const seats = vehicle?.seats || vehicle?.passengerCapacity || 'N/A';
            const transmission = vehicle?.transmission || vehicle?.transmissionType || '';
            const fuelType = vehicle?.fuelType || vehicle?.fuel || '';
            const pricePrefix = vehicle?.pricePrefix || '';
            const priceSuffix = vehicle?.priceSuffix || '/day';
            const priceCurrency = vehicle?.priceCurrency || vehicle?.currency;

            return (
              <div key={vehicleId} className="vehicle-card">
                <div className="vehicle-card-content">
                  <div className="vehicle-header">
                    <h3>{vehicleName}</h3>
                    {price !== undefined && price !== null && (
                      <div className="vehicle-price">
                        <span className="price-amount">
                          {pricePrefix}
                          {typeof price === 'number' ? `${currencySymbol(priceCurrency)}${price.toFixed(2)}` : price}
                        </span>
                        <span className="price-period">{priceSuffix}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="vehicle-details">
                    <div className="detail-item">
                      <span className="detail-label">Category</span>
                      <span className="detail-value">{category}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Seats</span>
                      <span className="detail-value">{seats}</span>
                    </div>
                    {transmission && (
                      <div className="detail-item">
                        <span className="detail-label">Transmission</span>
                        <span className="detail-value">{transmission}</span>
                      </div>
                    )}
                    {fuelType && (
                      <div className="detail-item">
                        <span className="detail-label">Fuel</span>
                        <span className="detail-value">{fuelType}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="select-vehicle-btn"
                    onClick={() => handleVehicleSelect(vehicle, idx)}
                  >
                    Select Vehicle
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {recommendationResult?.explanations?.length > 0 && (
        <div className="card recommendations-info">
          <h3>Why these matches</h3>
          <ul className="list">
            {recommendationResult.explanations.map((text, idx) => (
              <li key={idx}>{text}</li>
            ))}
          </ul>
        </div>
      )}

    </div>
  );
}
