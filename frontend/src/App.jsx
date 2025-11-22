import { Route, Routes, Navigate } from 'react-router-dom';
import PageLayout from './components/PageLayout.jsx';
import SmartGuardPage from './components/SmartGuardPage.jsx';
import CarDetailPage from './pages/CarDetailPage.tsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.tsx';
import SummaryPage from './pages/SummaryPage.tsx';

function App() {
  return (
    <PageLayout>
      <Routes>
        <Route path="/" element={<SmartGuardPage />} />
        <Route path="/car/:carId" element={<CarDetailPage />} />
        <Route path="/protection" element={<ProtectionSelectionPage />} />
        <Route path="/summary" element={<SummaryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PageLayout>
  );
}

export default App;
