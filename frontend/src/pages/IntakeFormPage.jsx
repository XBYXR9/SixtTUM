import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postAiHints, getSixtVehicles } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import './IntakeFormPage.css';

const relationshipOptions = ['solo', 'family', 'friends', 'coworkers', 'mixed'];
const purposeOptions = ['beach', 'ski', 'city', 'business', 'roadtrip', 'other'];
const destinationOptions = ['city', 'mountain', 'coast', 'rural'];
const budgetLevels = ['low', 'medium', 'high'];
const priorities = ['comfort', 'safety', 'fun', 'eco', 'cheap'];
const weatherOptions = ['clear', 'rain', 'snow', 'heatwave', 'windy', 'mixed'];

const parseNumber = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const computeTimeOfDay = (dateTimeString) => {
  if (!dateTimeString) return null;
  const hour = new Date(dateTimeString).getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
};

export default function IntakeFormPage() {
  const navigate = useNavigate();
  const {
    setRecommendationResult,
    setSelectedVehicle,
    setSelectedProtection,
    setIntake,
    setSmartGuardTips,
    resetBooking,
    setCompletedBooking,
  } = useBooking();
  const [form, setForm] = useState({
    age: '',
    yearsOfLicense: '',
    hasTrafficViolations: false,
    totalPassengers: '',
    hasKids: false,
    hasElderly: false,
    relationshipType: '',
    purpose: '',
    destinationType: '',
    pickupDateTime: '',
    dropoffDateTime: '',
    largeSuitcases: '',
    smallBags: '',
    hasStrollerOrSportsGear: false,
    budgetLevel: '',
    priorities: [],
    weatherCondition: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tips, setTips] = useState('');

  useEffect(() => {
    // Only reset when component first mounts
    resetBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const intakePreview = useMemo(() => {
    const pickupTimeOfDay = computeTimeOfDay(form.pickupDateTime);
    const dropoffTimeOfDay = computeTimeOfDay(form.dropoffDateTime);
    return {
      driver: {
        age: parseNumber(form.age),
        yearsOfLicense: parseNumber(form.yearsOfLicense),
        hasTrafficViolations: Boolean(form.hasTrafficViolations),
      },
      group: {
        totalPassengers: parseNumber(form.totalPassengers),
        hasKids: Boolean(form.hasKids),
        hasElderly: Boolean(form.hasElderly),
        relationshipType: form.relationshipType || null,
      },
      trip: {
        purpose: form.purpose || null,
        destinationType: form.destinationType || null,
        pickupDateTime: form.pickupDateTime || null,
        dropoffDateTime: form.dropoffDateTime || null,
      },
      luggage: {
        largeSuitcases: parseNumber(form.largeSuitcases),
        smallBags: parseNumber(form.smallBags),
        hasStrollerOrSportsGear: Boolean(form.hasStrollerOrSportsGear),
      },
      preferences: {
        budgetLevel: form.budgetLevel || null,
        priorities: form.priorities,
      },
      context: {
        pickupTimeOfDay,
        dropoffTimeOfDay,
        weatherCondition: form.weatherCondition || null,
      },
    };
  }, [form]);

  const handleChange = (field) => (event) => {
    const target = event.target;
    const value = target.type === 'checkbox' ? target.checked : target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePriorityToggle = (value) => {
    setForm((prev) => {
      const exists = prev.priorities.includes(value);
      const next = exists ? prev.priorities.filter((p) => p !== value) : [...prev.priorities, value];
      return { ...prev, priorities: next };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setTips('');

    try {
      const recommendationResult = await getSixtVehicles(intakePreview);
      let smartGuardTips = '';

      try {
        smartGuardTips = await postAiHints(intakePreview, recommendationResult);
      } catch (hintError) {
        console.warn('Unable to load SmartGuard hints', hintError);
      }

      setTips(smartGuardTips);
      setIntake(intakePreview);
      setSmartGuardTips(smartGuardTips);
      setRecommendationResult(recommendationResult);
      setSelectedVehicle(null);
      setSelectedProtection(null);
      setCompletedBooking(null);
      const targetBookingId = recommendationResult?.bookingId || recommendationResult?.booking?.id;
      if (targetBookingId) {
        navigate(`/booking/${targetBookingId}/vehicles`);
      } else {
        navigate('/cars');
      }
    } catch (requestError) {
      setError(requestError.message || 'Something went wrong while submitting the form.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="intake-layout">
      <div className="intake-card">
        <p className="eyebrow">SmartGuard intake</p>
        <h2>Plan your trip</h2>
        <p className="muted">Tell us a bit about you and your trip so we can recommend the best car and protection.</p>

        <form className="intake-form" onSubmit={handleSubmit}>
          <section>
            <div className="section-header">
              <h3>Driver</h3>
              <p className="muted">Information about the primary driver.</p>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Age</span>
                <input
                  type="number"
                  value={form.age}
                  min="16"
                  onChange={handleChange('age')}
                  placeholder="e.g. 34"
                  required
                />
              </label>
              <label className="field">
                <span>Years with driving license *</span>
                <input
                  type="number"
                  value={form.yearsOfLicense}
                  min="0"
                  onChange={handleChange('yearsOfLicense')}
                  required
                  placeholder="e.g. 8"
                />
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={form.hasTrafficViolations}
                  onChange={handleChange('hasTrafficViolations')}
                />
                <span>Has traffic violations?</span>
              </label>
            </div>
          </section>

          <section>
            <div className="section-header">
              <h3>Group</h3>
              <p className="muted">Who is travelling with you?</p>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Total passengers *</span>
                <input
                  type="number"
                  min="1"
                  value={form.totalPassengers}
                  onChange={handleChange('totalPassengers')}
                  required
                  placeholder="e.g. 4"
                />
              </label>
              <label className="checkbox-field">
                <input type="checkbox" checked={form.hasKids} onChange={handleChange('hasKids')} />
                <span>Has kids?</span>
              </label>
              <label className="checkbox-field">
                <input type="checkbox" checked={form.hasElderly} onChange={handleChange('hasElderly')} />
                <span>Has elderly passengers?</span>
              </label>
              <label className="field">
                <span>Relationship type</span>
                <select value={form.relationshipType} onChange={handleChange('relationshipType')} required>
                  <option value="">Select relationship</option>
                  {relationshipOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section>
            <div className="section-header">
              <h3>Trip</h3>
              <p className="muted">Where and why you are traveling.</p>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Purpose *</span>
                <select value={form.purpose} onChange={handleChange('purpose')} required>
                  <option value="">Select purpose</option>
                  {purposeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Destination type *</span>
                <select value={form.destinationType} onChange={handleChange('destinationType')} required>
                  <option value="">Select destination</option>
                  {destinationOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Pickup date & time</span>
                <input
                  type="datetime-local"
                  value={form.pickupDateTime}
                  onChange={handleChange('pickupDateTime')}
                  required
                />
              </label>
              <label className="field">
                <span>Drop-off date & time</span>
                <input
                  type="datetime-local"
                  value={form.dropoffDateTime}
                  onChange={handleChange('dropoffDateTime')}
                  required
                />
              </label>
            </div>
          </section>

          <section>
            <div className="section-header">
              <h3>Luggage</h3>
              <p className="muted">How much space do you need?</p>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>Large suitcases</span>
                <input
                  type="number"
                  min="0"
                  value={form.largeSuitcases}
                  onChange={handleChange('largeSuitcases')}
                  placeholder="e.g. 2"
                  required
                />
              </label>
              <label className="field">
                <span>Small bags</span>
                <input
                  type="number"
                  min="0"
                  value={form.smallBags}
                  onChange={handleChange('smallBags')}
                  placeholder="e.g. 3"
                  required
                />
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={form.hasStrollerOrSportsGear}
                  onChange={handleChange('hasStrollerOrSportsGear')}
                />
                <span>Stroller / sports gear?</span>
              </label>
            </div>
          </section>

          <section>
            <div className="section-header">
              <h3>Preferences</h3>
              <p className="muted">What matters most for this rental?</p>
            </div>
            <div className="field-grid">
              <div className="field radios">
                <span>Budget level *</span>
                <div className="inline-options">
                  {budgetLevels.map((level) => (
                    <label key={level} className="inline-option">
                      <input
                        type="radio"
                        name="budgetLevel"
                        value={level}
                        checked={form.budgetLevel === level}
                        onChange={handleChange('budgetLevel')}
                        required
                      />
                      <span className="option-label">{level}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="field">
                <span>Priorities</span>
                <div className="inline-options wrap">
                  {priorities.map((priority) => (
                    <label key={priority} className="inline-option">
                      <input
                        type="checkbox"
                        checked={form.priorities.includes(priority)}
                        onChange={() => handlePriorityToggle(priority)}
                      />
                      <span className="option-label">{priority}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="field">
                <span>Weather condition</span>
                <select value={form.weatherCondition} onChange={handleChange('weatherCondition')} required>
                  <option value="">Select weather</option>
                  {weatherOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Finding the best cars for your trip...' : 'See recommendations'}
            </button>
          </div>
        </form>
      </div>

      <div className="summary-panel">
        <div className="card">
          <h3>Trip summary</h3>
          <dl className="summary-grid">
            <div>
              <dt>Passengers</dt>
              <dd>{intakePreview.group.totalPassengers ?? '—'}</dd>
            </div>
            <div>
              <dt>Purpose</dt>
              <dd>{intakePreview.trip.purpose || '—'}</dd>
            </div>
            <div>
              <dt>Destination</dt>
              <dd>{intakePreview.trip.destinationType || '—'}</dd>
            </div>
            <div>
              <dt>Pickup</dt>
              <dd>{intakePreview.trip.pickupDateTime || '—'}</dd>
            </div>
            <div>
              <dt>Drop-off</dt>
              <dd>{intakePreview.trip.dropoffDateTime || '—'}</dd>
            </div>
            <div>
              <dt>Time of day</dt>
              <dd>{intakePreview.context.pickupTimeOfDay || '—'}</dd>
            </div>
            <div>
              <dt>Return time of day</dt>
              <dd>{intakePreview.context.dropoffTimeOfDay || '—'}</dd>
            </div>
            <div>
              <dt>Budget</dt>
              <dd>{intakePreview.preferences.budgetLevel || '—'}</dd>
            </div>
            <div>
              <dt>Priorities</dt>
              <dd>{intakePreview.preferences.priorities.length ? intakePreview.preferences.priorities.join(', ') : '—'}</dd>
            </div>
          </dl>
        </div>

        {tips && (
          <div className="card tips">
            <p className="eyebrow">SmartGuard Tips</p>
            <p>{tips}</p>
          </div>
        )}
      </div>
    </div>
  );
}
