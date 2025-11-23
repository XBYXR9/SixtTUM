const BASE_URL = '';

async function postJson(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || 'Request failed');
  }

  return res.json();
}

export function postChatIntake(conversation, intake) {
  return postJson('/api/intake/chat', { conversation, intake });
}

export function postRecommendations(intake) {
  return postJson('/api/smartguard/recommend', { intake });
}

export function getSixtVehicles(intake) {
  return postJson('/api/sixt/vehicles', { intake });
}

export async function getBookingVehicles(bookingId) {
  if (!bookingId) {
    throw new Error('Booking ID is required to load vehicles');
  }

  const res = await fetch(`/api/booking/${bookingId}/vehicles`);

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || 'Unable to load vehicles');
  }
  console.log("helppp")
  return res.json();
}

export function postAiHints(intake, recommendations) {
  return postJson('/api/ai/hints', { intake, recommendations })
    .then((res) => res.hints || res.hintText || '')
    .catch((error) => {
      // Optional endpoint - swallow errors and allow the flow to continue
      console.warn('AI hints endpoint unavailable', error);
      return '';
    });
}

export function confirmSmartGuardSelection({ bookingId, vehicleId, protectionId, addonIds }) {
  return postJson('/api/smartguard/confirmSelection', { bookingId, vehicleId, protectionId, addonIds });
}

export function lockCar() {
  return postJson('/api/sixt/lock');
}

export function unlockCar() {
  return postJson('/api/sixt/unlock');
}

export function blinkCar() {
  return postJson('/api/sixt/blink');
}

export function submitTripForm(formData) {
  return postJson('/api/recommendations', { formData });
}

export function checkoutTrip(payload) {
  return postJson('/api/checkout', payload);
}

export function signupUser(email, password) {
  return postJson('/api/auth/signup', { email, password });
}

export function loginUser(email, password) {
  return postJson('/api/auth/login', { email, password });
}

export async function getAuthProfile(token) {
  const res = await fetch('/api/auth/me', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('Unable to refresh session');
  }

  return res.json();
}
