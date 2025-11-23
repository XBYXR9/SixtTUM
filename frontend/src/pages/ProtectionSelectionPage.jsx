import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import ProtectionOfferings from '../components/protection/ProtectionOfferings';
import { useBooking } from '../context/BookingContext.tsx';

export default function ProtectionSelectionPage() {
  const navigate = useNavigate();
  const { bookingId, setSelectedProtection } = useBooking();

  const resolvedBookingId = useMemo(() => bookingId || '', [bookingId]);

  return (
    <div className="card">
      <ProtectionOfferings
        bookingId={resolvedBookingId}
        onBack={() => navigate('/cars')}
        onDone={() => navigate('/payment')}
        onProtectionSelected={setSelectedProtection}
      />
    </div>
  );
}
