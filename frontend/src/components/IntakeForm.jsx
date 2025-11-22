import { useState } from 'react';
import './IntakeForm.css';

const initialFormState = {
  age: '',
  yearsOfLicense: '',
  hasTrafficViolations: false,
  totalPassengers: 1,
  hasKids: false,
  hasElderly: false,
  relationshipType: 'friends',
  purpose: 'leisure',
  destinationType: 'city',
  pickupDateTime: '',
  dropoffDateTime: '',
  largeSuitcases: 0,
  smallBags: 0,
  hasStrollerOrSportsGear: false,
  budgetLevel: 'standard',
  priorities: [],
  pickupTimeOfDay: 'afternoon',
  weatherCondition: 'clear',
};

const priorityOptions = [
  'safety',
  'comfort',
  'eco',
  'performance',
  'cargo',
];

export default function IntakeForm({ onSubmit, loading }) {
  const [form, setForm] = useState(initialFormState);
  const [errors, setErrors] = useState([]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const togglePriority = (priority) => {
    setForm((prev) => {
      const exists = prev.priorities.includes(priority);
      return {
        ...prev,
        priorities: exists
          ? prev.priorities.filter((p) => p !== priority)
          : [...prev.priorities, priority],
      };
    });
  };

  const validate = () => {
    const missing = [];
    if (!form.age) missing.push('Age');
    if (!form.yearsOfLicense) missing.push('Years of license');
    if (!form.totalPassengers && form.totalPassengers !== 0) missing.push('Passengers');
    if (!form.relationshipType) missing.push('Relationship type');
    if (!form.purpose) missing.push('Trip purpose');
    if (!form.destinationType) missing.push('Destination type');
    if (!form.pickupDateTime) missing.push('Pickup date & time');
    if (!form.dropoffDateTime) missing.push('Drop-off date & time');
    if (form.largeSuitcases === '' || form.largeSuitcases === null) missing.push('Large suitcases');
    if (form.smallBags === '' || form.smallBags === null) missing.push('Small bags');
    if (!form.budgetLevel) missing.push('Budget');
    if (!form.weatherCondition) missing.push('Weather condition');
    setErrors(missing);
    return missing.length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const intakePayload = {
      driver: {
        age: form.age ? Number(form.age) : null,
        yearsOfLicense: Number(form.yearsOfLicense),
        hasTrafficViolations: Boolean(form.hasTrafficViolations),
      },
      group: {
        totalPassengers: Number(form.totalPassengers),
        hasKids: Boolean(form.hasKids),
        hasElderly: Boolean(form.hasElderly),
        relationshipType: form.relationshipType,
      },
      trip: {
        purpose: form.purpose,
        destinationType: form.destinationType,
        pickupDateTime: form.pickupDateTime || null,
        dropoffDateTime: form.dropoffDateTime || null,
      },
      luggage: {
        largeSuitcases: Number(form.largeSuitcases),
        smallBags: Number(form.smallBags),
        hasStrollerOrSportsGear: Boolean(form.hasStrollerOrSportsGear),
      },
      preferences: {
        budgetLevel: form.budgetLevel,
        priorities: form.priorities,
      },
      context: {
        pickupTimeOfDay: form.pickupTimeOfDay,
        weatherCondition: form.weatherCondition,
      },
    };

    if (typeof onSubmit === 'function') {
      onSubmit(intakePayload);
    }
  };

  return (
    <form className="intake-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <div>
          <p className="eyebrow">Start with your trip details</p>
          <h2>SmartGuard intake</h2>
          <p className="muted">
            Provide the essentials and SmartGuard will pre-fill the rest in the background. No chat required.
          </p>
        </div>
        <div className="pill">Gemini runs silently to craft hints</div>
      </div>

      <div className="form-grid">
        <div className="form-card">
          <h3>Driver</h3>
          <label>
            Age
            <input
              type="number"
              min="18"
              value={form.age}
              onChange={(e) => updateField('age', e.target.value)}
              placeholder="28"
              required
            />
          </label>
          <label>
            Years with license<span className="required">*</span>
            <input
              type="number"
              min="0"
              value={form.yearsOfLicense}
              onChange={(e) => updateField('yearsOfLicense', e.target.value)}
              placeholder="5"
              required
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.hasTrafficViolations}
              onChange={(e) => updateField('hasTrafficViolations', e.target.checked)}
            />
            Previous traffic violations
          </label>
        </div>

        <div className="form-card">
          <h3>Travel party</h3>
          <label>
            Total passengers<span className="required">*</span>
            <input
              type="number"
              min="1"
              value={form.totalPassengers}
              onChange={(e) => updateField('totalPassengers', e.target.value)}
              required
            />
          </label>
          <div className="inline-checkboxes">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.hasKids}
                onChange={(e) => updateField('hasKids', e.target.checked)}
              />
              Kids on trip
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.hasElderly}
                onChange={(e) => updateField('hasElderly', e.target.checked)}
              />
              Elderly travelers
            </label>
          </div>
          <label>
            Relationship
            <select
              value={form.relationshipType}
              onChange={(e) => updateField('relationshipType', e.target.value)}
              required
            >
              <option value="friends">Friends</option>
              <option value="family">Family</option>
              <option value="coworkers">Coworkers</option>
            </select>
          </label>
        </div>

        <div className="form-card">
          <h3>Trip</h3>
          <label>
            Purpose<span className="required">*</span>
            <select value={form.purpose} onChange={(e) => updateField('purpose', e.target.value)} required>
              <option value="leisure">Leisure</option>
              <option value="business">Business</option>
              <option value="event">Event</option>
            </select>
          </label>
          <label>
            Destination type<span className="required">*</span>
            <select
              value={form.destinationType}
              onChange={(e) => updateField('destinationType', e.target.value)}
              required
            >
              <option value="city">City</option>
              <option value="highway">Highway</option>
              <option value="mountain">Mountain / snow</option>
              <option value="coastal">Coastal</option>
            </select>
          </label>
          <label>
            Pickup date & time
            <input
              type="datetime-local"
              value={form.pickupDateTime}
              onChange={(e) => updateField('pickupDateTime', e.target.value)}
              required
            />
          </label>
          <label>
            Drop-off date & time
            <input
              type="datetime-local"
              value={form.dropoffDateTime}
              onChange={(e) => updateField('dropoffDateTime', e.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-card">
          <h3>Luggage</h3>
          <div className="double-input">
            <label>
              Large suitcases
              <input
                type="number"
                min="0"
                value={form.largeSuitcases}
                onChange={(e) => updateField('largeSuitcases', e.target.value)}
                required
              />
            </label>
            <label>
              Small bags
              <input
                type="number"
                min="0"
                value={form.smallBags}
                onChange={(e) => updateField('smallBags', e.target.value)}
                required
              />
            </label>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.hasStrollerOrSportsGear}
              onChange={(e) => updateField('hasStrollerOrSportsGear', e.target.checked)}
            />
            Stroller or sports gear
          </label>
        </div>

        <div className="form-card">
          <h3>Preferences</h3>
          <label>
            Budget level<span className="required">*</span>
            <select
              value={form.budgetLevel}
              onChange={(e) => updateField('budgetLevel', e.target.value)}
              required
            >
              <option value="economy">Economy</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </select>
          </label>
          <div className="priority-grid">
            {priorityOptions.map((p) => (
              <button
                key={p}
                type="button"
                className={`pill-btn ${form.priorities.includes(p) ? 'active' : ''}`}
                onClick={() => togglePriority(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="form-card">
          <h3>Context</h3>
          <label>
            Pickup time of day
            <select
              value={form.pickupTimeOfDay}
              onChange={(e) => updateField('pickupTimeOfDay', e.target.value)}
              required
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
          </label>
          <label>
            Weather
            <select
              value={form.weatherCondition}
              onChange={(e) => updateField('weatherCondition', e.target.value)}
              required
            >
              <option value="clear">Clear</option>
              <option value="rain">Rain</option>
              <option value="snow">Snow</option>
              <option value="windy">Windy</option>
            </select>
          </label>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="form-errors">
          Please complete: {errors.join(', ')}
        </div>
      )}

      <div className="form-actions">
        <div>
          <p className="muted small">We keep the SIXT dark mode and brand styling throughout your flow.</p>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Loading recommendations...' : 'See cars and protections'}
        </button>
      </div>
    </form>
  );
}
