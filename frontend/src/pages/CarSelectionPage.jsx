import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBookingVehicles } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import './CarSelectionPage.css';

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
  console.log("raw vehiclesOrdered:", vehiclesOrdered);
  console.log("raw recResult.vehiclesOrdered:", recommendationResult?.vehiclesOrdered);

  const protections = protectionsOrdered?.length ? protectionsOrdered : recommendationResult?.protectionsOrdered || [];
  const addons = addonsSuggested?.length ? addonsSuggested : recommendationResult?.addonsSuggested || [];

  // Handle case where vehicles might be nested in data property
  let actualVehicles = [];
  if (Array.isArray(vehicles)) {
    console.log("raw vehicles:", vehicles);
    actualVehicles = vehicles;
  } else if (vehicles && typeof vehicles === 'object') {
    actualVehicles = vehicles.data || vehicles.vehicles || vehicles.items || [];
    if (!Array.isArray(actualVehicles)) {
      // console.log("raw vehiclesOrdered:", vehiclesOrdered);
      // console.log("raw recResult.vehiclesOrdered:", recommendationResult?.vehiclesOrdered);
      // console.log("raw vehicles:", vehicles);

      actualVehicles = [];
    }
  }

  // Debug logging
  console.log('CarSelectionPage render:', {
    vehiclesOrderedLength: vehiclesOrdered?.length,
    recommendationResultVehiclesLength: recommendationResult?.vehiclesOrdered?.length,
    actualVehiclesLength: actualVehicles.length,
    hasRecommendationResult: !!recommendationResult,
    bookingId: recommendationResult?.bookingId,
  });

  const fetchVehicles = useCallback(async () => {
    if (!bookingId || loadingVehicles || actualVehicles.length > 0) return;

    setLoadingVehicles(true);
    setFetchError('');

    try {
      const response = await getBookingVehicles(bookingId);
      let vehiclesFromApi = [];
      
      if (Array.isArray(response)) {
        vehiclesFromApi = response;
      } else if (response && typeof response === 'object') {
        // SIXT API returns vehicles in 'deals' array
        if (Array.isArray(response.deals)) {
          vehiclesFromApi = response.deals.map((deal) => {
            const vehicle = deal.vehicle || {};
            const pricing = deal.pricing || {};
            return {
              id: vehicle.id,
              _id: vehicle.id,
              name: vehicle.model || vehicle.brand,
              model: vehicle.model,
              brand: vehicle.brand,
              modelAnnex: vehicle.modelAnnex,
              category: vehicle.groupType,
              class: vehicle.groupType,
              seats: vehicle.passengersCount,
              passengerCapacity: vehicle.passengersCount,
              transmission: vehicle.transmissionType,
              transmissionType: vehicle.transmissionType,
              fuelType: vehicle.fuelType,
              fuel: vehicle.fuelType,
              images: vehicle.images || [],
              price: pricing.displayPrice?.amount || pricing.listPrice?.amount || pricing.totalPrice?.amount || 0,
              dailyRate: pricing.displayPrice?.amount || pricing.listPrice?.amount || pricing.totalPrice?.amount || 0,
              listPrice: pricing.listPrice?.amount || 0,
              currency: pricing.displayPrice?.currency || pricing.listPrice?.currency || pricing.totalPrice?.currency || 'EUR',
              pricing: pricing,
            };
          });
        } else {
          vehiclesFromApi = response.vehicles || response.data || [];
        }
      }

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
            const modelAnnex = vehicle?.modelAnnex ? ` ${vehicle.modelAnnex}` : '';
            const fullName = vehicleName + modelAnnex;
            // Try multiple price sources: price, dailyRate, rate, listPrice, or pricing object
            const price = vehicle?.price || vehicle?.dailyRate || vehicle?.rate || vehicle?.listPrice || vehicle?.cost || vehicle?.pricing?.displayPrice?.amount || vehicle?.pricing?.listPrice?.amount || 0;
            const currency = vehicle?.currency || vehicle?.pricing?.displayPrice?.currency || vehicle?.pricing?.listPrice?.currency || 'EUR';
            const category = vehicle?.category || vehicle?.class || 'Standard';
            const seats = vehicle?.seats || vehicle?.passengerCapacity || 'N/A';
            const transmission = vehicle?.transmission || vehicle?.transmissionType || '';
            const fuelType = vehicle?.fuelType || vehicle?.fuel || '';

            const imageUrl = vehicle?.images?.[0] || vehicle?.image || null;
            const hasPrice = price > 0 || vehicle?.listPrice > 0;
            const displayPrice = price > 0 ? price : vehicle?.listPrice || 0;

            return (
              <div key={vehicleId} className="vehicle-card">
                {imageUrl && (
                  <div className="vehicle-image-container">
                    <img src='frontend/data/sixtcarbackground.jpg' className="background-image" />
                    <img src={imageUrl} alt={fullName} className="vehicle-image" />
                  </div>
                )}
                <div className="vehicle-card-content">
                  <div className="vehicle-header">
                    <h3>{fullName}</h3>
                    {hasPrice && (
                      <div className="vehicle-price">
                        <span className="price-amount">
                          {typeof displayPrice === 'number' ? `${currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency}${displayPrice.toFixed(2)}` : displayPrice}
                        </span>
                        <span className="price-period">/day</span>
                        {vehicle?.listPrice && price === 0 && vehicle.listPrice > 0 && (
                          <span className="price-note">List price</span>
                        )}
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
