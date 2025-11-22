import axios from 'axios';
import { SIXT_BASE_URL } from '../config/sixtConfig.js';

const client = axios.create({
  baseURL: SIXT_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const handleError = (error, context) => {
  if (error.response) {
    const message = error.response.data?.message || JSON.stringify(error.response.data);
    throw new Error(`${context} failed: ${message}`);
  }
  throw new Error(`${context} failed: ${error.message}`);
};

export async function createBooking(payload) {
  try {
    const response = await client.post('/bookings', payload);
    return response.data;
  } catch (error) {
    handleError(error, 'Create booking');
  }
}

export async function getBooking(bookingId) {
  try {
    const response = await client.get(`/bookings/${bookingId}`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get booking');
  }
}

export async function getAvailableVehicles(bookingId) {
  try {
    const response = await client.get(`/bookings/${bookingId}/vehicles`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available vehicles');
  }
}

export async function getAvailableProtections(bookingId) {
  try {
    const response = await client.get(`/bookings/${bookingId}/protections`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available protections');
  }
}

export async function getAvailableAddons(bookingId) {
  try {
    const response = await client.get(`/bookings/${bookingId}/addons`);
    return response.data;
  } catch (error) {
    handleError(error, 'Get available addons');
  }
}

export async function assignVehicle(bookingId, vehicleId) {
  try {
    const response = await client.post(`/bookings/${bookingId}/vehicle`, { vehicleId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign vehicle');
  }
}

export async function assignProtection(bookingId, protectionId) {
  try {
    const response = await client.post(`/bookings/${bookingId}/protection`, { protectionId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign protection');
  }
}

export async function assignAddon(bookingId, addonId) {
  try {
    const response = await client.post(`/bookings/${bookingId}/addon`, { addonId });
    return response.data;
  } catch (error) {
    handleError(error, 'Assign addon');
  }
}

export async function completeBooking(bookingId) {
  try {
    const response = await client.post(`/bookings/${bookingId}/complete`);
    return response.data;
  } catch (error) {
    handleError(error, 'Complete booking');
  }
}

export async function lockCar() {
  try {
    const response = await client.post('/car/lock');
    return response.data;
  } catch (error) {
    handleError(error, 'Lock car');
  }
}

export async function unlockCar() {
  try {
    const response = await client.post('/car/unlock');
    return response.data;
  } catch (error) {
    handleError(error, 'Unlock car');
  }
}

export async function blinkCar() {
  try {
    const response = await client.post('/car/blink');
    return response.data;
  } catch (error) {
    handleError(error, 'Blink car');
  }
}
