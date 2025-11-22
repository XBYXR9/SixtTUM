export function normalizeVehiclesResponse(response) {
  if (!response) return [];

  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.vehicles)) {
    return response.vehicles;
  }

  if (Array.isArray(response?.data?.vehicles)) {
    return response.data.vehicles;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.deals)) {
    return response.deals.map((deal) => mapDealToVehicle(deal));
  }

  return [];
}

function mapDealToVehicle(deal) {
  const vehicle = deal?.vehicle || {};
  const pricing = deal?.pricing || {};
  const displayPrice = pricing.displayPrice || pricing.listPrice || pricing.totalPrice || {};
  const amount = typeof displayPrice.amount === 'number' ? displayPrice.amount : undefined;

  return {
    ...vehicle,
    id: vehicle.id,
    name: buildVehicleName(vehicle),
    brand: vehicle.brand,
    model: vehicle.model,
    seats: vehicle.passengersCount ?? vehicle.seats,
    luggage: vehicle.bagsCount ?? vehicle.luggage,
    category: vehicle.groupType || vehicle.acrissCode || vehicle.category,
    transmission: vehicle.transmissionType || vehicle.transmission,
    gearbox: vehicle.transmissionType || vehicle.gearbox,
    fuel: vehicle.fuelType || vehicle.fuel,
    fuelType: vehicle.fuelType || vehicle.fuel,
    image: Array.isArray(vehicle.images) ? vehicle.images[0] : vehicle.image,
    price: amount ?? vehicle.price,
    priceCurrency: displayPrice.currency || vehicle.priceCurrency,
    pricePrefix: displayPrice.prefix || vehicle.pricePrefix,
    priceSuffix: displayPrice.suffix || vehicle.priceSuffix,
    totalPrice: pricing.totalPrice || vehicle.totalPrice,
    listPrice: pricing.listPrice || vehicle.listPrice,
    dealInfo: deal?.dealInfo,
    tags: deal?.tags,
    upsellReasons: vehicle.upsellReasons || deal?.upsellReasons,
    rawPricing: pricing,
  };
}

function buildVehicleName(vehicle) {
  const parts = [vehicle.brand, vehicle.model, vehicle.modelAnnex];
  return parts.filter(Boolean).join(' ').trim() || vehicle.name || 'Vehicle';
}
