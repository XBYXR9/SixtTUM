const clamp = (value) => Math.min(100, Math.max(0, value));

export function computeRiskScores(intake) {
  let driverRisk = 0;
  let tripRisk = 0;
  let groupRisk = 0;
  let weatherRisk = 0;

  // Driver profile intelligence
  if (intake.driver.age !== null && intake.driver.age >= 70) {
    driverRisk += 15;
  }

  if (intake.driver.yearsOfLicense !== null && intake.driver.yearsOfLicense < 2) {
    driverRisk += 25;
  }

  if (intake.driver.hasTrafficViolations) {
    driverRisk += 30;
  }

  if (intake.context.pickupTimeOfDay === 'night') {
    tripRisk += 20;
  }

  if (intake.trip.purpose === 'roadtrip') {
    tripRisk += 10;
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
  const hasElderlyDriver = intake.driver.age !== null && intake.driver.age >= 70;
  const destination = intake.trip.destinationType;
  const weather = intake.context.weatherCondition;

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

  if (passengers <= 2 && destination === 'city') {
    return 'compact';
  }

  if (luggageVolume > 2) {
    return 'estate';
  }

  if (destination === 'mountain' || weather === 'snow') {
    return 'awd_suv';
  }

  if (hasElderlyDriver || intake.group.hasElderly) {
    return 'easy_entry_suv';
  }

  return budgetHigh ? 'premium_sedan' : 'sedan';
}

export function recommendProtections(intake, scores) {
  const recommendations = [];
  const highDriverRisk = scores.driverRisk >= 40;
  const riskyTrip = scores.tripRisk >= 30 || scores.weatherRisk >= 30;
  const familyTrip = intake.group.hasKids || intake.group.hasElderly;
  const lowBudget = intake.preferences.budgetLevel === 'low';
  const pickupAtNight = intake.context.pickupTimeOfDay === 'night';
  const unsureSentiment = intake.preferences.priorities?.includes('safety');

  if (intake.driver.yearsOfLicense !== null && intake.driver.yearsOfLicense < 2) {
    recommendations.push('smart_protection');
  }

  if (highDriverRisk || riskyTrip) {
    recommendations.push('all_inclusive');
  }

  if (familyTrip || intake.trip.purpose === 'beach' || intake.trip.purpose === 'roadtrip') {
    recommendations.push('smart_protection');
  }

  if (intake.driver.hasTrafficViolations || pickupAtNight) {
    recommendations.push('elevated_protection');
  }

  if (intake.group.totalPassengers !== null && intake.group.totalPassengers > 1) {
    recommendations.push('multi_driver_cover');
  }

  if (unsureSentiment || intake.preferences.priorities?.includes('safety')) {
    recommendations.push('reassurance_bundle');
  }

  if (recommendations.length === 0 || lowBudget) {
    recommendations.push('no_frills');
  }

  return recommendations;
}

export function recommendAddons(intake, scores) {
  const addons = new Set();
  const luggageVolume = (intake.luggage.largeSuitcases || 0) + (intake.luggage.smallBags || 0);
  const passengers = intake.group.totalPassengers || 0;

  if (intake.group.hasKids) {
    addons.add('child_seat');
    addons.add('cleaning_package');
    addons.add('backseat_organizer');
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
    addons.add('navigation');
  }

  if (intake.trip.purpose === 'roadtrip' || intake.group.relationshipType === 'friends') {
    addons.add('premium_audio');
    addons.add('phone_charger');
    addons.add('unlimited_km');
    addons.add('lane_assist');
  }

  if (intake.context.pickupTimeOfDay === 'morning') {
    addons.add('snacks_and_water');
  }

  if (passengers >= 5) {
    addons.add('extra_insurance_family');
  }

  if (intake.trip.destinationType === 'city') {
    addons.add('parking_assist');
    addons.add('compact_upgrade');
  }

  if (luggageVolume >= 3) {
    addons.add('roof_box');
  }

  if (intake.preferences.priorities?.includes('eco')) {
    addons.add('ev_charging');
  }

  if (intake.context.weatherCondition === 'rain') {
    addons.add('visibility_pack');
  }

  if (intake.context.weatherCondition === 'windy') {
    addons.add('stability_assist');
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

  if (intake.driver.yearsOfLicense !== null && intake.driver.yearsOfLicense < 2) {
    explanations.push('Newer drivers typically benefit from Smart or All-Inclusive protection for peace of mind.');
  }

  if (intake.driver.hasTrafficViolations) {
    explanations.push('Prior traffic violations increase risk, so we suggest a higher protection tier and clear risk explanations.');
  }

  if (intake.driver.age !== null && intake.driver.age >= 70) {
    explanations.push('Elderly drivers are matched with higher-seating SUVs and safer trims for easier entry and visibility.');
  }

  if (intake.group.relationshipType === 'mixed' || intake.group.relationshipType === 'coworkers') {
    explanations.push('Travelling with unrelated drivers? Multi-driver insurance boosts the trust factor.');
  }

  if ((intake.group.totalPassengers || 0) > 2) {
    explanations.push('Adding multiple drivers or passengers increases exposure, so we strengthen the insurance suggestion.');
  }

  if (intake.context.pickupTimeOfDay === 'night') {
    explanations.push('Night-time or low-visibility pickups trigger stronger protection and visibility-focused add-ons.');
  }

  if (intake.preferences.priorities?.includes('safety')) {
    explanations.push('Because you value safety, we prioritize safer trims, lane assist, and comprehensive coverages.');
  }

  if (intake.group.relationshipType === 'family' || intake.group.hasKids) {
    explanations.push('Families often choose SUVs or vans with child seats, cleaning kits, and interior protection.');
  }

  if (intake.trip.destinationType === 'mountain' || intake.trip.purpose === 'ski') {
    explanations.push('Mountain or ski trips call for AWD vehicles, winter tires, snow chains, and All-Inclusive protection.');
  }

  if (intake.trip.destinationType === 'coast' || intake.trip.purpose === 'beach') {
    explanations.push('Beach destinations pair well with interior protection and cleaning packages to handle sand.');
  }

  if (intake.trip.destinationType === 'city') {
    explanations.push('City driving favors compact cars with parking assist and navigation to simplify tight streets.');
  }

  if (intake.trip.purpose === 'roadtrip') {
    explanations.push('Long road trips unlock unlimited kilometers, lane assist, and premium sound for comfort.');
  }

  if (intake.context.weatherCondition === 'rain') {
    explanations.push('Rainy conditions increase risk—consider lane assist, visibility features, and added protection.');
  }

  if (intake.context.weatherCondition === 'heatwave') {
    explanations.push('Heatwaves call for vehicles with strong AC, panoramic roofs, or ventilated seats.');
  }

  if (intake.context.weatherCondition === 'windy') {
    explanations.push('Windy conditions are safer with heavier vehicles and stability-oriented features.');
  }

  if (intake.preferences.priorities?.includes('fun')) {
    explanations.push('Since you like fun drives, we surface performance trims with premium audio and sporty dynamics.');
  }

  if (intake.preferences.budgetLevel === 'low') {
    explanations.push('Budget-conscious renters still get essential protections while keeping upsells minimal.');
  }

  explanations.push('People like you also chose upgraded protection and add-ons—social proof that boosts confidence.');

  return explanations;
}
