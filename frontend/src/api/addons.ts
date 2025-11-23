export interface MoneyValue {
  amount: number;
  currency: string;
  unit?: 'PER_DAY' | 'PER_RENTAL' | string;
  display?: string;
}

export interface PriceBreakdown {
  perDay?: MoneyValue;
  perRental?: MoneyValue;
  total?: MoneyValue;
  listPrice?: MoneyValue;
  displayPrice?: MoneyValue;
  discountPercentage?: number;
}

export interface AddonCategory {
  id?: string;
  name: string;
  description?: string;
}

export interface AddonConstraint {
  type: string;
  message?: string;
}

export interface Addon {
  id: string;
  name: string;
  description?: string;
  category?: AddonCategory | null;
  pricing?: PriceBreakdown;
  price?: MoneyValue;
  exclusiveGroupId?: string;
  constraints?: AddonConstraint[];
  tags?: string[];
}

export interface AddonsResponse {
  addons: Addon[];
  categories?: AddonCategory[];
  currency?: string;
}

export class ApiError extends Error {
  status?: number;
  details?: any;
  constructor(message: string, status?: number, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let details: any;
    try {
      details = await res.json();
    } catch (err) {
      details = await res.text();
    }
    throw new ApiError(details?.error || 'Request failed', res.status, details);
  }
  return res.json();
}

export async function getAddons(bookingId: string): Promise<AddonsResponse> {
  if (!bookingId) {
    throw new ApiError('Missing bookingId');
  }
  try {
    const res = await fetch(`/api/booking/${bookingId}/addons`);
    return handleResponse<AddonsResponse>(res);
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'Unable to reach the add-ons service. Please ensure the backend server is running on port 3000.',
      undefined,
      error
    );
  }
}

export async function saveSelectedAddons(
    bookingId: string,
    selectedAddonIds: string[]
): Promise<void> {
  if (!bookingId) {
    throw new ApiError('Missing bookingId');
  }

  // If nothing selected, nothing to save → succeed silently
  if (!selectedAddonIds || selectedAddonIds.length === 0) {
    return;
  }

  try {
    const res = await fetch(`/api/booking/${bookingId}/addons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addonIds: selectedAddonIds }),
    });

    if (!res.ok) {
      let details: any;
      try {
        details = await res.json();
      } catch (err) {
        details = await res.text();
      }
      throw new ApiError(details?.error || 'Unable to save add-ons', res.status, details);
    }
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
        'Unable to reach the add-ons service. Please ensure the backend server is running on port 3000.',
        undefined,
        error
    );
  }
}

