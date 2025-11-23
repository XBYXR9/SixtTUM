import { Addon } from '../api/addons';

export type ProtectionOption = {
  id: string;
  name: string;
  tag: string;
  pricePerDay: number;
  currency?: string;
  deductible: string;
  ratingStars: number;
  description?: string;
  perks: string[];
  discountLabel?: string;
  bestFor?: string;
};

export const DEFAULT_PROTECTIONS: ProtectionOption[] = [
  {
    id: 'no-extra',
    name: 'No extra protection',
    tag: 'Included',
    pricePerDay: 0,
    currency: 'USD',
    deductible: 'Up to full vehicle value',
    ratingStars: 1,
    description: 'Standard liability coverage with no added protection.',
    perks: [
      'Minimum legally required liability',
      'Basic roadside support',
      'Pay full deductible on damage or theft',
    ],
    bestFor: 'Drivers who prefer to rely on personal coverage',
  },
  {
    id: 'basic',
    name: 'Basic Protection',
    tag: 'Entry coverage',
    pricePerDay: 9.24,
    currency: 'USD',
    deductible: 'Up to $5,267.20',
    ratingStars: 3,
    description: 'Adds collision and theft coverage with a moderate deductible.',
    perks: [
      'Loss damage waiver for collision, bumps, and theft',
      'Tire and windshield protection',
      'Interior protection',
      'Mobility assistance',
      'Personal accident coverage',
    ],
    bestFor: 'Short trips or confident drivers',
  },
  {
    id: 'smart',
    name: 'Smart Protection',
    tag: 'Popular',
    pricePerDay: 19.34,
    currency: 'USD',
    deductible: 'No deductible',
    ratingStars: 4,
    description: 'Zero deductible coverage plus priority support and refueling perks.',
    perks: [
      'No deductible for damage or theft',
      'Tire and windshield protection',
      'Interior protection',
      'Mobility services and towing',
      'Personal accident insurance',
      'Priority roadside hotline',
    ],
    discountLabel: 'Save 5% online',
    bestFor: 'Longer trips or new destinations',
  },
  {
    id: 'all-inclusive',
    name: 'All Inclusive Protection',
    tag: 'Complete',
    pricePerDay: 26.47,
    currency: 'USD',
    deductible: 'No deductible',
    ratingStars: 5,
    description: 'Maximum coverage with enhanced mobility and personal protection.',
    perks: [
      'All Smart Protection benefits',
      'No deductible, even on theft',
      'Personal accident insurance for driver & passengers',
      'Extended mobility and replacement vehicle',
      'Premium roadside and cross-border assistance',
    ],
    discountLabel: 'Save 8% online',
    bestFor: 'Family trips and high-value vehicles',
  },
];

