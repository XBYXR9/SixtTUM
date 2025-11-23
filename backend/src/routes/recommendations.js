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

function buildFallbackRecommendations(formData = {}) {
  const isFamily = formData.groupType === 'family' || formData.hasChildren;
  const isWinter = formData.expectedWeather === 'snow' || formData.destinationType === 'mountains';

  const vehiclesNormalized = [
    normalizeVehicle({
      id: 'bmw-3-series',
      brand: 'BMW',
      model: '3 Series Touring',
      groupType: 'Premium',
      passengersCount: 5,
      luggage: 4,
      transmissionType: 'Automatic',
      fuelType: 'Mild Hybrid',
      images: ['https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=900&q=80'],
      pricing: { displayPrice: { amount: 89, currency: 'EUR', unit: 'PER_DAY' } },
    }),
    normalizeVehicle({
      id: 'audi-q5',
      brand: 'Audi',
      model: 'Q5 Quattro',
      groupType: 'SUV',
      passengersCount: 5,
      luggage: 5,
      transmissionType: 'Automatic',
      fuelType: 'Petrol',
      attributes: ['awd', 'lane_assist'],
      images: ['https://images.unsplash.com/photo-1542281286-9e0a16bb7366?auto=format&fit=crop&w=900&q=80'],
      pricing: { displayPrice: { amount: 99, currency: 'EUR', unit: 'PER_DAY' } },
    }),
    normalizeVehicle({
      id: 'vw-golf',
      brand: 'Volkswagen',
      model: 'Golf',
      groupType: 'Compact',
      passengersCount: 5,
      luggage: 3,
      transmissionType: 'Automatic',
      fuelType: 'Petrol',
      images: ['https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=900&q=80'],
      pricing: { displayPrice: { amount: 64, currency: 'EUR', unit: 'PER_DAY' } },
    }),
  ];

  const protectionsNormalized = [
    normalizeProtection({
      id: 'smart_protection',
      name: 'Smart Protection',
      description: 'Reduces deductible and protects glass, tires, roof, and underbody.',
      price: { amount: 18, currency: 'EUR', unit: 'PER_DAY' },
    }),
    normalizeProtection({
      id: 'all_inclusive',
      name: 'All Inclusive',
      description: 'Zero excess, theft cover, and premium roadside assistance.',
      price: { amount: 26, currency: 'EUR', unit: 'PER_DAY' },
    }),
    normalizeProtection({
      id: 'basic_cover',
      name: 'Basic Cover',
      description: 'Liability plus modest deductible on damage and theft.',
      price: { amount: 12, currency: 'EUR', unit: 'PER_DAY' },
    }),
  ];

  const addonsNormalized = [
    normalizeAddon({
      id: 'sixt_connect',
      name: 'SIXT Connect Wi‑Fi',
      description: 'Unlimited 4G hotspot with live navigation updates.',
      displayPrice: { amount: 9, currency: 'EUR', unit: 'PER_DAY' },
      discountPercentage: 20,
    }),
    normalizeAddon({
      id: 'additional_driver',
      name: 'Additional Driver',
      description: 'Share the drive without paperwork at the counter.',
      displayPrice: { amount: 14, currency: 'EUR', unit: 'PER_DAY' },
    }),
    normalizeAddon({
      id: 'fastlane',
      name: 'SIXT FastLane Counter',
      description: 'Priority pickup so you can grab the keys and go.',
      displayPrice: { amount: 15, currency: 'EUR', unit: 'PER_RENTAL' },
    }),
    normalizeAddon({
      id: 'child_seat',
      name: 'Child Seat',
      description: 'ECE R44/04 certified seat, installed-ready at pickup.',
      displayPrice: { amount: 7, currency: 'EUR', unit: 'PER_DAY' },
    }),
    normalizeAddon({
      id: 'winter_tires',
      name: 'Winter Tyres',
      description: 'Snow-ready tyres for alpine or cold-weather destinations.',
      displayPrice: { amount: isWinter ? 11 : 9, currency: 'EUR', unit: 'PER_DAY' },
    }),
  ];

  const recommendedVehicleId = vehiclesNormalized[0].id;
  const recommendedProtectionIds = ['smart_protection'];
  const recommendedAddonIds = ['sixt_connect', 'fastlane'];
  if (isFamily) {
    recommendedAddonIds.push('child_seat');
  }
  if (isWinter) {
    recommendedAddonIds.push('winter_tires');
  }

  return {
    bookingId: 'DEMO-SIXT',
    vehicles: vehiclesNormalized,
    recommendedVehicleId,
    protections: protectionsNormalized,
    recommendedProtectionIds,
    addons: addonsNormalized,
    recommendedAddonIds,
  };
}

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

    // If the upstream API responded but gave us no usable data, fall back to curated SIXT demo prices.
    if (!vehiclesNormalized.length || !protectionsNormalized.length || !addonsNormalized.length) {
      const fallback = buildFallbackRecommendations(formData);
      return res.json(fallback);
    }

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
    console.warn('Falling back to curated SIXT recommendations', error?.message || error);
    const fallback = buildFallbackRecommendations(formData);
    res.json(fallback);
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
