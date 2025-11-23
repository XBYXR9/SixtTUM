import axios from 'axios';
import { SIXT_BASE_URL, SIXT_API_KEY } from '../config/sixtConfig.js';

console.log('Using SIXT_BASE_URL =', SIXT_BASE_URL);
console.log('Using SIXT_API_KEY =', SIXT_API_KEY ? '***' + SIXT_API_KEY.slice(-4) : 'NOT SET');

const client = axios.create({
  baseURL: SIXT_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(SIXT_API_KEY ? { Authorization: `Bearer ${SIXT_API_KEY}` } : {}),
  },
});

client.interceptors.request.use((config) => {
  console.log('[SIXT REQUEST]', config.method?.toUpperCase(), config.baseURL + (config.url || ''), 'body:', config.data);
  return config;
});

client.interceptors.response.use(
  (response) => {
    console.log('[SIXT RESPONSE]', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error(
      '[SIXT ERROR]',
      error.response?.status,
      error.response?.config?.url,
      error.response?.data || error.message,
    );
    return Promise.reject(error);
  },
);

export async function createBooking(payload) {
  const res = await client.post('/api/booking', payload);
  return res.data;
}

export async function getBooking(bookingId) {
  const res = await client.get(`/api/booking/${bookingId}`);
  return res.data;
}

export async function getAvailableVehicles(bookingId) {
  const res = await client.get(`/api/booking/${bookingId}/vehicles`);
  return res.data;
}

export async function getAvailableProtections(bookingId) {
  const res = await client.get(`/api/booking/${bookingId}/protections`);
  return res.data;
}

export async function getAvailableAddons(bookingId) {
  if (!bookingId) {
    throw new Error('Missing bookingId');
  }

  const url = `${SIXT_BASE_URL}/api/booking/${bookingId}/addons`;

  const res = await fetch(url, {
    headers: {
      'x-api-key': SIXT_API_KEY,
      'Content-Type': 'application/json',
    },
  });

  const raw = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(raw?.error || `SIXT returned ${res.status}`), {
      status: res.status,
      details: raw,
    });
  }

  // raw.addons is the array you pasted
  const flattenedAddons = [];
  const categories = [];

  for (const group of raw.addons || []) {
    const categoryId = String(group.id);
    const categoryName = group.name || 'Extras';

    categories.push({
      id: categoryId,
      name: categoryName,
      description: undefined,
    });

    for (const option of group.options || []) {
      const detail = option.chargeDetail || {};
      const info = option.additionalInfo || {};
      const price = info.price || {};
      const display = price.displayPrice || {};

      flattenedAddons.push({
        id: String(detail.id),                // e.g. "T4", "AD", "BS"
        name: detail.title || 'Addon',       // e.g. "General Toll Service"
        description: detail.description || '',
        category: {
          id: categoryId,
          name: categoryName,
        },
        tags: detail.tags || [],
        pricing: {
          displayPrice: {
            currency: display.currency || 'USD',
            amount: display.amount ?? 0,
            display: `${display.amount ?? 0} ${display.currency || ''} ${display.suffix || ''}`.trim(),
          },
          discountPercentage: price.discountPercentage ?? 0,
        },
        price: {
          currency: display.currency || 'USD',
          amount: display.amount ?? 0,
          display: `${display.amount ?? 0} ${display.currency || ''} ${display.suffix || ''}`.trim(),
        },
      });
    }
  }

  return {
    addons: flattenedAddons,
    categories,
    currency: flattenedAddons[0]?.price?.currency || 'USD',
  };
}

export async function assignAddons(bookingId, addonIds = []) {
  const payload = Array.isArray(addonIds)
    ? { addons: addonIds.map((id) => ({ id })) }
    : { addons: [] };
  const res = await client.post(`/api/booking/${bookingId}/addons`, payload);
  return res.data;
}

export async function assignVehicle(bookingId, vehicleId) {
  const res = await client.post(`/api/booking/${bookingId}/vehicles/${vehicleId}`);
  return res.data;
}

export async function assignProtection(bookingId, packageId) {
  const res = await client.post(`/api/booking/${bookingId}/protections/${packageId}`);
  return res.data;
}

export async function completeBooking(bookingId) {
  const res = await client.post(`/api/booking/${bookingId}/complete`);
  return res.data;
}

export async function confirmBooking(bookingId) {
  const res = await client.post(`/api/booking/${bookingId}/confirm`);
  return res.data;
}

export async function lockCar() {
  const res = await client.post('/api/car/lock');
  return res.data;
}

export async function unlockCar() {
  const res = await client.post('/api/car/unlock');
  return res.data;
}

export async function blinkCar() {
  const res = await client.post('/api/car/blink');
  return res.data;
}
