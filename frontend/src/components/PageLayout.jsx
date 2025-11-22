import { Outlet } from 'react-router-dom';
import './PageLayout.css';

export default function PageLayout() {
  return (
    <div className="page-shell">
      <header className="page-header">
        <div>
          <h1>SIXT SmartGuard</h1>
          <p className="subtitle">AI-powered rental upsell assistant</p>
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
