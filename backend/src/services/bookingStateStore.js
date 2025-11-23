const addonSelections = new Map();
const completedBookings = [];

export function storeAddonSelection(bookingId, addonIds = []) {
  if (!bookingId) return;
  addonSelections.set(bookingId, Array.isArray(addonIds) ? addonIds : []);
}

export function getAddonSelection(bookingId) {
  return addonSelections.get(bookingId) || [];
}

export function recordCompletedBooking({
  bookingId,
  bookingDetails = null,
  behaviorCategory = null,
  timestamp = new Date().toISOString(),
}) {
  if (!bookingId) return;
  const existingIndex = completedBookings.findIndex((entry) => entry.bookingId === bookingId);

  const summary = {
    id: bookingId,
    bookingId,
    status: 'completed',
    completedAt: timestamp,
    vehicle: bookingDetails?.vehicle || bookingDetails?.assignedVehicle || null,
    protection: bookingDetails?.protection || bookingDetails?.protectionPackage || null,
    addons: getAddonSelection(bookingId),
    pricing: bookingDetails?.pricing || null,
    trip: bookingDetails?.trip || null,
    pickupLocation: bookingDetails?.pickupLocation || bookingDetails?.pickup || null,
    returnLocation: bookingDetails?.returnLocation || bookingDetails?.return || null,
    behaviorCategory,
  };

  if (existingIndex >= 0) {
    completedBookings[existingIndex] = { ...completedBookings[existingIndex], ...summary };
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
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
}
