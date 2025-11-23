import { Navigate, Route, Routes } from 'react-router-dom';
import PageLayout from './components/PageLayout.jsx';
import AuthGate from './components/AuthGate.tsx';
import BookingSummaryPage from './pages/BookingSummaryPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import CarSelectionPage from './pages/CarSelectionPage.jsx';
import IntakeFormPage from './pages/IntakeFormPage.jsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';
import AddonsPage from './pages/AddonsPage.tsx';
import ReviewPage from './pages/ReviewPage.tsx';
import CheckInPage from './pages/CheckInPage.tsx';
import DashboardPage from './pages/DashboardPage.tsx';
import PickupPage from './pages/PickupPage.tsx';
import LoginPage from './pages/LoginPage.tsx';
import SignupPage from './pages/SignupPage.tsx';
import TripFormPage from './pages/TripFormPage.tsx';
import RecommendationsPage from './pages/RecommendationsPage.tsx';
import CheckoutPage from './pages/CheckoutPage.tsx';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route element={<AuthGate />}>
        <Route path="/trip-form" element={<TripFormPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />

        <Route path="/legacy" element={<PageLayout />}>
          <Route index element={<IntakeFormPage />} />
          <Route path="cars" element={<CarSelectionPage />} />
          <Route path="car/:vehicleId" element={<CarDetailPage />} />
          <Route path="booking/:bookingId/vehicles" element={<CarSelectionPage />} />
          <Route path="booking/:bookingId/vehicle/:vehicleId" element={<CarDetailPage />} />
          <Route path="booking/:bookingId/protections" element={<ProtectionSelectionPage />} />
          <Route path="booking/:bookingId/addons" element={<AddonsPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route path="check-in" element={<CheckInPage />} />
          <Route path="booking/:bookingId/payment" element={<PaymentPage />} />
          <Route path="booking/:bookingId/pickup" element={<PickupPage />} />
          <Route path="summary" element={<BookingSummaryPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="*" element={<Navigate to="/legacy" replace />} />
        </Route>

        <Route path="/" element={<Navigate to="/trip-form" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/trip-form" replace />} />
    </Routes>
  );
}

export default App;
