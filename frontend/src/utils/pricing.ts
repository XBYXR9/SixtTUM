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

export const pickBestPrice = (price: PriceLike, preferTotal = false): MoneyValue | null => {
  if (price == null) return null;
  if (typeof price === 'number' || (typeof price === 'object' && 'amount' in price)) {
    return coerceMoney(price);
  }

  const casted = price as any;
  const primary = preferTotal ? casted.totalPrice || casted.displayPrice : casted.displayPrice || casted.totalPrice;
  return coerceMoney(primary) || coerceMoney(casted.listPrice);
};

const sumMoney = (values: (MoneyValue | null | undefined)[], currency = DEFAULT_CURRENCY): MoneyValue => {
  const amount = values.reduce((sum, v) => sum + (v?.amount || 0), 0);
  return { amount, currency };
};

export const buildBookingTotals = (context: {
  vehicle?: any;
  protection?: any;
  addons?: any[];
  preferTotal?: boolean;
}) => {
  const { vehicle, protection, addons = [], preferTotal = true } = context;

  const vehiclePrice = pickBestPrice(vehicle?.pricing || vehicle?.price || vehicle?.totalPrice || vehicle?.displayPrice, preferTotal);
  const protectionPrice = pickBestPrice(
    protection?.pricing || protection?.price || protection?.totalPrice || protection?.displayPrice,
    preferTotal,
  );
  const addonTotals = addons.map((addon) => pickBestPrice(addon?.pricing?.total || addon?.pricing || addon?.price, true));
  const addonsTotal = sumMoney(addonTotals, vehiclePrice?.currency || protectionPrice?.currency || DEFAULT_CURRENCY);

  const total = sumMoney([vehiclePrice, protectionPrice, addonsTotal], vehiclePrice?.currency || protectionPrice?.currency || DEFAULT_CURRENCY);

  const listTotals = [
    pickBestPrice(vehicle?.pricing?.listPrice || vehicle?.listPrice, true),
    pickBestPrice(protection?.price?.listPrice || protection?.listPrice, true),
    ...addons.map((addon) => pickBestPrice(addon?.pricing?.listPrice, true)),
  ];
  const listTotal = listTotals.some((m) => !!m?.amount) ? sumMoney(listTotals, total.currency) : null;

  return {
    vehicle: vehiclePrice,
    protection: protectionPrice,
    addons: addonsTotal,
    total,
    listTotal,
    discountPercentage:
      listTotal && listTotal.amount > 0 ? Math.max(0, Math.round(((listTotal.amount - total.amount) / listTotal.amount) * 100)) : null,
  };
};

export const buildPickupTotals = (context: { vehicle?: any; protection?: any; addons?: any[] }) => {
  const bookingTotals = buildBookingTotals({ ...context, preferTotal: true });
  const { total, listTotal } = bookingTotals;
  const fallbackOriginal = listTotal?.amount && listTotal.amount > total.amount ? listTotal : { ...total, amount: total.amount * 1.12 };
  const original = fallbackOriginal as MoneyValue;
  const discounted = total;
  const discountPercentage = Math.max(0, Math.round(((original.amount - discounted.amount) / original.amount) * 100));
  return { original, discounted, discountPercentage };
};

export function describePrice(price: PriceLike, preferTotal = false): string {
  const money = pickBestPrice(price, preferTotal) || pickBestPrice(price, !preferTotal);
  return formatMoney(money);
}
