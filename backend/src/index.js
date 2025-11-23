import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import {
  blinkCar,
  lockCar,
  unlockCar,
  createBooking,
  getAvailableVehicles,
  getAvailableProtections,
  getAvailableAddons,
  getBooking,
  assignVehicle,
  assignProtection,
  completeBooking,
  assignAddons,
  confirmBooking,
} from './clients/sixtClient.js';
import {
  getAddonSelection,
  recordCompletedBooking,
  storeAddonSelection,
  listCompletedBookings,
} from './services/bookingStateStore.js';
import { buildRecommendations } from './services/recommendationService.js';
import { chatIntake, generateProtectionHint } from './services/geminiService.js';
import { confirmSelection } from './services/bookingService.js';
import { getEmptyIntake, getMissingFields } from './models/intake.js';
import { getProfileFromToken, loginWithEmailPassword, signupWithEmailPassword } from './services/auth/authService.js';
import {
  ensureBehaviorCategory,
  getBehaviorCategory,
  getBehaviorEvents,
  setBehaviorCategory,
  recordBehaviorEvents,
  summarizeBehavior,
} from './services/behaviorService.js';
import recommendationsRouter from './routes/recommendations.js';
import { scoreVehicleForIntake } from './services/recommendationEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the backend directory first and fall back to the
// repository root .env so shared config is picked up regardless of where the file
// lives.
dotenv.config();
const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath, override: false });
}

const app = express();

