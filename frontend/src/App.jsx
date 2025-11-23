import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PageLayout from './components/PageLayout.jsx';
import PageTransition from './components/PageTransition.jsx';
import AuthPage from './pages/AuthPage.tsx';
import BookingSummaryPage from './pages/BookingSummaryPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import CarSelectionPage from './pages/CarSelectionPage.jsx';
import IntakeFormPage from './pages/IntakeFormPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';
import AddonsPage from './pages/AddonsPage.tsx';
import ReviewPage from './pages/ReviewPage.tsx';
import CheckInPage from './pages/CheckInPage.tsx';
import DashboardPage from './pages/DashboardPage.tsx';
import PickupPage from './pages/PickupPage.tsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

function App() {
  return (
    <Routes>
      <Route 
        path="/auth" 
        element={
          <PageTransition>
            <AuthPage />
          </PageTransition>
        } 
      />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<PageLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="intake" element={<IntakeFormPage />} />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/auth" replace />} />
    </Routes>
  );
}

export default App;
