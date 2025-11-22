export const intakeShape = {
  driver: {
    age: null,
    yearsOfLicense: null,
    hasTrafficViolations: null,
  },
  group: {
    totalPassengers: null,
    hasKids: null,
    hasElderly: null,
    relationshipType: null,
  },
  trip: {
    purpose: null,
    destinationType: null,
    pickupDateTime: null,
  },
  luggage: {
    largeSuitcases: null,
    smallBags: null,
    hasStrollerOrSportsGear: null,
  },
  preferences: {
    budgetLevel: null,
    priorities: [],
  },
  context: {
    pickupTimeOfDay: null,
    weatherCondition: null,
  },
};

export function getEmptyIntake() {
  return JSON.parse(JSON.stringify(intakeShape));
}

const isMissingValue = (value) => value === null || value === undefined;

export function getMissingFields(intake) {
  const missing = [];

  const traverse = (templateNode, valueNode, prefix = '') => {
    Object.keys(templateNode).forEach((key) => {
      const path = prefix ? `${prefix}.${key}` : key;
      const templateValue = templateNode[key];
      const currentValue = valueNode?.[key];

      if (Array.isArray(templateValue)) {
        if (!Array.isArray(currentValue) || currentValue.length === 0) {
          missing.push(path);
        }
      } else if (templateValue !== null && typeof templateValue === 'object') {
        traverse(templateValue, currentValue || {}, path);
      } else if (isMissingValue(currentValue)) {
        missing.push(path);
      }
    });
  };

  traverse(intakeShape, intake || {});
  return missing;
}

export function validateIntake(intake) {
  const normalized = getEmptyIntake();
  if (intake?.driver) Object.assign(normalized.driver, intake.driver);
  if (intake?.group) Object.assign(normalized.group, intake.group);
  if (intake?.trip) Object.assign(normalized.trip, intake.trip);
  if (intake?.luggage) Object.assign(normalized.luggage, intake.luggage);
  if (intake?.preferences) Object.assign(normalized.preferences, intake.preferences);
  if (intake?.context) Object.assign(normalized.context, intake.context);
  const errors = [];

  if (isMissingValue(normalized.driver.yearsOfLicense)) {
    errors.push('driver.yearsOfLicense');
  }

  if (isMissingValue(normalized.group.totalPassengers)) {
    errors.push('group.totalPassengers');
  }

  if (!normalized.trip.purpose) {
    errors.push('trip.purpose');
  }

  if (!normalized.trip.destinationType) {
    errors.push('trip.destinationType');
  }

  if (!normalized.preferences.budgetLevel) {
    errors.push('preferences.budgetLevel');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, normalized };
}
