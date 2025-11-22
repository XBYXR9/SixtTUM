import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { blinkCar, lockCar, unlockCar } from './clients/sixtClient.js';
import { buildRecommendations } from './services/recommendationService.js';
import { chatIntake, generateProtectionHint } from './services/geminiService.js';
import { confirmSelection } from './services/bookingService.js';
import { getEmptyIntake, getMissingFields } from './models/intake.js';

dotenv.config();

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

app.post('/api/smartguard/confirmSelection', async (req, res) => {
  const { bookingId, vehicleId, protectionId, addonIds = [] } = req.body || {};

  try {
    const booking = await confirmSelection({ bookingId, vehicleId, protectionId, addonIds });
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
