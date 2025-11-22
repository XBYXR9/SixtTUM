const clamp = (value) => Math.min(100, Math.max(0, value));

export function computeRiskScores(intake) {
  let driverRisk = 0;
  let tripRisk = 0;
  let groupRisk = 0;
  let weatherRisk = 0;

  if (intake.driver.yearsOfLicense !== null && intake.driver.yearsOfLicense < 2) {
    driverRisk += 25;
  }

  if (intake.driver.hasTrafficViolations) {
    driverRisk += 30;
  }

  if (intake.context.pickupTimeOfDay === 'night') {
    tripRisk += 20;
  }

  if (intake.trip.purpose === 'beach') {
    tripRisk += 10;
  }

  if (intake.trip.purpose === 'ski' || intake.trip.destinationType === 'mountain') {
    tripRisk += 30;
  }

  if (intake.group.totalPassengers !== null && intake.group.totalPassengers >= 5) {
    groupRisk += 20;
  }

  if (intake.group.hasKids) {
    groupRisk += 20;
  }

  if (intake.group.hasElderly) {
    groupRisk += 10;
  }

  const weather = intake.context.weatherCondition;
  if (weather === 'rain') {
    weatherRisk += 15;
  } else if (weather === 'snow') {
    weatherRisk += 30;
  } else if (weather === 'heatwave') {
    weatherRisk += 20;
  } else if (weather === 'windy') {
    weatherRisk += 15;
  }

  return {
    driverRisk: clamp(driverRisk),
    tripRisk: clamp(tripRisk),
    groupRisk: clamp(groupRisk),
    weatherRisk: clamp(weatherRisk),
  };
}

export function recommendVehicleCategory(intake, scores) {
  const passengers = intake.group.totalPassengers || 0;
  const hasKids = Boolean(intake.group.hasKids);
  const luggageVolume = (intake.luggage.largeSuitcases || 0) + (intake.luggage.smallBags || 0);
  const ecoPriority = intake.preferences.priorities?.includes('eco');
  const budgetHigh = intake.preferences.budgetLevel === 'high';
  const relationship = intake.group.relationshipType;

  if (ecoPriority) {
    return 'ev_or_hybrid';
  }

  if (passengers >= 6) {
    return 'van';
  }

  if (passengers >= 5 || (hasKids && luggageVolume > 1)) {
    return 'suv';
  }

  if (relationship === 'business' || intake.trip.purpose === 'business') {
    return budgetHigh ? 'premium_sedan' : 'sedan';
  }

  if (passengers <= 2 && intake.trip.destinationType === 'city') {
    return 'compact';
  }

  if (luggageVolume > 2) {
    return 'estate';
  }

  return budgetHigh ? 'premium_sedan' : 'sedan';
}

export function recommendProtections(intake, scores) {
  const recommendations = [];
  const highDriverRisk = scores.driverRisk >= 40;
  const riskyTrip = scores.tripRisk >= 30 || scores.weatherRisk >= 30;
  const familyTrip = intake.group.hasKids || intake.group.hasElderly;
  const lowBudget = intake.preferences.budgetLevel === 'low';

  if (highDriverRisk || riskyTrip) {
    recommendations.push('all_inclusive');
  }

  if (familyTrip || intake.trip.purpose === 'beach' || intake.trip.purpose === 'roadtrip') {
    recommendations.push('smart_protection');
  }

  if (recommendations.length === 0 || lowBudget) {
    recommendations.push('no_frills');
  }

  return recommendations;
}

export function recommendAddons(intake, scores) {
  const addons = new Set();

  if (intake.group.hasKids) {
    addons.add('child_seat');
    addons.add('cleaning_package');
  }

  if (intake.trip.purpose === 'beach') {
    addons.add('cleaning_package');
    if ((intake.luggage.largeSuitcases || 0) > 1) {
      addons.add('roof_box');
    }
  }

  if (intake.trip.purpose === 'ski' || intake.trip.destinationType === 'mountain') {
    addons.add('snow_chains');
    addons.add('winter_tires');
  }

  if (intake.trip.purpose === 'business') {
    addons.add('wifi_hotspot');
  }

  if (intake.trip.purpose === 'roadtrip' || intake.group.relationshipType === 'friends') {
    addons.add('premium_audio');
    addons.add('phone_charger');
  }

  return Array.from(addons);
}

export function buildExplanations(intake, scores, recommendations) {
  const explanations = [];

  if (scores.driverRisk >= 40 || scores.tripRisk >= 30) {
    explanations.push('Because you are a relatively new driver or driving in riskier conditions, stronger protection is recommended.');
  }

  if (intake.group.hasKids || (intake.group.totalPassengers || 0) >= 5) {
    explanations.push('Your family size and luggage suggest a larger vehicle for comfort and space.');
  }

  if (intake.preferences.priorities?.includes('eco')) {
    explanations.push('You indicated eco as a priority, so an EV or hybrid option is prioritized.');
  }

  if (intake.trip.purpose === 'business') {
    explanations.push('Business trips benefit from comfort features like Wi‑Fi and premium sedans.');
  }

  if (intake.trip.purpose === 'ski' || intake.context.weatherCondition === 'snow') {
    explanations.push('Winter destinations call for snow-ready add-ons such as chains or winter tires.');
  }

  if (recommendations.protections?.includes('no_frills') && intake.preferences.budgetLevel === 'low') {
    explanations.push('A no-frills protection keeps costs down while covering essentials.');
  }

  return explanations;
}
