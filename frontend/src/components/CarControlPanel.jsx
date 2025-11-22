import { useState } from 'react';
import { blinkCar, lockCar, unlockCar } from '../api/backendApi.js';
import './CarControlPanel.css';

export default function CarControlPanel() {
  const [status, setStatus] = useState('');

  const handleAction = async (action) => {
    try {
      setStatus('Processing...');
      const response = await action();
      if (response?.success === false) {
        throw new Error(response.error || 'Action failed');
      }
      setStatus('Success!');
    } catch (error) {
      setStatus(error.message || 'Action failed');
    }
  };

  return (
    <div className="control-card">
      <h3>Car Control Panel</h3>
      <div className="control-buttons">
        <button onClick={() => handleAction(blinkCar)}>Blink car</button>
        <button onClick={() => handleAction(lockCar)}>Lock car</button>
        <button onClick={() => handleAction(unlockCar)}>Unlock car</button>
      </div>
      {status && <p className="status-text">{status}</p>}
    </div>
  );
}
