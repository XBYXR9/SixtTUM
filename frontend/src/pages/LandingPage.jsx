import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

export default function LandingPage() {
  const navigate = useNavigate();
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleGetStarted = () => {
    setIsTransitioning(true);
    // Wait for exit animation to complete before navigating
    setTimeout(() => {
      navigate('/intake');
    }, 600); // Match the transition duration
  };

  return (
    <div className={`landing-page ${isTransitioning ? 'transitioning-out' : ''}`}>
      <div className="animated-background">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="blob blob-4"></div>
        <div className="blob blob-5"></div>
      </div>
      
      <div className={`landing-content ${isTransitioning ? 'fade-out' : ''}`}>
        <div className="logo-container">
          <div className="sixt-logo-large">
            <div className="logo-mark">SIXT</div>
            <div className="logo-text">
              <h1 className="logo-title">Experience</h1>
              <p className="logo-subtitle">SmartGuard</p>
            </div>
          </div>
        </div>
        
        <div className="landing-cta">
          <p className="landing-description">
            Plan your perfect trip with AI-powered recommendations
          </p>
          <button className="cta-button" onClick={handleGetStarted}>
            Get Started
            <span className="button-arrow">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
