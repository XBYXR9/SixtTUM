import { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { postAiHints, getSixtVehicles } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import './IntakeFormPage.css';

const relationshipOptions = [
  { value: 'solo', label: 'Solo', icon: '🚗' },
  { value: 'family', label: 'Family', icon: '👨‍👩‍👧‍👦' },
  { value: 'friends', label: 'Friends', icon: '👥' },
  { value: 'coworkers', label: 'Coworkers', icon: '💼' },
  { value: 'mixed', label: 'Mixed', icon: '🎭' },
];

const purposeOptions = [
  { value: 'beach', label: 'Beach', icon: '🏖️' },
  { value: 'ski', label: 'Ski', icon: '⛷️' },
  { value: 'city', label: 'City', icon: '🏙️' },
  { value: 'business', label: 'Business', icon: '💼' },
  { value: 'roadtrip', label: 'Road Trip', icon: '🛣️' },
  { value: 'other', label: 'Other', icon: '🌟' },
];

const destinationOptions = [
  { value: 'city', label: 'City', icon: '🏙️' },
  { value: 'mountain', label: 'Mountain', icon: '⛰️' },
  { value: 'coast', label: 'Coast', icon: '🌊' },
  { value: 'rural', label: 'Rural', icon: '🌾' },
];

const budgetLevels = [
  { value: 'low', label: 'Budget-Friendly', icon: '💰' },
  { value: 'medium', label: 'Balanced', icon: '💵' },
  { value: 'high', label: 'Premium', icon: '💎' },
];

const priorities = [
  { value: 'comfort', label: 'Comfort', icon: '🛋️' },
  { value: 'safety', label: 'Safety', icon: '🛡️' },
  { value: 'fun', label: 'Fun', icon: '🎉' },
  { value: 'eco', label: 'Eco-Friendly', icon: '🌱' },
  { value: 'cheap', label: 'Affordable', icon: '💸' },
];

const weatherOptions = [
  { value: 'clear', label: 'Clear', icon: '☀️' },
  { value: 'rain', label: 'Rain', icon: '🌧️' },
  { value: 'snow', label: 'Snow', icon: '❄️' },
  { value: 'heatwave', label: 'Heatwave', icon: '🔥' },
  { value: 'windy', label: 'Windy', icon: '💨' },
  { value: 'mixed', label: 'Mixed', icon: '🌤️' },
];

const sections = [
  { id: 'driver', title: 'Driver Info', icon: '👤', color: '#4A90E2' },
  { id: 'group', title: 'Travel Group', icon: '👥', color: '#50C878' },
  { id: 'trip', title: 'Trip Details', icon: '🗺️', color: '#FF6B6B' },
  { id: 'luggage', title: 'Luggage', icon: '🧳', color: '#FFA500' },
  { id: 'preferences', title: 'Preferences', icon: '⭐', color: '#9B59B6' },
];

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
  const location = useLocation();
  const [isEntering, setIsEntering] = useState(true);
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
  const formRef = useRef(null);
  const headerProgressRef = useRef(null);

  useEffect(() => {
    resetBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsEntering(false), 50);
    return () => clearTimeout(timer);
  }, []);

  // Dynamic filtering of options based on form state
  const filteredRelationshipOptions = useMemo(() => {
    const totalPassengers = parseNumber(form.totalPassengers);
    if (totalPassengers && totalPassengers > 1) {
      return relationshipOptions.filter(opt => opt.value !== 'solo');
    }
    return relationshipOptions;
  }, [form.totalPassengers]);

  // Auto-clear relationshipType if it becomes invalid
  useEffect(() => {
    const totalPassengers = parseNumber(form.totalPassengers);
    if (totalPassengers && totalPassengers > 1 && form.relationshipType === 'solo') {
      setForm(prev => ({ ...prev, relationshipType: '' }));
    }
  }, [form.totalPassengers, form.relationshipType]);

  // Filter purpose options based on destination (e.g., ski makes sense with mountain)
  const filteredPurposeOptions = useMemo(() => {
    if (form.destinationType === 'mountain') {
      return purposeOptions; // All purposes make sense
    }
    if (form.destinationType === 'coast') {
      return purposeOptions.filter(opt => opt.value !== 'ski'); // Ski doesn't make sense for coast
    }
    if (form.destinationType === 'city') {
      return purposeOptions.filter(opt => opt.value !== 'ski' && opt.value !== 'beach'); // City trips
    }
    return purposeOptions;
  }, [form.destinationType]);

  // Auto-adjust destination based on purpose
  useEffect(() => {
    if (form.purpose === 'ski' && form.destinationType !== 'mountain') {
      setForm(prev => ({ ...prev, destinationType: 'mountain' }));
    }
    if (form.purpose === 'beach' && form.destinationType !== 'coast') {
      setForm(prev => ({ ...prev, destinationType: 'coast' }));
    }
  }, [form.purpose, form.destinationType]);

  // Filter weather options based on destination
  const filteredWeatherOptions = useMemo(() => {
    if (form.destinationType === 'mountain') {
      return weatherOptions; // All weather types possible
    }
    if (form.destinationType === 'coast') {
      return weatherOptions.filter(opt => opt.value !== 'snow'); // Less likely snow at coast
    }
    return weatherOptions;
  }, [form.destinationType]);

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

  // Calculate form completion progress
  const formProgress = useMemo(() => {
    const requiredFields = [
      form.age,
      form.yearsOfLicense,
      form.totalPassengers,
      form.relationshipType,
      form.purpose,
      form.destinationType,
      form.pickupDateTime,
      form.dropoffDateTime,
      form.largeSuitcases,
      form.smallBags,
      form.budgetLevel,
      form.weatherCondition,
    ];
    const filled = requiredFields.filter((field) => field !== '' && field !== null).length;
    return Math.round((filled / requiredFields.length) * 100);
  }, [form]);

  return (
    <div className={`intake-layout ${isEntering ? 'entering' : ''}`} ref={formRef}>
      <div className="intake-card">
        <div className="form-header" ref={headerProgressRef}>
          <p className="eyebrow">SmartGuard intake</p>
          <h2>Plan your perfect trip </h2>
          <p className="muted">Tell us about your journey and we'll find the perfect car for you!</p>
          
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${formProgress}%` }}
              ></div>
            </div>
            <span className="progress-text">{formProgress}% complete</span>
          </div>
        </div>

        <form className="intake-form" onSubmit={handleSubmit}>
          <section className="form-section" data-section="driver">
            <div className="section-header">
              <div className="section-icon" style={{ backgroundColor: sections[0].color + '20', color: sections[0].color }}>
                {sections[0].icon}
              </div>
              <div>
                <h3>{sections[0].title}</h3>
                <p className="muted">Tell us about yourself</p>
              </div>
            </div>
            <div className="field-grid">
              <label className="field modern-field">
                <span className="field-label">Your Age</span>
                <input
                  type="number"
                  value={form.age}
                  min="16"
                  onChange={handleChange('age')}
                  placeholder="e.g. 34"
                  required
                  className="modern-input"
                />
              </label>
              <label className="field modern-field">
                <span className="field-label">Years with License *</span>
                <input
                  type="number"
                  value={form.yearsOfLicense}
                  min="0"
                  onChange={handleChange('yearsOfLicense')}
                  required
                  placeholder="e.g. 8"
                  className="modern-input"
                />
              </label>
              <label className="checkbox-field modern-checkbox">
                <input
                  type="checkbox"
                  checked={form.hasTrafficViolations}
                  onChange={handleChange('hasTrafficViolations')}
                />
                <span>Any traffic violations? </span>
              </label>
            </div>
          </section>

          <section className="form-section" data-section="group">
            <div className="section-header">
              <div className="section-icon" style={{ backgroundColor: sections[1].color + '20', color: sections[1].color }}>
                {sections[1].icon}
              </div>
              <div>
                <h3>{sections[1].title}</h3>
                <p className="muted">Who's joining you?</p>
              </div>
            </div>
            <div className="field-grid">
              <label className="field modern-field">
                <span className="field-label">Total Passengers *</span>
                <input
                  type="number"
                  min="1"
                  value={form.totalPassengers}
                  onChange={handleChange('totalPassengers')}
                  required
                  placeholder="e.g. 4"
                  className="modern-input"
                />
              </label>
              <label className="checkbox-field modern-checkbox">
                <input type="checkbox" checked={form.hasKids} onChange={handleChange('hasKids')} />
                <span>Traveling with kids? </span>
              </label>
              <label className="checkbox-field modern-checkbox">
                <input type="checkbox" checked={form.hasElderly} onChange={handleChange('hasElderly')} />
                <span>Elderly passengers? </span>
              </label>
              <div className="field modern-field">
                <span className="field-label">Traveling with...</span>
                <div className="option-buttons">
                  {filteredRelationshipOptions.map((option) => (
                    <label 
                      key={option.value} 
                      className="option-button transition-option"
                    >
                      <input
                        type="radio"
                        name="relationshipType"
                        value={option.value}
                        checked={form.relationshipType === option.value}
                        onChange={handleChange('relationshipType')}
                        required
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{option.icon}</span>
                        <span className="option-text">{option.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="form-section" data-section="trip">
            <div className="section-header">
              <div className="section-icon" style={{ backgroundColor: sections[2].color + '20', color: sections[2].color }}>
                {sections[2].icon}
              </div>
              <div>
                <h3>{sections[2].title}</h3>
                <p className="muted">Where are you going and why?</p>
              </div>
            </div>
            <div className="field-grid">
              <div className="field modern-field">
                <span className="field-label">Trip Purpose *</span>
                <div className="option-buttons">
                  {filteredPurposeOptions.map((option) => (
                    <label 
                      key={option.value} 
                      className="option-button transition-option"
                    >
                      <input
                        type="radio"
                        name="purpose"
                        value={option.value}
                        checked={form.purpose === option.value}
                        onChange={handleChange('purpose')}
                        required
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{option.icon}</span>
                        <span className="option-text">{option.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="field modern-field">
                <span className="field-label">Destination Type *</span>
                <div className="option-buttons">
                  {destinationOptions.map((option) => (
                    <label 
                      key={option.value} 
                      className="option-button transition-option"
                    >
                      <input
                        type="radio"
                        name="destinationType"
                        value={option.value}
                        checked={form.destinationType === option.value}
                        onChange={handleChange('destinationType')}
                        required
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{option.icon}</span>
                        <span className="option-text">{option.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="field modern-field">
                <span className="field-label">Pickup Date & Time 📅</span>
                <input
                  type="datetime-local"
                  value={form.pickupDateTime}
                  onChange={handleChange('pickupDateTime')}
                  required
                  className="modern-input"
                />
              </label>
              <label className="field modern-field">
                <span className="field-label">Drop-off Date & Time 📅</span>
                <input
                  type="datetime-local"
                  value={form.dropoffDateTime}
                  onChange={handleChange('dropoffDateTime')}
                  required
                  className="modern-input"
                />
              </label>
            </div>
          </section>

          <section className="form-section" data-section="luggage">
            <div className="section-header">
              <div className="section-icon" style={{ backgroundColor: sections[3].color + '20', color: sections[3].color }}>
                {sections[3].icon}
              </div>
              <div>
                <h3>{sections[3].title}</h3>
                <p className="muted">How much space do you need?</p>
              </div>
            </div>
            <div className="field-grid">
              <label className="field modern-field">
                <span className="field-label">Large Suitcases 🧳</span>
                <input
                  type="number"
                  min="0"
                  value={form.largeSuitcases}
                  onChange={handleChange('largeSuitcases')}
                  placeholder="e.g. 2"
                  required
                  className="modern-input"
                />
              </label>
              <label className="field modern-field">
                <span className="field-label">Small Bags 🎒</span>
                <input
                  type="number"
                  min="0"
                  value={form.smallBags}
                  onChange={handleChange('smallBags')}
                  placeholder="e.g. 3"
                  required
                  className="modern-input"
                />
              </label>
              <label className="checkbox-field modern-checkbox">
                <input
                  type="checkbox"
                  checked={form.hasStrollerOrSportsGear}
                  onChange={handleChange('hasStrollerOrSportsGear')}
                />
                <span>Stroller or sports gear? 🏃‍♂️</span>
              </label>
            </div>
          </section>

          <section className="form-section" data-section="preferences">
            <div className="section-header">
              <div className="section-icon" style={{ backgroundColor: sections[4].color + '20', color: sections[4].color }}>
                {sections[4].icon}
              </div>
              <div>
                <h3>{sections[4].title}</h3>
                <p className="muted">What matters most to you?</p>
              </div>
            </div>
            <div className="field-grid">
              <div className="field modern-field">
                <span className="field-label">Budget Level *</span>
                <div className="option-buttons">
                  {budgetLevels.map((level) => (
                    <label key={level.value} className="option-button transition-option">
                      <input
                        type="radio"
                        name="budgetLevel"
                        value={level.value}
                        checked={form.budgetLevel === level.value}
                        onChange={handleChange('budgetLevel')}
                        required
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{level.icon}</span>
                        <span className="option-text">{level.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="field modern-field">
                <span className="field-label">Priorities (select all that apply)</span>
                <div className="option-buttons multi-select">
                  {priorities.map((priority) => (
                    <label
                      key={priority.value}
                      className={`option-button transition-option ${form.priorities.includes(priority.value) ? 'selected' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={form.priorities.includes(priority.value)}
                        onChange={() => handlePriorityToggle(priority.value)}
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{priority.icon}</span>
                        <span className="option-text">{priority.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="field modern-field">
                <span className="field-label">Expected Weather *</span>
                <div className="option-buttons">
                  {filteredWeatherOptions.map((option) => (
                    <label 
                      key={option.value} 
                      className="option-button transition-option"
                    >
                      <input
                        type="radio"
                        name="weatherCondition"
                        value={option.value}
                        checked={form.weatherCondition === option.value}
                        onChange={handleChange('weatherCondition')}
                        required
                      />
                      <span className="option-button-content">
                        <span className="option-icon">{option.icon}</span>
                        <span className="option-text">{option.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type="submit" disabled={loading} className="submit-button">
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Finding the best cars for your trip...
                </>
              ) : (
                <>
                  See Recommendations 🚀
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="summary-panel">
        <div className="card summary-card">
          <h3>📋 Trip Summary</h3>
          <dl className="summary-grid">
            <div className="summary-item">
              <dt>Passengers</dt>
              <dd>{intakePreview.group.totalPassengers ?? '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Purpose</dt>
              <dd>{intakePreview.trip.purpose || '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Destination</dt>
              <dd>{intakePreview.trip.destinationType || '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Pickup</dt>
              <dd>{intakePreview.trip.pickupDateTime ? new Date(intakePreview.trip.pickupDateTime).toLocaleString() : '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Drop-off</dt>
              <dd>{intakePreview.trip.dropoffDateTime ? new Date(intakePreview.trip.dropoffDateTime).toLocaleString() : '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Time of day</dt>
              <dd>{intakePreview.context.pickupTimeOfDay || '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Return time</dt>
              <dd>{intakePreview.context.dropoffTimeOfDay || '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Budget</dt>
              <dd>{intakePreview.preferences.budgetLevel || '—'}</dd>
            </div>
            <div className="summary-item">
              <dt>Priorities</dt>
              <dd>{intakePreview.preferences.priorities.length ? intakePreview.preferences.priorities.join(', ') : '—'}</dd>
            </div>
          </dl>
        </div>

        {tips && (
          <div className="card tips">
            <p className="eyebrow">💡 SmartGuard Tips</p>
            <p>{tips}</p>
          </div>
        )}
      </div>
    </div>
  );
}
