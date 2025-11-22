import axios from 'axios';
import { SIXT_BASE_URL, SIXT_API_KEY } from '../config/sixtConfig.js';

console.log('Using SIXT_BASE_URL =', SIXT_BASE_URL);
console.log('Using SIXT_API_KEY =', SIXT_API_KEY ? '***' + SIXT_API_KEY.slice(-4) : 'NOT SET');

const headers = {
  'Content-Type': 'application/json',
};

// Add API key to headers if provided
if (SIXT_API_KEY) {
  // Try X-API-Key header (common format)
  headers['X-API-Key'] = SIXT_API_KEY;
}

const api = axios.create({
  baseURL: SIXT_BASE_URL,
  headers,
});

const handleError = (error, context) => {
  const status = error.response?.status;
  const url = error.response?.config?.url;
  console.error(`${context} error:`, status, url);

  if (error.response) {
    const rawData = error.response.data;
    const isHtmlString = typeof rawData === 'string' && rawData.trim().toLowerCase().startsWith('<!doctype');
    const message = error.response.data?.message || (!isHtmlString && JSON.stringify(rawData));
    const fallbackMessage = isHtmlString ? 'Received HTML error response from SIXT API' : error.message;

    throw new Error(`${context} failed with status ${status} at ${url}: ${message || fallbackMessage}`);
  }
  throw new Error(`${context} failed: ${error.message}`);
};

export async function createBooking(payload) {
  try {
    const response = await api.post('/bookings', payload);
    return response.data;
  } catch (error) {
    handleError(error, 'Create booking');
  }
}

export async function getBooking(bookingId) {
  try {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get booking');
  }
}

export async function getAvailableVehicles(bookingId) {
  try {
    const response = await api.get(`/bookings/${bookingId}/vehicles`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available vehicles');
  }
}

export async function getAvailableProtections(bookingId) {
  try {
    const response = await api.get(`/bookings/${bookingId}/protections`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available protections');
  }
}

export async function getAvailableAddons(bookingId) {
  try {
    const response = await api.get(`/bookings/${bookingId}/addons`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available addons');
  }
}

export async function assignVehicle(bookingId, vehicleId) {
  try {
    const response = await api.post(`/bookings/${bookingId}/vehicle`, { vehicleId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign vehicle');
  }
}

export async function assignProtection(bookingId, protectionId) {
  try {
    const response = await api.post(`/bookings/${bookingId}/protection`, { protectionId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign protection');
  }
}

export async function assignAddon(bookingId, addonId) {
  try {
    const response = await api.post(`/bookings/${bookingId}/addon`, { addonId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign addon');
  }
}

export async function completeBooking(bookingId) {
  try {
    const response = await api.post(`/bookings/${bookingId}/complete`);
    return response.data;
  } catch (error) {
    handleError(error, 'Complete booking');
  }
}

export async function lockCar() {
  try {
    const response = await api.post('/car/lock');
    return response.data;
  } catch (error) {
    handleError(error, 'Lock car');
  }
}

export async function unlockCar() {
  try {
    const response = await api.post('/car/unlock');
    return response.data;
  } catch (error) {
    handleError(error, 'Unlock car');
  }
}

export async function blinkCar() {
  try {
    const response = await api.post('/car/blink');
    return response.data;
  } catch (error) {
    handleError(error, 'Blink car');
  }
}
