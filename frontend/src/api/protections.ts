export interface DeductibleAmount {
  currency: string;
  value: number;
}

export interface ProtectionIncludeExclude {
  id: string;
  title: string;
  description: string;
  tags: string[];
}

export interface MoneyAmount {
  currency: string;
  amount: number;
  suffix?: string;
}

export interface ProtectionPrice {
  discountPercentage?: number;
  displayPrice: MoneyAmount;
  listPrice?: MoneyAmount;
  totalPrice?: MoneyAmount;
}

export interface ProtectionPackage {
  id: string;
  name: string;
  deductibleAmount?: DeductibleAmount;
  ratingStars: number;
  isPreviouslySelected?: boolean;
  isSelected?: boolean;
  isDeductibleAvailable?: boolean;
  includes: ProtectionIncludeExclude[];
  excludes: ProtectionIncludeExclude[];
  price: ProtectionPrice;
  isNudge?: boolean;
}

export interface ProtectionPackagesResponse {
  protectionPackages: ProtectionPackage[];
}

export class ProtectionApiError extends Error {
  status?: number;
  data?: unknown;

  constructor(message: string, status?: number, data?: unknown) {
    super(message);
    this.name = 'ProtectionApiError';
    this.status = status;
    this.data = data;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorMessage = 'Unable to load protections';
    let body: unknown = null;

    try {
      body = await res.json();
      errorMessage = (body as any)?.error || errorMessage;
    } catch (parseError) {
      // ignore JSON parsing issues and fall back to default message
    }

    throw new ProtectionApiError(errorMessage, res.status, body);
  }

  return res.json() as Promise<T>;
}

export async function getProtections(bookingId: string): Promise<ProtectionPackagesResponse> {
  if (!bookingId) {
    throw new ProtectionApiError('Booking ID is required to load protections');
  }

  const res = await fetch(`/api/booking/${bookingId}/protections`);
  return handleResponse<ProtectionPackagesResponse>(res);
}

export async function selectProtection(bookingId: string, protectionPackageId: string): Promise<void> {
  if (!bookingId) {
    throw new ProtectionApiError('Booking ID is required to save protections');
  }
  if (!protectionPackageId) {
    throw new ProtectionApiError('Select a protection option before continuing');
  }

  const res = await fetch(`/api/booking/${bookingId}/protections/${protectionPackageId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ protectionPackageId }),
  });

  await handleResponse(res);
}
