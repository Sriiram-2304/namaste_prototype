import React, { useState, useEffect, useRef } from 'react';
import './patientAccess.css';

/* Patient Access Flow
   - Enter ABHA (Vaidya Link) ID of patient (Mr Rohan Verma)
   - On 14 digits -> show loading box (OTP / waiting for access) for 5s
   - After 5s => popup 'Access Granted by Rohan Verma'
*/

const ID_LENGTH = 14;

const PatientAccess = ({ goTo, patient }) => {
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const timerRef = useRef(null);
  const patientName = patient?.name || 'Selected Patient';
  const prefillId = patient?.id?.replace(/[^0-9]/g,'');

  // Start or reset based solely on patientId changes
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (patientId.length === ID_LENGTH) {
      setLoading(true);
      setShowPopup(false);
      timerRef.current = setTimeout(() => {
        setLoading(false);
        setShowPopup(true);
      }, 5000);
    } else {
      // Incomplete ID resets state
      setLoading(false);
      setShowPopup(false);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [patientId]);

  const onChange = (e) => {
    const v = e.target.value.replace(/[^0-9]/g,'').slice(0, ID_LENGTH);
    setPatientId(v);
  };

  const closePopup = () => {
    setShowPopup(false);
    if (goTo) goTo('patientChart');
  };

  // Auto prefill ID if we have numeric portion and not yet typed
  useEffect(()=>{
    if(prefillId && !patientId) {
      setPatientId(prefillId.slice(0, ID_LENGTH));
    }
  }, [prefillId, patientId]);

  return (
    <div className="patient-access-root">
      <div className="pa-card">
        <h1>Enter Patient ID</h1>
        <p className="sub">Patient: <strong>{patientName}</strong><br/>Provide the 14-digit ID to request access.</p>

        <div className="input-box">
          <label htmlFor="patientId">Patient ABHA ID</label>
          <input id="patientId" value={patientId} onChange={onChange} placeholder="XXXXXXXXXXXXXX" inputMode="numeric" />
          <div className="small-hint">Needs exactly {ID_LENGTH} digits. Auto triggers access request.</div>
        </div>

        <button className="action-btn" disabled={patientId.length !== ID_LENGTH || loading || showPopup} onClick={()=>{ /* manual trigger not required */ }}>
          {patientId.length === ID_LENGTH ? (loading ? 'Requesting Access…' : 'Access Ready') : 'Enter Full ID'}
        </button>

        {loading && (
          <div className="loading-box">
            <div className="spinner" />
            <div>
              <strong>OTP sent to patient.</strong><br/>
              Waiting for patient authorization…
            </div>
          </div>
        )}

        <a href="#" className="back-link" onClick={(e)=>{e.preventDefault(); if(goTo) goTo('doctor');}}>← Back to Doctor Dashboard</a>
      </div>

      {showPopup && (
        <div className="pa-popup-overlay">
          <div className="pa-popup">
            <div className="success-icon">✓</div>
            <h2>Access Granted</h2>
            <p><strong>Access granted by {patientName}.</strong><br/>Redirecting you to the patient chart.</p>
            <button className="close-btn" onClick={closePopup}>Continue</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientAccess;