app.use(
  cors({
    origin: 'http://localhost:5173',
  })
);
app.use(express.json());
app.use('/api', recommendationsRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/auth/signup', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  try {
    const authResult = await signupWithEmailPassword(email, password);
    res.json({ success: true, ...authResult });
  } catch (error) {
    res.status(400).json({ success: false, error: error?.response?.data?.error?.message || error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  try {
    const authResult = await loginWithEmailPassword(email, password);
    res.json({ success: true, ...authResult });
  } catch (error) {
    res.status(400).json({ success: false, error: error?.response?.data?.error?.message || error.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer', '').trim();

  if (!token) {
    return res.status(401).json({ success: false, error: 'Authorization token missing.' });
  }

  try {
    const user = await getProfileFromToken(token);

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid authentication token.' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ success: false, error: error?.response?.data?.error?.message || error.message });
  }
});

// SIXT API proxy endpoints compatible with the provided Postman collection
app.post('/api/booking', async (req, res) => {
  try {
    const booking = await createBooking(req.body || {});
    res.json(booking);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/booking/:bookingId', async (req, res) => {
  try {
    const booking = await getBooking(req.params.bookingId);
    const behaviorCategory = getBehaviorCategory(req.params.bookingId);
    const behaviorSummary = summarizeBehavior(getBehaviorEvents(req.params.bookingId));
    res.json({ ...booking, behaviorCategory, behaviorSummary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/booking/:bookingId/vehicles', async (req, res) => {
  try {
    const vehicles = await getAvailableVehicles(req.params.bookingId);
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/booking/:bookingId/protections', async (req, res) => {
  try {
    const protections = await getAvailableProtections(req.params.bookingId);
    res.json(protections);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/booking/:bookingId/addons', async (req, res) => {
  try {
    const addons = await getAvailableAddons(req.params.bookingId);
    const selected = getAddonSelection(req.params.bookingId);
    if (Array.isArray(addons?.addons) && selected?.length) {
      addons.addons = addons.addons.map((addon) => ({
        ...addon,
        isSelected: selected.includes(addon.id),
      }));
    }
    res.json(addons);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/behavior/events', async (req, res) => {
  const { bookingId } = req.params;
  const { events = [] } = req.body || {};
  try {
    const merged = recordBehaviorEvents(bookingId, events);
    const summary = summarizeBehavior(merged);
    res.json({ success: true, events: merged, summary });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/behavior-category', async (req, res) => {
  const { bookingId } = req.params;
  const { category, events = [] } = req.body || {};
  try {
    if (Array.isArray(events) && events.length) {
      recordBehaviorEvents(bookingId, events);
    }
    const resolved = category || ensureBehaviorCategory(bookingId, getBehaviorEvents(bookingId));
    setBehaviorCategory(bookingId, resolved);
    res.json({ success: true, behaviorCategory: resolved });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/booking/:bookingId/addons
app.get('/api/booking/:bookingId/addons', async (req, res) => {
  const bookingId = req.params.bookingId;

  try {
    const addonsResponse = await getAvailableAddons(bookingId);
    const selected = getAddonSelection(bookingId);

    if (Array.isArray(addonsResponse.addons) && selected.length) {
      addonsResponse.addons = addonsResponse.addons.map((addon) => ({
        ...addon,
        isSelected: selected.includes(String(addon.id)),
      }));
    }

    res.json(addonsResponse);
  } catch (error) {
    console.error('Error loading addons:', error);
    const status = error.status || 500;
    res
        .status(status)
        .json({ error: error.message || 'Failed to load addons' });
  }
});

// STEP B: POST /api/booking/:bookingId/addons
app.post('/api/booking/:bookingId/addons', (req, res) => {
  const bookingId = req.params.bookingId;
  const { addonIds } = req.body || {};

  if (!bookingId) {
    return res.status(400).json({ error: 'Missing bookingId' });
  }

  // If addonIds is undefined: treat as "clear selection" and succeed
  if (addonIds === undefined) {
    storeAddonSelection(bookingId, []);
    return res.status(204).end();
  }

  if (!Array.isArray(addonIds)) {
    return res
        .status(400)
        .json({ error: 'addonIds must be an array' });
  }

  try {
    storeAddonSelection(bookingId, addonIds);
    return res.status(204).end(); // success, no body
  } catch (err) {
    console.error('Error saving addon selection:', err);
    return res
        .status(500)
        .json({ error: 'Failed to save add-ons' });
  }
});


app.post('/api/booking/:bookingId/vehicles/:vehicleId', async (req, res) => {
  const { bookingId, vehicleId } = req.params;
  try {
    const data = await assignVehicle(bookingId, vehicleId);
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/protections/:packageId', async (req, res) => {
  const { bookingId, packageId } = req.params;
  try {
    const data = await assignProtection(bookingId, packageId);
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/complete', async (req, res) => {
  const { bookingId } = req.params;
  try {
    const data = await completeBooking(bookingId);

    const behaviorCategory = ensureBehaviorCategory(bookingId, getBehaviorEvents(bookingId));

    // Try to enrich the stored record with booking details for dashboard display
    let bookingDetails = null;
    try {
      bookingDetails = await getBooking(bookingId);
    } catch (fetchError) {
      console.warn('Unable to fetch booking details for completion record', fetchError.message);
    }

    recordCompletedBooking({ bookingId, bookingDetails, behaviorCategory });
    res.json({ ...data, behaviorCategory });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/confirm', async (req, res) => {
  try {
    const data = await confirmBooking(req.params.bookingId);
    res.json(data);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/bookings', async (req, res) => {
  const { status } = req.query;
  try {
    const bookings = listCompletedBookings(status);
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/car/lock', async (req, res) => {
  try {
    const data = await lockCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/car/unlock', async (req, res) => {
  try {
    const data = await unlockCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/car/blink', async (req, res) => {
  try {
    const data = await blinkCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Backward compatible aliases used by the existing frontend
app.post('/api/sixt/lock', async (req, res) => {
  try {
    const data = await lockCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/sixt/unlock', async (req, res) => {
  try {
    const data = await unlockCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/sixt/blink', async (req, res) => {
  try {
    const data = await blinkCar();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/booking/:bookingId/upsell', async (req, res) => {
  const { bookingId } = req.params;
  const { offer } = req.body || {};
  try {
    const baseBooking = await getBooking(bookingId);
    const updatedTotal = (baseBooking?.pricing?.totalPrice?.amount || 0) + (offer?.deltaAmount || 0);
    const response = {
      ...baseBooking,
      appliedOffer: offer,
      pricing: {
        ...(baseBooking?.pricing || {}),
        totalPrice: {
          ...(baseBooking?.pricing?.totalPrice || {}),
          amount: updatedTotal,
        },
      },
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/smartguard/recommend', async (req, res) => {
  const { intake, bookingId } = req.body || {};
  try {
    const result = await buildRecommendations(intake || {}, { bookingId });
    if (!result.valid) {
      return res.status(400).json({ success: false, errors: result.errors });
    }

    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/sixt/vehicles', async (req, res) => {
  const { intake } = req.body || {};
  try {
    // Create booking with SIXT API
    const bookingPayload = {
      driver: intake?.driver || {},
      group: intake?.group || {},
      trip: intake?.trip || {},
      preferences: intake?.preferences || {},
      luggage: intake?.luggage || {},
    };

    const bookingResponse = await createBooking(bookingPayload);
    const bookingId = bookingResponse?.id || bookingResponse?.bookingId || bookingResponse?.data?.id;

    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'Booking could not be created' });
    }

    // Get available vehicles, protections, and addons
    const vehiclesResponse = await getAvailableVehicles(bookingId);
    const protections = await getAvailableProtections(bookingId);
    const addons = await getAvailableAddons(bookingId);

    // SIXT API returns vehicles in a 'deals' array structure
    // Each deal contains: { vehicle: {...}, pricing: {...}, ... }
    let vehiclesArray = [];
    
    if (Array.isArray(vehiclesResponse)) {
      vehiclesArray = vehiclesResponse;
    } else if (vehiclesResponse && typeof vehiclesResponse === 'object') {
      // Extract from deals array (SIXT API format)
      if (Array.isArray(vehiclesResponse.deals)) {
        vehiclesArray = vehiclesResponse.deals.map((deal) => {
          const vehicle = deal.vehicle || {};
          const pricing = deal.pricing || {};
          
          // Combine vehicle and pricing data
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
            bagsCount: vehicle.bagsCount,
            transmission: vehicle.transmissionType,
            transmissionType: vehicle.transmissionType,
            fuelType: vehicle.fuelType,
            fuel: vehicle.fuelType,
            images: vehicle.images || [],
            isRecommended: vehicle.isRecommended,
            isNewCar: vehicle.isNewCar,
            attributes: vehicle.attributes || [],
            // Pricing information - try displayPrice first, then listPrice, then totalPrice
            price: pricing.displayPrice?.amount || pricing.listPrice?.amount || pricing.totalPrice?.amount || 0,
            dailyRate: pricing.displayPrice?.amount || pricing.listPrice?.amount || pricing.totalPrice?.amount || 0,
            rate: pricing.displayPrice?.amount || pricing.listPrice?.amount || pricing.totalPrice?.amount || 0,
            cost: pricing.totalPrice?.amount || 0,
            listPrice: pricing.listPrice?.amount || 0,
            currency: pricing.displayPrice?.currency || pricing.listPrice?.currency || pricing.totalPrice?.currency || 'EUR',
            discountPercentage: pricing.discountPercentage || 0,
            pricing: pricing,
            // Original deal info
            dealInfo: deal.dealInfo,
            priceTag: deal.priceTag,
          };
        });
      } else {
        // Fallback: try other common structures
        vehiclesArray = vehiclesResponse.data || vehiclesResponse.vehicles || vehiclesResponse.items || [];
        if (!Array.isArray(vehiclesArray)) {
          vehiclesArray = [];
        }
      }
    }

    // Deduplicate vehicles by id
    const seenIds = new Set();
    const uniqueVehicles = vehiclesArray.filter((vehicle) => {
      const id = vehicle?.id || vehicle?._id || vehicle?.vehicleId;
      if (!id || seenIds.has(id)) {
        return false;
      }
      seenIds.add(id);
      return true;
    });

    // Limit to first 50 vehicles to prevent excessive data
    const limitedVehicles = uniqueVehicles.slice(0, 50);

    const scoredVehicles = limitedVehicles
      .map((vehicle) => {
        const matchScore = scoreVehicleForIntake(vehicle, intake);
        const passengers = intake?.group?.totalPassengers || intake?.group?.passengers || 0;
        const luggage = intake?.luggage?.largeSuitcases || intake?.luggageCount || 0;
        let label = null;

        if (passengers && vehicle?.passengersCount >= passengers) {
          label = 'Fits your crew';
        }
        if (luggage && vehicle?.bagsCount >= luggage) {
          label = label ? `${label} · Luggage ready` : 'Luggage ready';
        }
        if (!label && matchScore >= 20) {
          label = 'Recommended for you';
        }

        return {
          ...vehicle,
          matchScore,
          recommendationLabel: label,
        };
      })
      .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    const recommendedVehicleId = scoredVehicles?.[0]?.id || scoredVehicles?.[0]?._id;

    // Ensure protections and addons are arrays
    const protectionsArray = Array.isArray(protections) ? protections : [];
    const addonsArray = Array.isArray(addons) ? addons : [];

    console.log(`[API] Returning ${scoredVehicles.length} unique vehicles (from ${vehiclesArray.length} total), ${protectionsArray.length} protections, ${addonsArray.length} addons`);

    res.json({
      success: true,
      bookingId,
      vehiclesOrdered: scoredVehicles,
      recommendedVehicleId,
      protectionsOrdered: protectionsArray,
      addonsSuggested: addonsArray,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/smartguard/confirmSelection', async (req, res) => {
  const { bookingId, vehicleId, protectionId } = req.body || {};

  try {
    const booking = await confirmSelection({ bookingId, vehicleId, protectionId });
    res.json({ success: true, booking });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

app.post('/api/ai/hints', async (req, res) => {
  const { intake, recommendations } = req.body || {};
  try {
    const { hintText } = await generateProtectionHint(intake || {}, recommendations || {});
    res.json({ success: true, hintText, hints: hintText });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/intake/chat', async (req, res) => {
  const { conversation = [], intake } = req.body || {};
  const currentIntake = intake || getEmptyIntake();

  try {
    getMissingFields(currentIntake);
    const response = await chatIntake(conversation, currentIntake);

    res.json({
      assistantMessage: response.assistantMessage,
      updatedIntake: response.updatedIntake,
      done: response.done,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SIXT SmartGuard backend listening on port ${PORT}`);
});
