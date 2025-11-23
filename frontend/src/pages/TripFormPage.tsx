import { ReactNode, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitTripForm } from '../api/backendApi';
import { TripFormData } from '../types/trip';

const defaultForm: TripFormData = {
  driverYearsLicensed: 5,
  hasTrafficViolations: false,
  driverAge: 32,
  secondDriver: false,
  unrelatedDriversTogether: false,
  numberOfDrivers: 1,
  passengers: 2,
  hasChildren: false,
  hasElderlyPassengers: false,
  groupType: 'solo',
  luggageCount: 1,
  hasStroller: false,
  hasSportsEquipment: false,
  destinationType: 'city',
  tripPurpose: 'holiday',
  expectedWeather: 'sunny',
  pickupTimeOfDay: 'day',
  tripDurationDays: 4,
  sentiment: 'neutral',
  budgetStyle: 'balanced',
  personality: 'normal',
};

function InputRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-2">{children}</div>;
}

export default function TripFormPage() {
  const [form, setForm] = useState<TripFormData>(defaultForm);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const steps = useMemo(
    () => [
      {
        title: 'Driver profile',
        description: 'We tailor protection to your driving background and pickup context.',
        content: (
          <>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Driver age</span>
                <input
                  type="number"
                  value={form.driverAge}
                  min={18}
                  onChange={(e) => setForm({ ...form, driverAge: Number(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span>Years licensed</span>
                <input
                  type="number"
                  value={form.driverYearsLicensed}
                  min={0}
                  onChange={(e) => setForm({ ...form, driverYearsLicensed: Number(e.target.value) })}
                />
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Traffic violations?</span>
                <select
                  value={form.hasTrafficViolations ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, hasTrafficViolations: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Pickup time</span>
                <select
                  value={form.pickupTimeOfDay}
                  onChange={(e) => setForm({ ...form, pickupTimeOfDay: e.target.value as TripFormData['pickupTimeOfDay'] })}
                >
                  <option value="day">Daytime</option>
                  <option value="night">Night</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>How many drivers?</span>
                <input
                  type="number"
                  min={1}
                  value={form.numberOfDrivers}
                  onChange={(e) => setForm({ ...form, numberOfDrivers: Number(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span>Add a second driver?</span>
                <select
                  value={form.secondDriver ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, secondDriver: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
            </InputRow>
            <label className="flex flex-col gap-2">
              <span>Are drivers unrelated friends traveling together?</span>
              <select
                value={form.unrelatedDriversTogether ? 'yes' : 'no'}
                onChange={(e) => setForm({ ...form, unrelatedDriversTogether: e.target.value === 'yes' })}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </label>
          </>
        ),
      },
      {
        title: 'Passengers, luggage & vibe',
        description: 'We balance comfort, space, and safety for your crew.',
        content: (
          <>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Passengers</span>
                <input
                  type="number"
                  value={form.passengers}
                  min={1}
                  onChange={(e) => setForm({ ...form, passengers: Number(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span>Group type</span>
                <select
                  value={form.groupType}
                  onChange={(e) => setForm({ ...form, groupType: e.target.value as TripFormData['groupType'] })}
                >
                  <option value="solo">Solo</option>
                  <option value="family">Family</option>
                  <option value="young-friends">Young friends</option>
                  <option value="business">Business</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Children traveling?</span>
                <select
                  value={form.hasChildren ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, hasChildren: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Elderly passengers?</span>
                <select
                  value={form.hasElderlyPassengers ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, hasElderlyPassengers: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Luggage count</span>
                <input
                  type="number"
                  value={form.luggageCount}
                  min={0}
                  onChange={(e) => setForm({ ...form, luggageCount: Number(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span>Sports equipment?</span>
                <select
                  value={form.hasSportsEquipment ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, hasSportsEquipment: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Traveling with stroller?</span>
                <select
                  value={form.hasStroller ? 'yes' : 'no'}
                  onChange={(e) => setForm({ ...form, hasStroller: e.target.value === 'yes' })}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Trip duration (days)</span>
                <input
                  type="number"
                  min={1}
                  value={form.tripDurationDays}
                  onChange={(e) => setForm({ ...form, tripDurationDays: Number(e.target.value) })}
                />
              </label>
            </InputRow>
          </>
        ),
      },
      {
        title: 'Destination & personality',
        description: 'We personalize cars, protections, and add-ons to your vibe.',
        content: (
          <>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Destination type</span>
                <select
                  value={form.destinationType}
                  onChange={(e) =>
                    setForm({ ...form, destinationType: e.target.value as TripFormData['destinationType'] })
                  }
                >
                  <option value="city">City</option>
                  <option value="beach">Beach</option>
                  <option value="mountains">Mountains</option>
                  <option value="roadtrip">Long roadtrip</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Trip purpose</span>
                <select
                  value={form.tripPurpose}
                  onChange={(e) => setForm({ ...form, tripPurpose: e.target.value as TripFormData['tripPurpose'] })}
                >
                  <option value="holiday">Holiday</option>
                  <option value="business">Business</option>
                  <option value="visit-family">Visit family</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>Expected weather</span>
                <select
                  value={form.expectedWeather}
                  onChange={(e) => setForm({ ...form, expectedWeather: e.target.value as TripFormData['expectedWeather'] })}
                >
                  <option value="sunny">Sunny</option>
                  <option value="rain">Rain</option>
                  <option value="snow">Snow / ice</option>
                  <option value="heatwave">Heatwave</option>
                  <option value="windy">Windy</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Budget style</span>
                <select
                  value={form.budgetStyle}
                  onChange={(e) => setForm({ ...form, budgetStyle: e.target.value as TripFormData['budgetStyle'] })}
                >
                  <option value="cheap">Cheaper / practical</option>
                  <option value="balanced">Balanced</option>
                  <option value="premium">Premium</option>
                </select>
              </label>
            </InputRow>
            <InputRow>
              <label className="flex flex-col gap-2">
                <span>How do you feel?</span>
                <select
                  value={form.sentiment}
                  onChange={(e) => setForm({ ...form, sentiment: e.target.value as TripFormData['sentiment'] })}
                >
                  <option value="neutral">Neutral</option>
                  <option value="excited">Excited</option>
                  <option value="unsure">Unsure</option>
                  <option value="worried">Worried</option>
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span>Personality</span>
                <select
                  value={form.personality}
                  onChange={(e) => setForm({ ...form, personality: e.target.value as TripFormData['personality'] })}
                >
                  <option value="normal">Neutral</option>
                  <option value="fun">Fun / adventurous</option>
                  <option value="safe">Safety-first</option>
                </select>
              </label>
            </InputRow>
          </>
        ),
      },
    ],
    [form],
  );

  const handleNext = async () => {
    if (step < steps.length - 1) {
      setStep((prev) => prev + 1);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await submitTripForm(form);
      navigate('/recommendations', { state: { formData: form, initialData: response } });
    } catch (err: any) {
      setError(err?.message || 'Unable to fetch recommendations');
    } finally {
      setSubmitting(false);
    }
  };

  const progress = Math.round(((step + 1) / steps.length) * 100);

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <p className="eyebrow">SIXT smart funnel</p>
      <h1 style={{ margin: '0 0 8px 0' }}>Tell us about your trip</h1>
      <p className="muted" style={{ marginBottom: '24px' }}>
        We use destination, weather, and passenger intelligence to pre-select the best car, protections, and add-ons for you.
      </p>

      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <p className="eyebrow">Step {step + 1} / {steps.length}</p>
            <h2 style={{ margin: 0 }}>{steps[step].title}</h2>
            <p className="muted">{steps[step].description}</p>
          </div>
          <div style={{ minWidth: 200 }}>
            <div style={{ height: 8, background: '#222', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #ff5f00, #ff8a2f)', height: '100%' }} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">{steps[step].content}</div>

        {error && (
          <p className="muted" style={{ color: '#ff8a8a', marginTop: 12 }}>
            {error}
          </p>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          <button
            type="button"
            className="ghost"
            onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
            disabled={step === 0}
          >
            Back
          </button>
          <button type="button" onClick={handleNext} disabled={submitting}>
            {submitting ? 'Building recommendations…' : step === steps.length - 1 ? 'See recommendations' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
