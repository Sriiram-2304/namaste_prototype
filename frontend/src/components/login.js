import React, { useState } from 'react';
import './login.css';
import Waves from './Waves';

/*
  Vaidya Link Login
  - Collects 14-digit ABHA ID
  - Classifies: if ID starts with 1-5 => Doctor, else Patient (placeholder logic)
  - Calls optional onAuthenticate callback and navigation via goTo('dashboard') after success
  - TODO: Integrate real backend endpoint `/api/auth/abha-login` when available
*/

const ID_LENGTH = 14;

const deriveRoleFromId = (id) => {
  if (!/^\d{14}$/.test(id)) return null;
  // Custom explicit rules
  if (id === '00000000000000') return 'doctor';
  if (id === '11111111111111') return 'patient';
  // Fallback legacy demo logic (can be removed later)
  const first = parseInt(id[0], 10);
  if (first >= 1 && first <= 5) return 'doctor';
  return 'patient';
};

const Login = ({ goTo, onAuthenticated }) => {
  const [id, setId] = useState('');
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const v = e.target.value.replace(/[^0-9]/g, '').slice(0, ID_LENGTH);
    setId(v);
    setError('');
    setMessage('');
    if (v.length === ID_LENGTH) {
      const r = deriveRoleFromId(v);
      setRole(r);
    } else {
      setRole(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (id.length !== ID_LENGTH) {
      setError(`ID must be exactly ${ID_LENGTH} digits.`);
      return;
    }

    const derived = deriveRoleFromId(id);
    if (!derived) {
      setError('Invalid ID format.');
      return;
    }

    setLoading(true);
    try {
      // Placeholder authentication logic
      await new Promise(res => setTimeout(res, 600));
      setMessage('Authentication successful');
      if (onAuthenticated) {
        onAuthenticated({ id, role: derived });
      }
      // Navigate based on role / ID
      if (goTo) {
        if (id === '00000000000000' || derived === 'doctor') {
          goTo('doctor');
        } else {
          // patient flow -> OTP verification screen
          goTo('patientVerify');
        }
      }
    } catch (err) {
      setError('Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-root with-waves">
      <Waves lineColor="rgba(0,0,0,0.04)" backgroundColor="var(--vl-bg)" waveAmpX={28} waveAmpY={12} />
      <div className="login-wrapper">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo-circle">VL</div>
            <h1>Sign In</h1>
            <p>Enter your 14-digit ABHA ID to continue</p>
          </div>

          {error && <div className="error-box">{error}</div>}
          {message && !error && <div className="success-box">{message}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="vlid">ABHA ID</label>
              <div className="input-wrapper">
                <input
                  id="vlid"
                  type="text"
                  placeholder="XXXXXXXXXXXXXX"
                  value={id}
                  onChange={handleChange}
                  autoComplete="off"
                  inputMode="numeric"
                />
              </div>
              <div className="small-hint">Must be exactly {ID_LENGTH} digits. (Demo logic only)</div>
              {role && <span className={`role-badge ${role}`}>{role === 'doctor' ? 'Doctor' : 'Patient'}</span>}
            </div>

            <button type="submit" className="primary-btn" disabled={loading || id.length !== ID_LENGTH}>
              {loading ? 'Authenticating...' : 'Continue'}
            </button>
          </form>

          <div className="alt-links">
            <a href="#">Forgot ID?</a> · <a href="#">Need Help?</a>
          </div>
          <a href="#" className="back-link" onClick={(e)=>{e.preventDefault(); if(goTo) goTo('dashboard')}}>← Back to Home</a>

          <footer className="login-footer">© {new Date().getFullYear()} Vaidya Link. Demo interface.</footer>
        </div>
      </div>
    </div>
  );
};

export default Login;
