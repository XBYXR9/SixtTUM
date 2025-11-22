import {
  assignAddon,
  assignProtection,
  assignVehicle,
  completeBooking,
  getBooking,
} from '../clients/sixtClient.js';

export async function confirmSelection({ bookingId, vehicleId, protectionId, addonIds = [] }) {
  if (!bookingId) {
    throw new Error('bookingId is required');
  }

  if (vehicleId) {
    await assignVehicle(bookingId, vehicleId);
  }

  if (protectionId) {
    await assignProtection(bookingId, protectionId);
  }

  if (Array.isArray(addonIds) && addonIds.length > 0) {
    for (const addonId of addonIds) {
      if (addonId) {
        await assignAddon(bookingId, addonId);
      }
    }
  }

  await completeBooking(bookingId);
  const booking = await getBooking(bookingId);

  return booking;
}
