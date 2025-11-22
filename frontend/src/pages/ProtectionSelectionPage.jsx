import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { confirmSmartGuardSelection } from '../api/backendApi.js';
import { useBooking } from '../context/BookingContext.tsx';
import './ProtectionSelectionPage.css';

export default function ProtectionSelectionPage() {
  const navigate = useNavigate();
  const {
    bookingId,
    protectionsOrdered,
    selectedProtection,
    setSelectedProtection,
    selectedVehicle,
    addonsSuggested,
    setCompletedBooking,
  } = useBooking();
  const [activeProtectionId, setActiveProtectionId] = useState(
    selectedProtection?.id || selectedProtection?._id || protectionsOrdered?.[0]?.id || protectionsOrdered?.[0]?._id,
  );
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const protections = protectionsOrdered || [];
  const addons = addonsSuggested || [];

  useEffect(() => {
    if (!activeProtectionId && protections.length) {
      const first = protections[0];
      const firstId = first?.id || first?._id;
      setActiveProtectionId(firstId);
      setSelectedProtection(first);
    }
  }, [activeProtectionId, protections, setSelectedProtection]);

  const currentProtection = useMemo(
    () =>
      protections.find((protection, idx) => (protection?.id || protection?._id || `${idx}`) === activeProtectionId) ||
      selectedProtection,
    [activeProtectionId, protections, selectedProtection],
  );

  if (!protections.length) {
    return (
      <div className="card">
        <h2>No protection options yet</h2>
        <p className="muted">Complete the intake to see SmartGuard protection suggestions.</p>
        <button type="button" onClick={() => navigate('/')}>Start intake</button>
      </div>
    );
  }

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) => {
      const exists = prev.find((item) => (item?.id || item?._id) === (addon?.id || addon?._id));
      if (exists) {
        return prev.filter((item) => (item?.id || item?._id) !== (addon?.id || addon?._id));
      }
      return [...prev, addon];
    });
  };

  const handleConfirm = async () => {
    setError('');

    if (!bookingId) {
      setError('Booking not found. Please restart the flow.');
      return;
    }

    if (!selectedVehicle) {
      setError('Select a vehicle before choosing protections.');
      return;
    }

    if (!currentProtection) {
      setError('Please pick a protection option.');
      return;
    }

    setLoading(true);
    try {
      const protectionId = currentProtection?.id || currentProtection?._id;
      const vehicleId = selectedVehicle?.id || selectedVehicle?._id;
      const addonIds = selectedAddons.map((addon) => addon?.id || addon?._id).filter(Boolean);

      const response = await confirmSmartGuardSelection({ bookingId, vehicleId, protectionId, addonIds });
      setSelectedProtection(currentProtection || null);
      setCompletedBooking(response.booking || response);
      navigate('/summary');
    } catch (confirmError) {
      setError(confirmError.message || 'Unable to confirm selection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Protection options</h2>
      <p className="muted">Choose the coverage that matches your trip. You can also include helpful add-ons.</p>
      {error && <p className="error">{error}</p>}
      <ul className="protections">
        {protections.map((protection, idx) => {
          const protectionId = protection?.id || protection?._id || `${idx}`;
          const isSelected = protectionId === activeProtectionId;
          return (
            <li key={protectionId} className={isSelected ? 'selected' : ''}>
              <label className="protection-row">
                <input
                  type="radio"
                  name="protection"
                  checked={isSelected}
                  onChange={() => {
                    setActiveProtectionId(protectionId);
                    setSelectedProtection(protection);
                  }}
                />
                <div>
                  <strong>{protection?.name || 'Protection'}</strong>
                  <p className="muted">{protection?.description || protection?.tag}</p>
                </div>
              </label>
              {protection?.price && <span className="pill">{protection.price}</span>}
            </li>
          );
        })}
      </ul>

      {addons.length > 0 && (
        <div className="addons-section">
          <h3>Extras</h3>
          <ul className="addons">
            {addons.map((addon, idx) => {
              const addonId = addon?.id || addon?._id || `${idx}`;
              const selected = selectedAddons.some((item) => (item?.id || item?._id || `${idx}`) === addonId);
              return (
                <li key={addonId}>
                  <label>
                    <input type="checkbox" checked={selected} onChange={() => toggleAddon(addon)} />
                    <div>
                      <strong>{addon?.name || 'Add-on'}</strong>
                      <p className="muted">{addon?.description || addon?.tag}</p>
                    </div>
                  </label>
                  {addon?.price && <span className="pill">{addon.price}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="actions">
        <button className="ghost" type="button" onClick={() => navigate('/cars')}>
          Back to cars
        </button>
        <button type="button" onClick={handleConfirm} disabled={loading}>
          {loading ? 'Confirming...' : 'Confirm protection'}
        </button>
      </div>
    </div>
  );
}
