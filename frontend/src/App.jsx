import { Navigate, Route, Routes } from 'react-router-dom';
import PageLayout from './components/PageLayout.jsx';
import BookingSummaryPage from './pages/BookingSummaryPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import CarSelectionPage from './pages/CarSelectionPage.jsx';
import IntakeFormPage from './pages/IntakeFormPage.jsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.jsx';

function App() {
  return (
    <PageLayout>
      <Routes>
        <Route path="/" element={<IntakeFormPage />} />
        <Route path="/cars" element={<CarSelectionPage />} />
        <Route path="/car/:vehicleId" element={<CarDetailPage />} />
        <Route path="/protection" element={<ProtectionSelectionPage />} />
        <Route path="/summary" element={<BookingSummaryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PageLayout>
  );
}

export default App;
