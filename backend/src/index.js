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
} from './clients/sixtClient.js';
import { buildRecommendations } from './services/recommendationService.js';
import { chatIntake, generateProtectionHint } from './services/geminiService.js';
import { confirmSelection } from './services/bookingService.js';
import { getEmptyIntake, getMissingFields } from './models/intake.js';
import { getProfileFromToken, loginWithEmailPassword, signupWithEmailPassword } from './services/auth/authService.js';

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
    res.json(booking);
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
    res.json(addons);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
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
  try {
    const data = await completeBooking(req.params.bookingId);
    res.json(data);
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
    const vehicles = await getAvailableVehicles(bookingId);
    const protections = await getAvailableProtections(bookingId);
    const addons = await getAvailableAddons(bookingId);

    res.json({
      success: true,
      bookingId,
      vehiclesOrdered: Array.isArray(vehicles) ? vehicles : [],
      protectionsOrdered: Array.isArray(protections) ? protections : [],
      addonsSuggested: Array.isArray(addons) ? addons : [],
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
