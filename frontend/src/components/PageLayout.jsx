import { Outlet } from 'react-router-dom';
import './PageLayout.css';

export default function PageLayout() {
  return (
    <div className="page-shell">
      <header className="page-header">
        <div className="brand-block">
          <div className="brand-mark">SIXT</div>
          <div>
            <p className="eyebrow">SmartGuard Lab</p>
            <h1>SIXT Experience</h1>
            <p className="subtitle">Premium upsell flows in the signature orange + black look</p>
          </div>
        </div>
        <div className="badge-row">
          <div className="pill muted-pill">AI-assisted</div>
          <div className="pill muted-pill">Real SIXT data</div>
          <div className="pill muted-pill">Rental-ready UX</div>
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
