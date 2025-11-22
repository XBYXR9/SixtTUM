import { assignProtection, assignVehicle, completeBooking, getBooking } from '../clients/sixtClient.js';

export async function confirmSelection({ bookingId, vehicleId, protectionId }) {
  if (!bookingId) {
    throw new Error('bookingId is required');
  }

  if (vehicleId) {
    await assignVehicle(bookingId, vehicleId);
  }

  if (protectionId) {
    await assignProtection(bookingId, protectionId);
  }

  await completeBooking(bookingId);
  const booking = await getBooking(bookingId);

  return booking;
}
