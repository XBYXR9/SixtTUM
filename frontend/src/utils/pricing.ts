export type MoneyValue = {
  amount: number;
  currency?: string;
  suffix?: string;
  display?: string;
};

export type PriceLike = {
  displayPrice?: MoneyValue;
  totalPrice?: MoneyValue;
  listPrice?: MoneyValue;
  discountPercentage?: number;
} | number | MoneyValue | null | undefined;

const DEFAULT_CURRENCY = 'EUR';

const coerceMoney = (value: any): MoneyValue | null => {
  if (value == null) return null;
  if (typeof value === 'number') {
    return { amount: value, currency: DEFAULT_CURRENCY };
  }
  if (typeof value === 'object' && typeof value.amount === 'number') {
    return { amount: value.amount, currency: value.currency || DEFAULT_CURRENCY, suffix: value.suffix, display: value.display };
  }
  return null;
};

export const formatMoney = (value: MoneyValue | null | undefined, fallback = '—'): string => {
  if (!value) return fallback;
  if (value.display) return value.display;
  const currencySymbol = value.currency === 'EUR' ? '€' : value.currency === 'USD' ? '$' : value.currency || DEFAULT_CURRENCY;
  const suffix = value.suffix ? ` ${value.suffix}` : '';
  return `${currencySymbol}${value.amount.toFixed(2)}${suffix}`;
};

export const normalizePrice = (price: PriceLike) => {
  if (price == null) {
    return {
      list: null,
      total: null,
      display: null,
      base: null,
      discounted: null,
      discountPercentage: null,
    };
  }

  if (typeof price === 'number' || (typeof price === 'object' && 'amount' in price)) {
    const money = coerceMoney(price as any);
    return { list: money, total: money, display: money, base: money, discounted: money, discountPercentage: null };
  }

  const casted = price as any;
  const list = coerceMoney(casted.listPrice);
  const total = coerceMoney(casted.totalPrice);
  const display = coerceMoney(casted.displayPrice);
  const discountPercentage = typeof casted.discountPercentage === 'number' ? casted.discountPercentage : null;

  const base = list || total || display || null;
  const discounted =
    (display && base && display.amount < base.amount ? display : null) ||
    (discountPercentage && display ? display : null) ||
    total ||
    display ||
    list ||
    null;

  return { list, total, display, base, discounted, discountPercentage };
};

export const pickBestPrice = (price: PriceLike, preferTotal = false): MoneyValue | null => {
  const normalized = normalizePrice(price);
  if (preferTotal) {
    return normalized.total || normalized.display || normalized.list;
  }
  return normalized.display || normalized.total || normalized.list;
};

const sumMoney = (values: (MoneyValue | null | undefined)[], currency = DEFAULT_CURRENCY): MoneyValue => {
  const amount = values.reduce((sum, v) => sum + (v?.amount || 0), 0);
  return { amount, currency };
};

export const buildBookingTotals = (context: { vehicle?: any; protection?: any; addons?: any[] }) => {
  const { vehicle, protection, addons = [] } = context;

  const normalizedVehicle = normalizePrice(vehicle?.pricing || vehicle?.price || vehicle?.totalPrice || vehicle?.displayPrice);
  const normalizedProtection = normalizePrice(
    protection?.pricing || protection?.price || protection?.totalPrice || protection?.displayPrice,
  );
  const normalizedAddons = addons.map((addon) => normalizePrice(addon?.pricing || addon?.pricing?.total || addon?.price));

  const baseAddonsTotal = sumMoney(normalizedAddons.map((p) => p.base), normalizedVehicle.base?.currency || normalizedProtection.base?.currency || DEFAULT_CURRENCY);
  const discountedAddonsTotal = sumMoney(
    normalizedAddons.map((p) => p.discounted),
    normalizedVehicle.base?.currency || normalizedProtection.base?.currency || DEFAULT_CURRENCY,
  );

  const vehiclePrice = normalizedVehicle.base;
  const protectionPrice = normalizedProtection.base;
  const total = sumMoney([vehiclePrice, protectionPrice, baseAddonsTotal], vehiclePrice?.currency || protectionPrice?.currency || DEFAULT_CURRENCY);

  const discountedTotal = sumMoney([
    normalizedVehicle.discounted || normalizedVehicle.base,
    normalizedProtection.discounted || normalizedProtection.base,
    discountedAddonsTotal,
  ], total.currency);

  const listTotals = [normalizedVehicle.list, normalizedProtection.list, ...normalizedAddons.map((p) => p.list)].filter(Boolean);
  const listTotal = listTotals.length ? sumMoney(listTotals as MoneyValue[], total.currency) : null;

  const discountPercentage =
    discountedTotal && total?.amount && discountedTotal.amount < total.amount
      ? Math.max(0, Math.round(((total.amount - discountedTotal.amount) / total.amount) * 100))
      : normalizedVehicle.discountPercentage || normalizedProtection.discountPercentage || null;

  return {
    vehicle: vehiclePrice,
    protection: protectionPrice,
    addons: baseAddonsTotal,
    total,
    discountedTotal,
    listTotal,
    discountPercentage,
  };
};

export const buildPickupTotals = (context: { vehicle?: any; protection?: any; addons?: any[] }) => {
  const bookingTotals = buildBookingTotals(context);
  const original = bookingTotals.total;
  const discounted = bookingTotals.discountedTotal || bookingTotals.total;
  const discountPercentage =
    original && discounted && discounted.amount < original.amount
      ? Math.max(0, Math.round(((original.amount - discounted.amount) / original.amount) * 100))
      : bookingTotals.discountPercentage || null;
  return { original, discounted, discountPercentage };
};

export function describePrice(price: PriceLike, preferTotal = false): string {
  const money = pickBestPrice(price, preferTotal) || pickBestPrice(price, !preferTotal);
  return formatMoney(money);
}
