import {
  createBooking,
  getAvailableVehicles,
  getAvailableProtections,
  getAvailableAddons,
  getBooking,
} from '../clients/sixtClient.js';
import { getEmptyIntake, validateIntake } from '../models/intake.js';
import {
  computeRiskScores,
  recommendVehicleCategory,
  recommendProtections,
  recommendAddons,
  buildExplanations,
} from './smartGuardEngine.js';
import { MOCK_VEHICLES } from '../data/mockVehicles.js';

const prioritizeByTags = (items, preferredTags = [], key = 'tag') => {
  if (!Array.isArray(items)) return [];
  return [...items].sort((a, b) => {
    const aIdx = preferredTags.indexOf(a?.[key]);
    const bIdx = preferredTags.indexOf(b?.[key]);

    if (aIdx === -1 && bIdx === -1) return 0;
    if (aIdx === -1) return 1;
    if (bIdx === -1) return -1;
    return aIdx - bIdx;
  });
};

export async function buildRecommendations(intake, { bookingId } = {}) {
  const validation = validateIntake(intake);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors };
  }
  const normalizedIntake = validation.normalized || getEmptyIntake();
  const riskScores = computeRiskScores(normalizedIntake);
  const vehicleCategoryRecommendation = recommendVehicleCategory(normalizedIntake, riskScores);
  const protectionRecommendations = recommendProtections(normalizedIntake, riskScores);
  const addonRecommendations = recommendAddons(normalizedIntake, riskScores);

  const bookingPayload = {
    driver: normalizedIntake.driver,
    group: normalizedIntake.group,
    trip: normalizedIntake.trip,
    preferences: normalizedIntake.preferences,
    luggage: normalizedIntake.luggage,
  };

  let currentBookingId = bookingId;
  let vehicles = [];
  let protections = [];
  let addons = [];

  // Try to create booking and fetch data from SIXT API, but continue if it fails
  try {
    if (currentBookingId) {
      await getBooking(currentBookingId);
    } else {
      const bookingResponse = await createBooking(bookingPayload);
      currentBookingId = bookingResponse?.id || bookingResponse?.bookingId || bookingResponse?.data?.id;
    }

    if (currentBookingId) {
      try {
        vehicles = await getAvailableVehicles(currentBookingId);
      } catch (error) {
        console.warn('Failed to fetch vehicles from SIXT API:', error.message);
      }

      try {
        protections = await getAvailableProtections(currentBookingId);
      } catch (error) {
        console.warn('Failed to fetch protections from SIXT API:', error.message);
      }

      try {
        addons = await getAvailableAddons(currentBookingId);
      } catch (error) {
        console.warn('Failed to fetch addons from SIXT API:', error.message);
      }
    }
  } catch (error) {
    console.warn('SIXT API unavailable, continuing with recommendations based on intake data:', error.message);
    // Continue without booking ID - we can still provide recommendations
  }

  const candidateVehicles = Array.isArray(vehicles) && vehicles.length > 0 ? vehicles : MOCK_VEHICLES;

  const vehiclesOrdered = [...candidateVehicles].sort((a, b) => {
    const aMatch = a?.category === vehicleCategoryRecommendation ? 0 : 1;
    const bMatch = b?.category === vehicleCategoryRecommendation ? 0 : 1;
    return aMatch - bMatch;
  });

  const protectionsOrdered = prioritizeByTags(protections, protectionRecommendations);
  const addonsSuggested = prioritizeByTags(addons, addonRecommendations);

  const explanations = buildExplanations(normalizedIntake, riskScores, {
    vehicleCategory: vehicleCategoryRecommendation,
    protections: protectionRecommendations,
    addons: addonRecommendations,
  });

  return {
    valid: true,
    bookingId: currentBookingId,
    riskScores,
    vehicleCategoryRecommendation,
    vehiclesOrdered,
    protectionsOrdered,
    addonsSuggested,
    explanations,
  };
}
