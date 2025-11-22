import { useMemo, useState } from 'react';
import PageLayout from './components/PageLayout.jsx';
import SmartGuardPage from './components/SmartGuardPage.jsx';
import IntakeFormPage from './pages/IntakeFormPage.jsx';
import CarSelectionPage from './pages/CarSelectionPage.jsx';
import CarDetailPage from './pages/CarDetailPage.jsx';
import ProtectionSelectionPage from './pages/ProtectionSelectionPage.jsx';
import { RouterProvider, useRouter } from './routes/RouterContext.jsx';

function AppRoutes() {
  const { location, navigate } = useRouter();
  const [intake, setIntake] = useState(null);
  const [recommendationResult, setRecommendationResult] = useState(null);
  const [smartGuardTips, setSmartGuardTips] = useState('');

  const locationState = location.state;

  const sharedProps = useMemo(
    () => ({ intake, recommendationResult, smartGuardTips, locationState }),
    [intake, recommendationResult, smartGuardTips, locationState],
  );

  const handleRecommendationReady = ({ intake: newIntake, recommendationResult: result, smartGuardTips: tips }) => {
    setIntake(newIntake);
    setRecommendationResult(result);
    setSmartGuardTips(tips || '');
  };

  const path = location.path || '/';

  if (path === '/') {
    return <IntakeFormPage onRecommendationReady={handleRecommendationReady} />;
  }

  if (path === '/cars') {
    return <CarSelectionPage {...sharedProps} />;
  }

  if (path.startsWith('/car/')) {
    return <CarDetailPage {...sharedProps} />;
  }

  if (path === '/protection') {
    return <ProtectionSelectionPage {...sharedProps} />;
  }

  if (path === '/chat') {
    return <SmartGuardPage navigate={navigate} />;
  }

  return <IntakeFormPage onRecommendationReady={handleRecommendationReady} />;
}

function App() {
  return (
    <RouterProvider>
      <PageLayout>
        <AppRoutes />
      </PageLayout>
    </RouterProvider>
  );
}

export default App;
