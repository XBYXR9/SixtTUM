import {
  assignAddons,
  assignProtection,
  assignVehicle,
  completeBooking,
  confirmBooking,
  createBooking,
  getAvailableAddons,
  getAvailableProtections,
  getAvailableVehicles,
} from '../clients/sixtClient.js';

function getPriceAmount(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'object') {
    return value.amount ?? value.value ?? 0;
  }
  return 0;
}

function normalizePriceAmount(amount) {
  if (!amount || Number.isNaN(Number(amount))) return 0;
  const numeric = Number(amount);
  // SIXT APIs sometimes return amounts in cents; normalize to a human-friendly daily rate.
  if (numeric > 1000) {
    return Math.round((numeric / 100) * 100) / 100;
  }
  return Math.round(numeric * 100) / 100;
}

function extractCurrency(value) {
  if (typeof value === 'object' && value?.currency) return value.currency;
  return 'EUR';
}

export function normalizeAddon(addon) {
  const discountPercentage = addon?.discountPercentage ?? 0;
  const displayPrice = addon?.displayPrice ?? addon?.totalPrice ?? addon?.price;
  const priceAmount = normalizePriceAmount(getPriceAmount(displayPrice));
  const currency = extractCurrency(displayPrice);
  const finalPrice = priceAmount;
  const originalPrice =
    discountPercentage && discountPercentage > 0 ? finalPrice / (1 - discountPercentage / 100) : null;

  return {
    id: addon?.id || addon?.addonId || addon?._id || String(addon?.name || Math.random()),
    name: addon?.name || 'Addon',
    description: addon?.description || addon?.details || '',
    finalPrice,
    originalPrice,
    discountPercentage,
    currency,
    unit: addon?.unit || addon?.priceUnit || addon?.displayPrice?.unit || addon?.price?.unit,
  };
}

export function normalizeProtection(protection) {
  const name = (protection?.name || '').toLowerCase();
  let starRating = 3;

  if (name.includes('all') && name.includes('inclusive')) starRating = 5;
  else if (name.includes('smart')) starRating = 4;
  else if (name.includes('plus') || name.includes('extended')) starRating = 4;
  else if (name.includes('basic') || name.includes('standard')) starRating = 3;

  const price = protection?.price || protection?.totalPrice || protection?.displayPrice || protection?.pricing;
  const amount = normalizePriceAmount(getPriceAmount(price));

  return {
    id: protection?.id || protection?.packageId || protection?._id || String(protection?.name || Math.random()),
    name: protection?.name || 'Protection',
    description: protection?.description || protection?.details || '',
    starRating,
    currency: extractCurrency(price),
    price: amount,
    unit: protection?.unit || protection?.priceUnit || protection?.pricing?.unit,
  };
}

export function normalizeVehicle(raw) {
  const vehicle = raw?.vehicle || raw;
  const pricing = raw?.pricing || raw?.price || {};
  const displayPrice = pricing?.displayPrice ?? pricing?.listPrice ?? pricing?.totalPrice ?? pricing;
  const images = vehicle?.images || raw?.images || [];

  return {
    id: vehicle?.id || vehicle?._id || vehicle?.vehicleId || raw?.id,
    name: `${vehicle?.brand || ''} ${vehicle?.model || ''}`.trim() || vehicle?.name || 'Vehicle',
    brand: vehicle?.brand,
    model: vehicle?.model,
    category: vehicle?.groupType || vehicle?.category || vehicle?.class,
    seats: vehicle?.passengersCount || vehicle?.seats || vehicle?.passengerCapacity,
    luggage: vehicle?.bagsCount || vehicle?.luggage || vehicle?.trunkVolumeLiters,
    transmission: vehicle?.transmissionType || vehicle?.transmission,
    fuelType: vehicle?.fuelType || vehicle?.fuel,
    isSUV: /suv/i.test(vehicle?.groupType || ''),
    isVan: /van|mpv/i.test(vehicle?.groupType || ''),
    isCompact: /compact|mini|small/i.test(vehicle?.groupType || ''),
    isLuxury: /lux|premium|bmw|mercedes|audi/i.test(
      `${vehicle?.groupType || ''} ${vehicle?.brand || ''} ${vehicle?.model || ''}`
    ),
    isEVorHybrid: /(ev|electric|hybrid)/i.test(`${vehicle?.fuelType || ''} ${vehicle?.model || ''}`),
    hasAWD: Boolean(vehicle?.attributes?.includes('awd') || /awd/i.test(vehicle?.drivetrain || '')),
    hasAssistLaneKeeping: Boolean(vehicle?.attributes?.includes('lane_assist')),
    hasAssistCollisionWarning: Boolean(vehicle?.attributes?.includes('collision_warning')),
    image: images?.[0]?.url || images?.[0],
    price: {
      amount: normalizePriceAmount(getPriceAmount(displayPrice)),
      currency: extractCurrency(displayPrice),
      unit: displayPrice?.unit || pricing?.unit || 'PER_DAY',
    },
    raw,
  };
}

