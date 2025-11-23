export type TripPurpose = 'holiday' | 'business' | 'visit-family' | 'other';
export type DestinationType = 'city' | 'beach' | 'mountains' | 'roadtrip';
export type Weather = 'sunny' | 'rain' | 'snow' | 'heatwave' | 'windy';
export type BudgetStyle = 'cheap' | 'balanced' | 'premium';
export type Personality = 'fun' | 'safe' | 'normal';

export interface TripFormData {
  driverYearsLicensed: number;
  hasTrafficViolations: boolean;
  driverAge: number;
  secondDriver: boolean;
  unrelatedDriversTogether: boolean;
  numberOfDrivers: number;

  passengers: number;
  hasChildren: boolean;
  hasElderlyPassengers: boolean;
  groupType: 'family' | 'young-friends' | 'business' | 'solo';

  luggageCount: number;
  hasStroller: boolean;
  hasSportsEquipment: boolean;

  destinationType: DestinationType;
  tripPurpose: TripPurpose;
  expectedWeather: Weather;
  pickupTimeOfDay: 'day' | 'night';
  tripDurationDays: number;

  sentiment: 'unsure' | 'excited' | 'neutral' | 'worried';
  budgetStyle: BudgetStyle;
  personality: Personality;
}
