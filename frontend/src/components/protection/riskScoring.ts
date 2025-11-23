import { ProtectionIncludeExclude, ProtectionPackage } from '../../api/protections';

export type DrivingExperience = '0-1' | '1-3' | '3-5' | '5+';
export type TripContext = 'city' | 'highway' | 'mixed' | 'roadtrip';
export type WeatherExpectation = 'good' | 'mixed' | 'bad';
export type PassengerProfile = 'solo' | 'couple' | 'family' | 'group';

export interface RiskAnswers {
  experience: DrivingExperience;
  trip: TripContext;
  weather: WeatherExpectation;
  passengers: PassengerProfile;
}

export interface RiskResult {
  score: number;
  band: 'low' | 'medium' | 'high';
  explanation: string;
}

const HIGH_VALUE_PROTECTIONS = [
  'Loss Damage Waiver',
  'Liability Insurance',
  'Personal Accident Coverage',
  'Extended Roadside Protection',
  'Roadside Assistance',
];

function includesValuableCoverage(items: ProtectionIncludeExclude[] = []) {
  return items.some((item) =>
    HIGH_VALUE_PROTECTIONS.some((keyword) => item.title?.toLowerCase().includes(keyword.toLowerCase())),
  );
}

function mapExperience(experience: DrivingExperience) {
  switch (experience) {
    case '0-1':
      return 15;
    case '1-3':
      return 10;
    case '3-5':
      return 5;
    default:
      return 0;
  }
}

function mapTrip(trip: TripContext) {
  switch (trip) {
    case 'city':
      return 5;
    case 'mixed':
      return 8;
    case 'roadtrip':
      return 12;
    default:
      return 6;
  }
}

function mapWeather(weather: WeatherExpectation) {
  switch (weather) {
    case 'good':
      return -2;
    case 'mixed':
      return 5;
    default:
      return 12;
  }
}

function mapPassengers(passengers: PassengerProfile) {
  switch (passengers) {
    case 'solo':
      return 0;
    case 'couple':
      return 4;
    case 'family':
      return 8;
    default:
      return 6;
  }
}

function clampScore(score: number) {
  return Math.min(100, Math.max(0, score));
}

export function getRiskBand(score: number): RiskResult['band'] {
  if (score <= 30) return 'low';
  if (score <= 70) return 'medium';
  return 'high';
}

export function buildRiskExplanation(score: number, answers: RiskAnswers, pkg?: ProtectionPackage | null) {
  const band = getRiskBand(score);
  const parts: string[] = [];

  if (pkg) {
    parts.push(`You chose the ${pkg.name} package with ${pkg.ratingStars} star coverage.`);
  } else {
    parts.push('You have not selected an enhanced protection package yet.');
  }

  switch (answers.experience) {
    case '0-1':
      parts.push('Limited driving experience increases potential risk.');
      break;
    case '1-3':
      parts.push('A few years of experience means some caution is helpful.');
      break;
    case '3-5':
      parts.push('Solid driving experience reduces your risk.');
      break;
    default:
      parts.push('Extensive experience helps lower your overall risk.');
  }

  if (answers.trip === 'roadtrip') {
    parts.push('A long road trip adds fatigue and diverse conditions.');
  } else if (answers.trip === 'mixed') {
    parts.push('A mix of city and highway introduces varied challenges.');
  }

  if (answers.weather === 'bad') {
    parts.push('Planning for bad-weather areas increases your risk profile.');
  } else if (answers.weather === 'mixed') {
    parts.push('Mixed weather can bring surprises.');
  } else {
    parts.push('Favorable weather helps keep risk lower.');
  }

  if (answers.passengers === 'family') {
    parts.push('Traveling with kids encourages additional caution.');
  }

  const tone =
    band === 'low'
      ? 'Your risk is low with this combination.'
      : band === 'medium'
      ? 'Your risk is moderate. Consider keeping comprehensive protection.'
      : 'Your risk is on the higher side. Enhanced coverage is recommended.';

  parts.push(tone);

  return parts.join(' ');
}

export function calculateRiskScore(pkg: ProtectionPackage | null, answers: RiskAnswers): RiskResult {
  let score = 50;

  const rating = pkg?.ratingStars || 0;
  score -= rating * 5;

  if (pkg?.includes?.length) {
    const importantCount = pkg.includes.filter((item) =>
      HIGH_VALUE_PROTECTIONS.some((keyword) => item.title?.toLowerCase().includes(keyword.toLowerCase())),
    ).length;
    score -= importantCount * 4;

    if (includesValuableCoverage(pkg.includes)) {
      score -= 6;
    }
  }

  score += mapExperience(answers.experience);
  score += mapTrip(answers.trip);
  score += mapWeather(answers.weather);
  score += mapPassengers(answers.passengers);

  const finalScore = clampScore(score);
  return {
    score: finalScore,
    band: getRiskBand(finalScore),
    explanation: buildRiskExplanation(finalScore, answers, pkg || undefined),
  };
}
