import React, { useEffect } from 'react';
import './patientVerify.css';

const PatientVerify = ({ goTo, patientUser }) => {
  useEffect(()=>{
    const t = setTimeout(()=>{ goTo && goTo('patientPortal'); }, 3000);
    return ()=> clearTimeout(t);
  },[goTo]);

  const name = patientUser?.name || 'Patient';
  return (
    <div className="patient-verify-root">
      <div className="pv-card">
        <div className="spinner" />
        <h1>Verifying OTP</h1>
        <p>We sent an OTP to your registered mobile. Confirming access for <strong>{name}</strong>…</p>
        <p className="note">This is a simulated 3 second verification.</p>
      </div>
    </div>
  );
};

export default PatientVerify;