export const DEFAULT_ADDONS: Addon[] = [
  {
    id: 'additional-driver',
    name: 'Additional driver',
    description: 'Share the drive to reduce fatigue and split the miles.',
    category: { name: 'Convenience' },
    pricing: {
      total: { amount: 12.67, currency: 'USD', unit: 'PER_DAY', display: '$12.67/day' },
      perDay: { amount: 12.67, currency: 'USD', unit: 'PER_DAY', display: '$12.67/day' },
    },
    tags: ['Popular'],
  },
  {
    id: 'navigation',
    name: 'GPS and Android Auto / Apple CarPlay',
    description: 'Turn-by-turn navigation with live traffic and offline maps.',
    category: { name: 'Tech & Comfort' },
    pricing: {
      total: { amount: 12.67, currency: 'USD', unit: 'PER_DAY', display: '$12.67/day' },
      perDay: { amount: 12.67, currency: 'USD', unit: 'PER_DAY', display: '$12.67/day' },
    },
    tags: ['Connectivity'],
  },
  {
    id: 'refuelling',
    name: 'Refuelling/recharging service',
    description: 'Return the car without hunting for a gas or charging station.',
    category: { name: 'Peace of mind' },
    pricing: {
      total: { amount: 28.79, currency: 'USD', unit: 'PER_RENTAL', display: '$28.79 one-time' },
      perRental: { amount: 28.79, currency: 'USD', unit: 'PER_RENTAL', display: '$28.79 one-time' },
    },
    tags: ['Time saver'],
  },
  {
    id: 'cross-border',
    name: 'Cross-border driving',
    description: 'Coverage and paperwork to drive across borders confidently.',
    category: { name: 'Travel flexibility' },
    pricing: {
      total: { amount: 15.0, currency: 'USD', unit: 'PER_DAY', display: '$15.00/day' },
      perDay: { amount: 15.0, currency: 'USD', unit: 'PER_DAY', display: '$15.00/day' },
    },
    tags: ['Roadtrip'],
  },
  {
    id: 'mobility-service',
    name: 'Mobility service',
    description: 'Roadside support, towing, and replacement vehicle when needed.',
    category: { name: 'Safety' },
    pricing: {
      total: { amount: 9.2, currency: 'USD', unit: 'PER_DAY', display: '$9.20/day' },
      perDay: { amount: 9.2, currency: 'USD', unit: 'PER_DAY', display: '$9.20/day' },
    },
    tags: ['Safety net'],
  },
  {
    id: 'personal-accident',
    name: 'Personal accident insurance',
    description: 'Added medical and personal property protection for all passengers.',
    category: { name: 'Safety' },
    pricing: {
      total: { amount: 8.5, currency: 'USD', unit: 'PER_DAY', display: '$8.50/day' },
      perDay: { amount: 8.5, currency: 'USD', unit: 'PER_DAY', display: '$8.50/day' },
    },
    tags: ['Family'],
  },
  {
    id: 'interior-protection',
    name: 'Interior Protection',
    description: 'Covers interior mishaps like spills, scuffs, and upholstery damage.',
    category: { name: 'Protection' },
    pricing: {
      total: { amount: 5.75, currency: 'USD', unit: 'PER_DAY', display: '$5.75/day' },
      perDay: { amount: 5.75, currency: 'USD', unit: 'PER_DAY', display: '$5.75/day' },
    },
    tags: ['Popular'],
  },
  {
    id: 'baby-seat',
    name: 'Baby seat',
    description: 'Rear-facing seat for infants with ISOFIX compatibility.',
    category: { name: 'Family' },
    pricing: {
      total: { amount: 15.55, currency: 'USD', unit: 'PER_DAY', display: '$15.55/day' },
      perDay: { amount: 15.55, currency: 'USD', unit: 'PER_DAY', display: '$15.55/day' },
    },
    tags: ['Family'],
  },
  {
    id: 'child-seat',
    name: 'Child seat',
    description: 'Forward-facing seat with harness for toddlers.',
    category: { name: 'Family' },
    pricing: {
      total: { amount: 15.55, currency: 'USD', unit: 'PER_DAY', display: '$15.55/day' },
      perDay: { amount: 15.55, currency: 'USD', unit: 'PER_DAY', display: '$15.55/day' },
    },
    tags: ['Family'],
  },
  {
    id: 'booster-seat',
    name: 'Booster seat',
    description: 'Booster with back support to keep kids safe and comfortable.',
    category: { name: 'Family' },
    pricing: {
      total: { amount: 14.4, currency: 'USD', unit: 'PER_DAY', display: '$14.40/day' },
      perDay: { amount: 14.4, currency: 'USD', unit: 'PER_DAY', display: '$14.40/day' },
    },
    tags: ['Family'],
  },
  {
    id: 'snow-chains',
    name: 'Snow chains',
    description: 'Grip and braking confidence on snowy or icy roads.',
    category: { name: 'Seasonal' },
    pricing: {
      total: { amount: 20.74, currency: 'USD', unit: 'PER_DAY', display: '$20.74/day' },
      perDay: { amount: 20.74, currency: 'USD', unit: 'PER_DAY', display: '$20.74/day' },
    },
    tags: ['Winter'],
  },
  {
    id: 'ski-rack',
    name: 'Ski rack',
    description: 'Securely carry skis or snowboards without sacrificing cabin space.',
    category: { name: 'Seasonal' },
    pricing: {
      total: { amount: 20.74, currency: 'USD', unit: 'PER_DAY', display: '$20.74/day' },
      perDay: { amount: 20.74, currency: 'USD', unit: 'PER_DAY', display: '$20.74/day' },
    },
    tags: ['Winter'],
  },
];
