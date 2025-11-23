import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import ProtectionOfferings from '../ProtectionOfferings';
import * as protectionsApi from '../../../api/protections';
import { BookingProvider } from '../../../context/BookingContext';

vi.mock('../../../api/protections');

const mockPackage = {
  id: '1002182',
  name: 'Peace of Mind',
  ratingStars: 3,
  isPreviouslySelected: true,
  isSelected: false,
  isDeductibleAvailable: true,
  deductibleAmount: { currency: 'USD', value: 0 },
  includes: [
    { id: 'LD', title: 'Loss Damage Waiver', description: 'Covers loss', tags: [] },
    { id: 'LI', title: 'Liability Insurance', description: 'Third-party', tags: [] },
    { id: 'RS', title: 'Roadside Protection', description: 'Breakdown help', tags: [] },
  ],
  excludes: [{ id: 'IP', title: 'Interior protection', description: 'Not covered', tags: [] }],
  price: {
    discountPercentage: 10,
    displayPrice: { currency: 'USD', amount: 69.32, suffix: '/day' },
    listPrice: { currency: 'USD', amount: 71.14, suffix: '/day' },
    totalPrice: { currency: 'USD', amount: 69.32, suffix: '/day' },
  },
  isNudge: true,
};

describe('ProtectionOfferings', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(protectionsApi.getProtections).mockResolvedValue({ protectionPackages: [mockPackage] } as any);
    vi.mocked(protectionsApi.selectProtection).mockResolvedValue();
  });

  it('renders includes, excludes, and price details', async () => {
    render(
      <BookingProvider>
        <ProtectionOfferings bookingId="booking-1" />
      </BookingProvider>,
    );

    await waitFor(() => expect(screen.getByText('Peace of Mind')).toBeInTheDocument());

    expect(screen.getByText(/Loss Damage Waiver/)).toBeInTheDocument();
    expect(screen.getByText(/Interior protection/)).toBeInTheDocument();
    expect(screen.getByText(/USD 69.32/)).toBeInTheDocument();
    expect(screen.getByText(/Previously chosen/)).toBeInTheDocument();
  });
});
