import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProtectionOfferings from '../components/protection/ProtectionOfferings';
import { useBooking } from '../context/BookingContext.tsx';

export default function ProtectionSelectionPage() {
  const navigate = useNavigate();
  const params = useParams();
  const { bookingId, setSelectedProtection } = useBooking();

  const resolvedBookingId = useMemo(() => params.bookingId || bookingId || '', [bookingId, params.bookingId]);

  return (
    <div className="card">
      <ProtectionOfferings
        bookingId={resolvedBookingId}
        onBack={() => navigate(`/booking/${resolvedBookingId}/vehicles`)}
        onDone={() => navigate(`/booking/${resolvedBookingId}/addons`)}
        onProtectionSelected={setSelectedProtection}
      />
    </div>
  );
}
