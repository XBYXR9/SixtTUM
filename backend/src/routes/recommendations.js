import express from 'express';
import {
  fetchSixtDataForForm,
  finalizeBooking,
  normalizeAddon,
  normalizeProtection,
  normalizeVehicle,
  recommendAddons,
  recommendProtections,
  scoreVehicle,
} from '../services/recommendationEngine.js';
import { createBooking } from '../clients/sixtClient.js';

const router = express.Router();

function flattenVehicles(vehiclesRaw = []) {
  if (Array.isArray(vehiclesRaw?.deals)) return vehiclesRaw.deals;
  if (Array.isArray(vehiclesRaw)) return vehiclesRaw;
  if (Array.isArray(vehiclesRaw?.vehicles)) return vehiclesRaw.vehicles;
  return [];
}

function flattenProtections(protectionsRaw = []) {
  if (Array.isArray(protectionsRaw?.packages)) return protectionsRaw.packages;
  if (Array.isArray(protectionsRaw?.protections)) return protectionsRaw.protections;
  if (Array.isArray(protectionsRaw)) return protectionsRaw;
  if (protectionsRaw && typeof protectionsRaw === 'object') return Object.values(protectionsRaw);
  return [];
}

router.post('/recommendations', async (req, res) => {
  const formData = req.body?.formData || req.body;
  try {
    const { bookingId, vehiclesRaw, protectionsRaw, addonsRaw } = await fetchSixtDataForForm(formData);

    const vehiclesNormalized = flattenVehicles(vehiclesRaw).map(normalizeVehicle);
    const protectionsNormalized = flattenProtections(protectionsRaw).map(normalizeProtection);
    const addonsNormalized = (addonsRaw?.addons || addonsRaw || []).map(normalizeAddon);

    let recommendedVehicleId = null;
    let topScore = -Infinity;
    vehiclesNormalized.forEach((vehicle) => {
      const score = scoreVehicle(vehicle, formData);
      if (score > topScore) {
        topScore = score;
        recommendedVehicleId = vehicle.id;
      }
    });

    const recommendedProtectionIds = recommendProtections(formData, protectionsNormalized);
    const recommendedAddonIds = recommendAddons(formData, addonsNormalized);

    res.json({
      bookingId,
      vehicles: vehiclesNormalized,
      recommendedVehicleId,
      protections: protectionsNormalized,
      recommendedProtectionIds,
      addons: addonsNormalized,
      recommendedAddonIds,
    });
  } catch (error) {
    console.error('Failed to build recommendations', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/checkout', async (req, res) => {
  const { formData, bookingId: providedBookingId, selectedVehicleId, selectedProtectionIds = [], selectedAddonIds = [] } =
    req.body || {};

  try {
    let bookingId = providedBookingId;
    if (!bookingId && formData) {
      const bookingResponse = await createBooking({ driver: { age: formData.driverAge } });
      bookingId = bookingResponse?.id || bookingResponse?.bookingId || bookingResponse?.data?.id;
    }

    const booking = await finalizeBooking({
      bookingId,
      vehicleId: selectedVehicleId,
      protectionIds: selectedProtectionIds,
      addonIds: selectedAddonIds,
    });

    res.json({ success: true, bookingId, booking });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
