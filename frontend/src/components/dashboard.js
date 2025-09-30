import React from 'react';
import './dashboard.css';

// Branding: Removed external ABDM logo; using stylized text wordmark instead
const illustrationUrl = 'https://healthidsbx.abdm.gov.in/static/media/login_illustration.09f19e1b.svg';

const Dashboard = ({ goTo }) => {
  const handleButtonClick = (action) => {
    if (goTo && action === "Let's Get Started") {
      goTo('login');
      return;
    }
    if (goTo && action === "Let's Get Started (Primary)") {
      goTo('login');
      return;
    }
    // Future: other actions can be routed here
    // eslint-disable-next-line no-alert
    alert(`${action} (no handler yet)`);
  };

  return (
    <div className="dashboard-page">
      {/* Header Section */}
      <header className="dashboard-header">
        <div className="header-top">
          <div className="logo-container">
            <span className="brand-wordmark">vaidya_<span>link</span></span>
          </div>
          <div className="header-top-right">
            <a href="#" className="top-link">Screen Reader</a>
            <a href="#" className="top-link">A-</a>
            <a href="#" className="top-link">A</a>
            <a href="#" className="top-link">A+</a>
            <select className="language-select">
              <option>English</option>
            </select>
          </div>
        </div>
        <nav className="dashboard-nav">
          <div className="nav-left">
            <ul>
              <li><a href="#">Home</a></li>
              <li><a href="#">About Us ▾</a></li>
              <li><a href="#">Resource Center ▾</a></li>
              <li><a href="#">Support ▾</a></li>
            </ul>
          </div>
          <div className="nav-right">
            {/* Replaced legacy navigation buttons with minimalist VL monogram brand */}
            <div className="vl-monogram small">
              <span className="vl-v">V</span><span className="vl-l">L</span>
            </div>
          </div>
        </nav>
      </header>

      {/* Main Hero Section */}
      <main className="hero-section split-layout">
        <div className="hero-left">
          <h1 className="welcome-head">Welcome — Let's Get Started</h1>
          <p className="primary-tagline">One stop solution to connect doctors and patients and their interoperable reports.</p>
          <div className="cta-row">
            <button className="btn btn-primary" onClick={() => handleButtonClick("Let's Get Started")}>Get Started</button>
          </div>
        </div>
        <div className="hero-right" aria-label="Vaidya Link Logo">
          <div className="vl-monogram huge">
            <span className="vl-v">V</span>
            <span className="vl-divider" />
            <span className="vl-l">L</span>
          </div>
        </div>
      </main>

      {/* Benefits Section */}
      <section className="benefits-section">
  <h2>Benefits of ABHA ID</h2>
  <p>The ABHA ID uniquely identifies you within India's emerging digital healthcare ecosystem. It establishes a trusted identity accepted by providers nationwide and enables seamless sign up for Personal Health Record (PHR) applications, secure data sharing (with consent), interoperable prescriptions, and longitudinal medical history access.</p>
      </section>
    </div>
  );
};

export default Dashboard;
