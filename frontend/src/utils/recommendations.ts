import { useMemo } from 'react';

type VehicleShape = { category?: string; class?: string; brand?: string; model?: string };

const activityMap: Record<string, string[]> = {
  city: ['City sightseeing', 'Quick errands', 'Tight parking lots', 'Weekend micro trips'],
  suv: ['Mountain road trips', 'Family vacations', 'Outdoor adventures', 'Snowy getaways'],
  premium: ['Business travel', 'Date nights', 'Comfort highway cruising', 'VIP pickups'],
  electric: ['Eco-friendly cruising', 'Quiet city drives', 'HOV lane perks', 'Charging-stop exploration'],
  van: ['Group outings', 'Airport transfers', 'Gear-heavy weekends', 'Festival trips'],
};

export const getRecommendedActivities = (vehicle?: VehicleShape): string[] => {
  const category = (vehicle?.category || vehicle?.class || '').toLowerCase();
  const brand = (vehicle?.brand || '').toLowerCase();
  const mapped: string[] = [];

  if (/suv|4x4|crossover/.test(category)) mapped.push(...activityMap.suv);
  if (/lux|premium|elite|business/.test(category)) mapped.push(...activityMap.premium);
  if (/electric|ev|hybrid/.test(category) || /tesla/.test(brand)) mapped.push(...activityMap.electric);
  if (/van|mpv|people/.test(category)) mapped.push(...activityMap.van);
  if (mapped.length === 0) mapped.push(...activityMap.city);

  return Array.from(new Set(mapped)).slice(0, 5);
};

// Small hook to memoize activity suggestions to avoid recomputing on every render.
export const useRecommendedActivities = (vehicle?: VehicleShape) => {
  return useMemo(() => getRecommendedActivities(vehicle), [vehicle]);
};
