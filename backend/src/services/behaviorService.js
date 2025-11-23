const behaviorEvents = new Map();
const behaviorCategories = new Map();

export function recordBehaviorEvents(bookingId, events = []) {
  if (!bookingId) return [];
  const existing = behaviorEvents.get(bookingId) || [];
  const normalized = Array.isArray(events) ? events : [events];
  const merged = [...existing, ...normalized.map((event) => ({ ...event, bookingId }))];
  behaviorEvents.set(bookingId, merged);
  return merged;
}

export function getBehaviorEvents(bookingId) {
  return behaviorEvents.get(bookingId) || [];
}

export function summarizeBehavior(events = []) {
  const summary = {
    riskLearnMoreClicks: 0,
    priceClicks: 0,
    protectionTimeMs: 0,
    pricingTimeMs: 0,
    avgStepTimeMs: 0,
    totalSteps: 0,
    quickContinues: 0,
  };
  let totalDuration = 0;

  events.forEach((event) => {
    if (event.type === 'protection_learn_more') summary.riskLearnMoreClicks += 1;
    if (event.type === 'protection_compare') summary.riskLearnMoreClicks += 1;
    if (event.type === 'price_option_viewed') summary.priceClicks += 1;
    if (event.type === 'quick_continue') summary.quickContinues += 1;
    if (event.type === 'step_time') {
      const stepName = event.metadata?.stepName || '';
      const duration = Number(event.metadata?.durationMs) || 0;
      if (/protect/i.test(stepName)) summary.protectionTimeMs += duration;
      if (/addon|vehicle|price/i.test(stepName)) summary.pricingTimeMs += duration;
      totalDuration += duration;
      summary.totalSteps += 1;
    }
  });

  summary.avgStepTimeMs = summary.totalSteps ? totalDuration / summary.totalSteps : 0;
  return summary;
}

export function classifyUserForBooking(events = []) {
  const summary = summarizeBehavior(events);

  if (summary.riskLearnMoreClicks >= 3 || summary.protectionTimeMs > 45000) {
    return 'RISK_AWARE';
  }
  if (summary.priceClicks >= 3 || summary.pricingTimeMs > 40000) {
    return 'PRICE_AWARE';
  }
  if (summary.avgStepTimeMs > 0 && summary.avgStepTimeMs < 8000 && summary.riskLearnMoreClicks + summary.priceClicks <= 1) {
    return 'FAST_TRACK';
  }
  return 'BALANCED';
}

export function setBehaviorCategory(bookingId, category) {
  if (!bookingId || !category) return null;
  behaviorCategories.set(bookingId, category);
  return category;
}

export function getBehaviorCategory(bookingId) {
  return behaviorCategories.get(bookingId) || null;
}

export function ensureBehaviorCategory(bookingId, events = []) {
  const provided = getBehaviorCategory(bookingId);
  if (provided) return provided;
  const category = classifyUserForBooking(events);
  setBehaviorCategory(bookingId, category);
  return category;
}
