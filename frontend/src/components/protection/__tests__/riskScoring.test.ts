import { describe, expect, it } from 'vitest';
import { calculateRiskScore, getRiskBand } from '../riskScoring';
import { ProtectionPackage } from '../../../api/protections';

const samplePackage: ProtectionPackage = {
  id: 'pkg1',
  name: 'Peace of Mind',
  ratingStars: 4,
  isPreviouslySelected: false,
  isSelected: false,
  isDeductibleAvailable: true,
  deductibleAmount: { currency: 'USD', value: 0 },
  includes: [
    { id: 'LD', title: 'Loss Damage Waiver', description: 'Covers loss', tags: [] },
    { id: 'LI', title: 'Liability Insurance', description: 'Third-party', tags: [] },
  ],
  excludes: [],
  price: {
    discountPercentage: 0,
    displayPrice: { currency: 'USD', amount: 69.32, suffix: '/day' },
    listPrice: { currency: 'USD', amount: 69.32, suffix: '/day' },
    totalPrice: { currency: 'USD', amount: 69.32, suffix: '/day' },
  },
  isNudge: false,
};

describe('risk scoring', () => {
  it('lowers the score for better protection and experience', () => {
    const result = calculateRiskScore(samplePackage, {
      experience: '5+',
      trip: 'city',
      weather: 'good',
      passengers: 'solo',
    });

    expect(result.score).toBeLessThan(50);
    expect(getRiskBand(result.score)).toBe('low');
  });

  it('raises the score for risky conditions without protections', () => {
    const result = calculateRiskScore(null, {
      experience: '0-1',
      trip: 'roadtrip',
      weather: 'bad',
      passengers: 'group',
    });

    expect(result.score).toBeGreaterThan(50);
    expect(getRiskBand(result.score)).toBe('high');
  });
});
