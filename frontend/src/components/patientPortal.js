import React from 'react';
import './patientPortal.css';

const mockDiagnoses = [
  { date:'14 Sep 2025', title:'Follow-up Consultation', notes:'Symptoms improved. Continue current medication.' },
  { date:'01 Aug 2025', title:'Initial Visit - Amavata', notes:'Presented with joint pain and morning stiffness. Started Ayurvedic regimen A1.' },
  { date:'15 Jul 2025', title:'Lab Review', notes:'Inflammatory markers slightly elevated. Monitoring planned.' }
];

const PatientPortal = ({ goTo, patientUser, diagnoses = [] }) => {
  const name = patientUser?.name || 'Rohan Verma';

  // Build dynamic list: existing mock + (if any) a current active report summarizing newly added diagnoses
  const latestDxRaw = diagnoses.length ? diagnoses[diagnoses.length - 1] : null; // assuming push order
  const latestDxDate = latestDxRaw ? new Date(latestDxRaw.timestamp) : null;
  const formattedDate = latestDxDate ? latestDxDate.toLocaleDateString(undefined,{ day:'2-digit', month:'short', year:'numeric'}).toUpperCase() : '';

  // Build fallback list of prior static mock reports
  const fullList = mockDiagnoses; // we will render latest separately when present

  return (
    <div className="patient-portal-root">
      <div className="pp-header">
        <h1>Hello {name}</h1>
        <p className="sub">Read-only access to your recent consultations & notes.</p>
      </div>
      <div className="pp-card">
  <h2>ELECTRONIC MEDICAL REPORT (EMR)</h2>
        {latestDxRaw && (
          <div className="pp-latest-card">
            <div className="pp-latest-date">{formattedDate}</div>
            <div className="pp-latest-title-row">
              <div className="pp-latest-title">Latest Diagnoses</div>
              <span className="badge-new">NEW</span>
              <span className="pp-latest-badge">{latestDxRaw.targets?.length > 1 ? 'DUAL CODED' : 'SINGLE CODE'}</span>
            </div>
            <div className="pp-latest-main">
              <span className="pp-code-chip">{latestDxRaw.code}</span>
              <span className="pp-term">{latestDxRaw.term}</span>
            </div>
            {latestDxRaw.targets?.length > 0 && (
              <div className="pp-targets">
                {latestDxRaw.targets.map(t => (
                  <div key={t.code} className="pp-target">
                    <span className="pp-t-code">{t.code}</span>
                    <span className="pp-t-display">{t.display}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="pp-audit">Added by {latestDxRaw.addedBy} on {latestDxDate.toLocaleString()}</div>
          </div>
        )}

        <ul className="report-list older">
          {fullList.map((d,i)=>(
            <li key={i} className="report-item">
              <div className="when">{d.date}</div>
              <div className="what">{d.title}</div>
              <div className="detail">{d.notes}</div>
            </li>
          ))}
        </ul>
        <button className="back-btn" onClick={()=> goTo && goTo('dashboard')}>Return Home</button>
      </div>
    </div>
  );
};

export default PatientPortal;
