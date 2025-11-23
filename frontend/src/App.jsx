import { Navigate, Route, Routes } from 'react-router-dom';
import PageLayout from './components/PageLayout.jsx';
import AuthPage from './pages/AuthPage.tsx';
import BookingSummaryPage from './pages/BookingSummaryPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import CarSelectionPage from './pages/CarSelectionPage.jsx';
import IntakeFormPage from './pages/IntakeFormPage.jsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';
import AddonsPage from './pages/AddonsPage.tsx';
import ReviewPage from './pages/ReviewPage.tsx';
import CheckInPage from './pages/CheckInPage.tsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<PageLayout />}>
          <Route index element={<IntakeFormPage />} />
          <Route path="cars" element={<CarSelectionPage />} />
          <Route path="car/:vehicleId" element={<CarDetailPage />} />
          <Route path="protection" element={<ProtectionSelectionPage />} />
          <Route path="addons" element={<AddonsPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route path="check-in" element={<CheckInPage />} />
          <Route path="payment" element={<PaymentPage />} />
          <Route path="summary" element={<BookingSummaryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/auth" replace />} />
    </Routes>
  );
}

export default App;
