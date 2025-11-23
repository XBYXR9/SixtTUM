// services/bookingStateStore.js

const addonSelections = new Map(); // bookingId (string) -> string[]
const completedBookings = [];

// --- internal helper ---
function normalizeBookingId(bookingId) {
  if (bookingId === null || bookingId === undefined) return null;
  return String(bookingId);
}

// --- EXPORTS ---

export function storeAddonSelection(bookingId, addonIds = []) {
  const key = normalizeBookingId(bookingId);
  if (!key) return;

  const safeIds = Array.isArray(addonIds)
      ? addonIds.map((id) => String(id))
      : [];

  addonSelections.set(key, safeIds);
}

export function getAddonSelection(bookingId) {
  const key = normalizeBookingId(bookingId);
  if (!key) return [];
  return addonSelections.get(key) || [];
}

export function recordCompletedBooking({
                                         bookingId,
                                         bookingDetails = null,
                                         behaviorCategory = null,
                                         timestamp = new Date().toISOString(),
                                       }) {
  const key = normalizeBookingId(bookingId);
  if (!key) return;

  const existingIndex = completedBookings.findIndex(
      (entry) => entry.bookingId === key
  );

  const summary = {
    id: key,
    bookingId: key,
    status: 'completed',
    completedAt: timestamp,
    vehicle:
        bookingDetails?.vehicle ||
        bookingDetails?.assignedVehicle ||
        null,
    protection:
        bookingDetails?.protection ||
        bookingDetails?.protectionPackage ||
        null,
    addons: getAddonSelection(key),
    pricing: bookingDetails?.pricing || null,
    trip: bookingDetails?.trip || null,
    pickupLocation:
        bookingDetails?.pickupLocation ||
        bookingDetails?.pickup ||
        null,
    returnLocation:
        bookingDetails?.returnLocation ||
        bookingDetails?.return ||
        null,
    behaviorCategory,
  };

  if (existingIndex >= 0) {
    completedBookings[existingIndex] = {
      ...completedBookings[existingIndex],
      ...summary,
    };
  } else {
    completedBookings.push(summary);
  }
}

export function listCompletedBookings(status) {
  if (status && status !== 'completed') {
    return [];
  }

  return completedBookings
      .slice()
      .sort(
          (a, b) =>
              new Date(b.completedAt).getTime() -
              new Date(a.completedAt).getTime()
      );
}
