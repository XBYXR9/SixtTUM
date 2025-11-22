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
  if (currentBookingId) {
    await getBooking(currentBookingId);
  } else {
    const bookingResponse = await createBooking(bookingPayload);
    currentBookingId = bookingResponse?.id || bookingResponse?.bookingId || bookingResponse?.data?.id;
  }

  if (!currentBookingId) {
    throw new Error('Booking could not be created');
  }

  const vehicles = await getAvailableVehicles(currentBookingId);
  const protections = await getAvailableProtections(currentBookingId);
  const addons = await getAvailableAddons(currentBookingId);

  const vehiclesOrdered = Array.isArray(vehicles)
    ? [...vehicles].sort((a, b) => {
        const aMatch = a?.category === vehicleCategoryRecommendation ? 0 : 1;
        const bMatch = b?.category === vehicleCategoryRecommendation ? 0 : 1;
        return aMatch - bMatch;
      })
    : [];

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