function extractIntakeNumbers(intake = {}) {
  return {
    passengers:
      intake?.group?.totalPassengers || intake?.group?.passengers || intake?.passengers || intake?.trip?.passengers || 1,
    luggage: intake?.luggage?.largeSuitcases || intake?.luggage?.bagsCount || intake?.luggageCount || 0,
    smallBags: intake?.luggage?.smallBags || 0,
    budgetLevel: intake?.preferences?.budgetLevel || intake?.preferences?.budgetStyle || intake?.budgetLevel,
    priorities: intake?.preferences?.priorities || intake?.priorities || [],
    destinationType: intake?.trip?.destinationType || intake?.destinationType,
    tripPurpose: intake?.trip?.purpose || intake?.tripPurpose,
    weather: intake?.context?.weatherCondition || intake?.trip?.weather || intake?.expectedWeather,
    driverAge: intake?.driver?.age || intake?.driverAge,
    yearsLicensed: intake?.driver?.yearsLicensed || intake?.driver?.yearsOfLicense || intake?.driverYearsLicensed,
    durationDays: intake?.trip?.durationDays || intake?.tripDurationDays,
  };
}

export function scoreVehicleForIntake(vehicle, intake = {}) {
  const context = extractIntakeNumbers(intake);
  let score = 0;

  const seats = vehicle.passengerCapacity || vehicle.seats || vehicle.passengersCount || 0;
  const luggage = vehicle.bagsCount || vehicle.luggageCapacity || vehicle.luggage || 0;

  if (context.passengers && seats >= context.passengers) score += 18;
  if (context.passengers > 4 && (vehicle.isSUV || /van|mpv/i.test(vehicle.class || ''))) score += 10;
  if (luggage >= context.luggage) score += 8;
  if (context.luggage > 3 && (vehicle.isSUV || /wagon|estate/i.test(vehicle.category || ''))) score += 6;

  if (/SUV|premium|lux/i.test(vehicle.category || vehicle.groupType || '')) score += 6;
  if (/compact|mini|small/i.test(vehicle.category || vehicle.groupType || '') && context.destinationType === 'city') score += 8;
  if ((context.destinationType === 'mountain' || context.destinationType === 'mountains') && /awd|4x4/i.test(`${vehicle.drivetrain || ''} ${vehicle.attributes || ''}`)) score += 10;

  if (context.tripPurpose === 'business' || context.destinationType === 'business') {
    if (/lux|premium/i.test(vehicle.category || '')) score += 10;
  }

  if (context.weather === 'snow' && /awd|4x4/i.test(`${vehicle.drivetrain || ''} ${vehicle.attributes || ''}`)) score += 8;
  if (context.weather === 'rain' && vehicle.hasAssistLaneKeeping) score += 4;

  if (context.budgetLevel === 'low') {
    if (!/lux|premium/i.test(vehicle.category || '')) score += 6;
    if ((vehicle.pricing?.listPrice?.amount || vehicle.price || 0) < 60) score += 4;
  }
  if (context.budgetLevel === 'high') {
    if (/lux|premium/i.test(vehicle.category || '')) score += 8;
  }

  const priorityList = Array.isArray(context.priorities) ? context.priorities : [];
  if (priorityList.includes('eco') && /(ev|electric|hybrid)/i.test(`${vehicle.fuelType || ''} ${vehicle.model || ''}`)) score += 7;
  if (priorityList.includes('safety') && (vehicle.hasAssistCollisionWarning || vehicle.hasAssistLaneKeeping)) score += 5;
  if (priorityList.includes('fun') && /convertible|sport/i.test(vehicle.category || '')) score += 4;

  if (context.driverAge && context.driverAge < 25 && /compact|mini|small/i.test(vehicle.category || '')) score += 3;
  if (context.durationDays && context.durationDays > 10 && (vehicle.isSUV || /van/i.test(vehicle.category || ''))) score += 5;

  return score;
}

