export type BehaviorEventType =
  | 'protection_learn_more'
  | 'protection_compare'
  | 'price_option_viewed'
  | 'step_time'
  | 'quick_continue';

export type BehaviorCategory = 'RISK_AWARE' | 'PRICE_AWARE' | 'FAST_TRACK' | 'BALANCED';

export interface BehaviorEvent {
  bookingId: string;
  type: BehaviorEventType;
  timestamp: number;
  metadata?: Record<string, any>;
}

const STORAGE_KEY = 'sixt_behavior_events';

function loadStore(): Record<string, BehaviorEvent[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    return {};
  }
}

function persistStore(store: Record<string, BehaviorEvent[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    // ignore storage errors
  }
}

function sendEventsToBackend(bookingId: string, events: BehaviorEvent[]) {
  if (!bookingId || events.length === 0) return;
  try {
    fetch(`/api/booking/${bookingId}/behavior/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events }),
    }).catch(() => {});
  } catch (err) {
    // swallow errors to avoid breaking UX
  }
}

function recordEvent(bookingId: string, type: BehaviorEventType, metadata?: Record<string, any>) {
  if (!bookingId) return;
  const store = loadStore();
  const event: BehaviorEvent = {
    bookingId,
    type,
    timestamp: Date.now(),
    ...(metadata ? { metadata } : {}),
  };
  store[bookingId] = [...(store[bookingId] || []), event];
  persistStore(store);
  sendEventsToBackend(bookingId, [event]);
}

export function getBehaviorEvents(bookingId: string): BehaviorEvent[] {
  const store = loadStore();
  return store[bookingId] || [];
}

export function clearBehaviorEvents(bookingId: string) {
  const store = loadStore();
  if (store[bookingId]) {
    delete store[bookingId];
    persistStore(store);
  }
}

export function trackProtectionLearnMore(bookingId: string, protectionId?: string) {
  recordEvent(bookingId, 'protection_learn_more', { protectionId });
}

export function trackProtectionComparison(bookingId: string, protectionIds: (string | number)[]) {
  recordEvent(bookingId, 'protection_compare', { protectionIds });
}

export function trackPriceOptionViewed(bookingId: string, optionId?: string, context?: string) {
  recordEvent(bookingId, 'price_option_viewed', { optionId, context });
}

export function trackStepTime(bookingId: string, stepName: string, durationMs: number) {
  recordEvent(bookingId, 'step_time', { stepName, durationMs });
}

export function trackQuickContinue(bookingId: string, stepName: string) {
  recordEvent(bookingId, 'quick_continue', { stepName });
}

export interface BehaviorSummary {
  riskLearnMoreClicks: number;
  priceClicks: number;
  protectionTimeMs: number;
  pricingTimeMs: number;
  avgStepTimeMs: number;
  totalSteps: number;
  quickContinues: number;
}

export function summarizeBehavior(events: BehaviorEvent[]): BehaviorSummary {
  const summary: BehaviorSummary = {
    riskLearnMoreClicks: 0,
    priceClicks: 0,
    protectionTimeMs: 0,
    pricingTimeMs: 0,
    avgStepTimeMs: 0,
    totalSteps: 0,
    quickContinues: 0,
  };

  let totalStepDuration = 0;

  events.forEach((event) => {
    if (event.type === 'protection_learn_more') summary.riskLearnMoreClicks += 1;
    if (event.type === 'protection_compare') summary.riskLearnMoreClicks += 1;
    if (event.type === 'price_option_viewed') summary.priceClicks += 1;
    if (event.type === 'quick_continue') summary.quickContinues += 1;
    if (event.type === 'step_time') {
      const stepName = event.metadata?.stepName || '';
      const duration = Number(event.metadata?.durationMs) || 0;
      if (/protect/i.test(stepName)) {
        summary.protectionTimeMs += duration;
      }
      if (/addon|vehicle|price/i.test(stepName)) {
        summary.pricingTimeMs += duration;
      }
      totalStepDuration += duration;
      summary.totalSteps += 1;
    }
  });

  summary.avgStepTimeMs = summary.totalSteps ? totalStepDuration / summary.totalSteps : 0;
  return summary;
}

export function classifyUserForBooking(events: BehaviorEvent[]): BehaviorCategory {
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

export async function persistBehaviorCategory(bookingId: string): Promise<BehaviorCategory | null> {
  if (!bookingId) return null;
  const events = getBehaviorEvents(bookingId);
  const category = classifyUserForBooking(events);
  try {
    await fetch(`/api/booking/${bookingId}/behavior-category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, events }),
    });
  } catch (err) {
    // ignore failures; category still returned locally
  }
  return category;
}
