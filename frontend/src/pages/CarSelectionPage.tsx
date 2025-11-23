import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import '../styles/CarSelectionPage.css';

type Vehicle = {
  id?: string | number;
  name?: string;
  model?: string;
  category?: string;
  class?: string;
  seats?: number;
  luggageCapacity?: number;
  luggage?: number;
  fuelType?: string;
  transmission?: string;
  fuel?: string;
  [key: string]: unknown;
};

type RecommendationResult = {
  bookingId?: string;
  riskScores?: Record<string, number>;
  vehicleCategoryRecommendation?: string;
  vehiclesOrdered?: Vehicle[];
  protectionsOrdered?: unknown[];
  addonsSuggested?: unknown[];
  explanations?: string[];
  [key: string]: unknown;
};

type CarSelectionState = {
  recommendationResult?: RecommendationResult | null;
  intake?: Record<string, unknown> | null;
};

type CarSelectionPageProps = CarSelectionState & {
  onSelectVehicle?: (args: {
    vehicle: Vehicle;
    bookingId?: string;
    recommendationResult?: RecommendationResult | null;
    intake?: Record<string, unknown> | null;
    targetPath: string;
  }) => void;
};

function parseStoredState(key: string): CarSelectionState | null {
  if (typeof window === 'undefined') return null;
  const stored = sessionStorage.getItem(key);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as CarSelectionState;
  } catch (error) {
    console.error('Failed to parse stored car selection state', error);
    return null;
  }
}

function resolveHistoryState(): CarSelectionState | null {
  if (typeof window === 'undefined') return null;
  const historyState = window.history.state;
  if (!historyState || typeof historyState !== 'object') return null;
  return (historyState as Record<string, unknown>).usr as CarSelectionState
    ?? (historyState as Record<string, unknown>).state as CarSelectionState
    ?? (historyState as CarSelectionState);
}

export default function CarSelectionPage(props: CarSelectionPageProps) {
  const navigate = useNavigate();
  const params = useParams();
  const historyState = useMemo(() => resolveHistoryState(), []);
  const storedState = useMemo(() => parseStoredState('car-selection-state'), []);

  const recommendationResult = props.recommendationResult
    ?? historyState?.recommendationResult
    ?? storedState?.recommendationResult
    ?? null;

  const intake = props.intake ?? historyState?.intake ?? storedState?.intake ?? null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (recommendationResult || intake) {
      sessionStorage.setItem(
        'car-selection-state',
        JSON.stringify({ recommendationResult, intake }),
      );
    }
  }, [intake, recommendationResult]);

  const vehicles = recommendationResult?.vehiclesOrdered ?? [];
  const orderedVehicles = useMemo(() => {
    const list = Array.isArray(vehicles) ? [...vehicles] : [];
    list.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    return list;
  }, [vehicles]);
  const recommendedCategory = recommendationResult?.vehicleCategoryRecommendation
    ?? (intake as Record<string, unknown> | undefined)?.vehicleCategory
    ?? 'Personalized selection';
  const aiHint = recommendationResult?.explanations?.[0];
  const recommendedVehicleId = recommendationResult?.recommendedVehicleId || orderedVehicles?.[0]?.id;

  const handleSelectVehicle = (vehicle: Vehicle) => {
    const bookingId = recommendationResult?.bookingId || params.bookingId || 'current';
    const targetPath = `/booking/${bookingId}/vehicle/${vehicle?.id ?? vehicle?.model ?? vehicle?.name ?? 'selected'}`;
    const navigationState = { bookingId, vehicle, recommendationResult, intake };

    if (props.onSelectVehicle) {
      props.onSelectVehicle({ ...navigationState, targetPath });
      return;
    }

    sessionStorage.setItem('car-detail-state', JSON.stringify(navigationState));
    navigate(targetPath, { state: { vehicle } });
  };

  if (!recommendationResult) {
    return (
      <div className="car-selection-page">
        <div className="card">
          <h2>Choose a car</h2>
          <p className="empty-state">
            We could not find recommendations to show here. Please start a new SmartGuard
            session to get tailored car suggestions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="car-selection-page">
      <div className="summary-banner card">
        <div>
          <p className="muted">Recommended category</p>
          <h2>{recommendedCategory}</h2>
          {intake && (
            <p className="muted">
              Based on your intake details, we picked options that should match your trip.
            </p>
          )}
        </div>
        {aiHint && (
          <div className="ai-hint">
            <strong>Why this pick:</strong>
            <div>{aiHint}</div>
          </div>
        )}
      </div>

      <div className="car-grid">
        {orderedVehicles.length === 0 && (
          <div className="card empty-state">No vehicles returned from SmartGuard.</div>
        )}

        {orderedVehicles.map((vehicle, index) => {
          const isRecommended = `${vehicle.id}` === `${recommendedVehicleId}` || index === 0;
          const badge = vehicle.recommendationLabel || (isRecommended ? 'Recommended for you' : 'Smart match');
          const subtitle = vehicle.category ?? vehicle.class ?? 'Category unavailable';
          const specs = [
            vehicle.seats ? `${vehicle.seats} seats` : null,
            (vehicle.luggageCapacity ?? vehicle.luggage)
              ? `${vehicle.luggageCapacity ?? vehicle.luggage} luggage`
              : null,
            vehicle.fuelType ?? vehicle.fuel ? `${vehicle.fuelType ?? vehicle.fuel}` : null,
            vehicle.transmission ?? null,
          ].filter(Boolean) as string[];

          return (
            <button
              key={`${vehicle.id ?? vehicle.model ?? vehicle.name ?? index}`}
              type="button"
              className={`car-card ${isRecommended ? 'recommended' : ''}`}
              onClick={() => handleSelectVehicle(vehicle)}
            >
              {isRecommended && <span className="recommendation-chip prominent">{badge}</span>}
              <h3 className="car-title">{vehicle.name ?? vehicle.model ?? 'Vehicle option'}</h3>
              <p className="car-subtitle">{subtitle}</p>
              {specs.length > 0 && (
                <div className="car-specs">
                  {specs.map((spec) => (
                    <span key={spec} className="spec-chip">{spec}</span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