export function scoreVehicle(vehicle, form) {
  let score = 0;
  const seats = vehicle.seats || 0;
  const luggage = vehicle.luggage || 0;

  // Group & passengers
  if (form.groupType === 'family' || form.hasChildren || form.hasElderlyPassengers) {
    if (vehicle.isSUV || vehicle.isVan) score += 25;
    if (seats >= form.passengers) score += 10;
    if (luggage >= form.luggageCount) score += 5;
  }

  if (form.groupType === 'young-friends') {
    if (vehicle.isLuxury || /bmw|audi|mercedes/i.test(vehicle.brand || '')) score += 12;
  }

  if (form.groupType === 'business') {
    if (vehicle.isLuxury) score += 18;
  }

  if (form.tripPurpose === 'business') score += 5;
  if (form.tripPurpose === 'holiday' && vehicle.isSUV) score += 6;

  // Destination-based
  if (form.destinationType === 'city' && vehicle.isCompact) score += 12;
  if (form.destinationType === 'beach' && (vehicle.isSUV || vehicle.isVan)) score += 8;
  if (form.destinationType === 'mountains' && (vehicle.isSUV || vehicle.hasAWD)) score += 15;
  if (form.destinationType === 'roadtrip' && (vehicle.isSUV || vehicle.isVan)) score += 10;

  // Weather considerations
  if (form.expectedWeather === 'snow' && vehicle.hasAWD) score += 15;
  if (form.expectedWeather === 'rain' && vehicle.hasAssistLaneKeeping) score += 6;
  if (form.expectedWeather === 'heatwave' && vehicle.isLuxury) score += 4;

  // Safety
  if (form.hasChildren || form.hasElderlyPassengers) {
    if (vehicle.isSUV || vehicle.isVan) score += 10;
    if (vehicle.hasAssistCollisionWarning) score += 6;
  }

  // Personality & budget
  if (form.budgetStyle === 'cheap' && !(vehicle.isLuxury || vehicle.isSUV)) score += 6;
  if (form.budgetStyle === 'premium' && vehicle.isLuxury) score += 12;
  if (form.personality === 'safe' && (vehicle.isSUV || vehicle.hasAssistCollisionWarning)) score += 5;
  if (form.personality === 'fun' && vehicle.isLuxury) score += 5;
  if (form.personality === 'fun' && vehicle.isEVorHybrid) score += 3;

  // Luggage and trip length
  if (form.luggageCount > 2 && (vehicle.isSUV || vehicle.isVan)) score += 8;
  if (form.tripDurationDays > 10 && (vehicle.isSUV || vehicle.isVan)) score += 5;

  return score;
}

