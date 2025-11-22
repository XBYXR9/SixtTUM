const BASE_URL = 'http://localhost:3000';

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

export function postProtectionExplanation(payload) {
  return postJson('/api/ai/protection-explanation', payload);
}

export function postReservationSelections(payload) {
  return postJson('/api/booking/confirm', payload);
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