export function recommendProtections(form, protections = []) {
  const needsHighProtection =
    form.driverYearsLicensed < 2 ||
    form.hasTrafficViolations ||
    form.pickupTimeOfDay === 'night' ||
    form.expectedWeather === 'snow' ||
    form.sentiment === 'unsure' ||
    form.sentiment === 'worried' ||
    form.numberOfDrivers > 1;

  const recommended = [];
  protections.forEach((protection) => {
    const name = (protection.name || '').toLowerCase();
    if (needsHighProtection && (name.includes('all inclusive') || name.includes('smart'))) {
      recommended.push(protection.id);
    } else if (!needsHighProtection && (name.includes('basic') || name.includes('standard'))) {
      recommended.push(protection.id);
    }
  });

  if (!recommended.length && protections.length) {
    recommended.push(protections[0].id);
  }

  return recommended;
}

export function recommendAddons(form, addons = []) {
  const matches = new Set();
  addons.forEach((addon) => {
    const text = `${addon.name || ''} ${addon.description || ''}`.toLowerCase();

    if (form.hasChildren && /(child|baby|booster)/.test(text)) matches.add(addon.id);
    if (form.hasChildren && /(clean|interior)/.test(text)) matches.add(addon.id);

    if (form.groupType === 'young-friends' && /(charger|usb|bluetooth|sound)/.test(text)) matches.add(addon.id);

    if (form.groupType === 'business' && /(wifi|hotspot|navigation|nav)/.test(text)) matches.add(addon.id);

    if ((form.destinationType === 'mountains' || form.expectedWeather === 'snow') && /(snow|chain)/.test(text))
      matches.add(addon.id);

    if (form.destinationType === 'roadtrip' && /(unlimited|km|mileage)/.test(text)) matches.add(addon.id);
  });

  return Array.from(matches);
}

export async function fetchSixtDataForForm(form) {
  const bookingPayload = {
    driver: {
      age: form.driverAge,
      yearsLicensed: form.driverYearsLicensed,
      violations: form.hasTrafficViolations,
      sentiment: form.sentiment,
    },
    group: {
      passengers: form.passengers,
      hasChildren: form.hasChildren,
      hasElderlyPassengers: form.hasElderlyPassengers,
      groupType: form.groupType,
      numberOfDrivers: form.numberOfDrivers,
      secondDriver: form.secondDriver,
      unrelatedDriversTogether: form.unrelatedDriversTogether,
    },
    trip: {
      destinationType: form.destinationType,
      purpose: form.tripPurpose,
      weather: form.expectedWeather,
      pickupTimeOfDay: form.pickupTimeOfDay,
      durationDays: form.tripDurationDays,
    },
    luggage: {
      luggageCount: form.luggageCount,
      hasStroller: form.hasStroller,
      hasSportsEquipment: form.hasSportsEquipment,
    },
    preferences: {
      budgetStyle: form.budgetStyle,
      personality: form.personality,
    },
  };

  const bookingResponse = await createBooking(bookingPayload);
  const bookingId = bookingResponse?.id || bookingResponse?.bookingId || bookingResponse?.data?.id;

  const [vehiclesRaw, protectionsRaw, addonsRaw] = await Promise.all([
    getAvailableVehicles(bookingId),
    getAvailableProtections(bookingId),
    getAvailableAddons(bookingId),
  ]);

  return { bookingId, vehiclesRaw, protectionsRaw, addonsRaw };
}

export async function finalizeBooking({ bookingId, vehicleId, protectionIds = [], addonIds = [] }) {
  if (!bookingId) {
    throw new Error('Booking ID is required to complete checkout.');
  }

  if (vehicleId) {
    await assignVehicle(bookingId, vehicleId);
  }

  for (const protectionId of protectionIds) {
    await assignProtection(bookingId, protectionId);
  }

  if (addonIds?.length) {
    await assignAddons(bookingId, addonIds);
  }

  const booking = await confirmBooking(bookingId).catch(async () => completeBooking(bookingId));

  return booking;
}
