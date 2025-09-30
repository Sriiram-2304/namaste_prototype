import React from 'react';
import './patientChart.css';

const PatientChart = ({ goTo, patient, diagnoses = [], onRemoveDiagnosis, patientName = 'Rohan Verma', patientId = '**************' }) => {
  const name = patient?.name || patientName;
  const id = patient?.id || patientId;

  // Sort diagnoses newest first
  const sorted = [...diagnoses].sort((a,b)=> new Date(b.timestamp) - new Date(a.timestamp));
  const latest = sorted[0];
  const latestDxDate = latest ? new Date(latest.timestamp) : null;
  const formatDate = d => d.toLocaleDateString(undefined,{ day:'2-digit', month:'short', year:'numeric'}).toUpperCase();
  const formatTime = d => d.toLocaleTimeString(undefined,{ hour:'2-digit', minute:'2-digit'});

  return (
    <div className="patient-chart-root">
      <div className="patient-chart-header">
        <h1>Patient Chart: {name}</h1>
        <div>
          <button onClick={()=> goTo && goTo('doctor')}>Back to Doctor</button>
        </div>
      </div>
      <div className="patient-chart-content">
        <div className="chart-card">
          {/* ELECTRONIC MEDICAL REPORT (EMR) Section */}
          <h2 className="section-title" style={{marginBottom:30}}>ELECTRONIC MEDICAL REPORT (EMR)</h2>
          <div className="reports-list">
            {latestDxDate && (
              <div className="report-card new-report">
                <div className="report-date">{formatDate(latestDxDate)}</div>
                <div className="report-title-row">
                  <div className="report-title">Latest Diagnoses</div>
                  <span className="report-badge">NEW</span>
                </div>
                {/* Detailed layout mirroring Added Diagnoses single item */}
                <div className="latest-dx-block">
                  <div className="diag-top" style={{justifyContent:'center'}}>
                    <span className="diag-code">{latest.code}</span>
                    <span className="diag-term">{latest.term}</span>
                    <span className="diag-badge">{latest.targets?.length > 1 ? 'DUAL CODED' : 'SINGLE CODE'}</span>
                  </div>
                  {latest.targets?.length > 0 && (
                    <div className="diag-targets" style={{marginBottom:0}}>
                      {latest.targets.map(t => (
                        <div key={t.code} className="diag-target">
                          <span className="t-code">{t.code}</span>
                          <span className="t-display">{t.display}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="diag-audit" style={{textAlign:'center', marginTop:14}}>Added by {latest.addedBy} on {new Date(latest.timestamp).toLocaleString()}</div>
                </div>
                <div className="report-meta" style={{display:'none'}}>
                  {/* Hidden old meta line now replaced by detailed audit */}
                  <span>Updated by <strong>{latest.addedBy}</strong></span>
                  <span className="dot-sep" />
                  <span>{formatTime(latestDxDate)}</span>
                </div>
              </div>
            )}
            {/* Example static historical cards (placeholder) */}
            <div className="report-card">
              <div className="report-date">14 SEP 2025</div>
              <div className="report-title">Follow-up Consultation</div>
              <div className="report-body small">Symptoms improved. Continue current medication.</div>
            </div>
            <div className="report-card">
              <div className="report-date">01 AUG 2025</div>
              <div className="report-title">Initial Visit - Amavata</div>
              <div className="report-body small">Presented with joint pain and morning stiffness. Started Ayurvedic regimen A1.</div>
            </div>
            <div className="report-card">
              <div className="report-date">15 JUL 2025</div>
              <div className="report-title">Lab Review</div>
              <div className="report-body small">Inflammatory markers slightly elevated. Monitoring planned.</div>
            </div>
          </div>

          {/* Added Diagnoses Section */}
          {diagnoses.length > 0 && (
            <div className="diagnosis-section" style={{marginTop:60}}>
              <h3>Added Diagnoses</h3>
              <ul className="diagnosis-list">
                {sorted.map(d => (
                  <li key={d.code} className="diagnosis-item">
                    <div className="diag-top">
                      <span className="diag-code">{d.code}</span>
                      <span className="diag-term">{d.term}</span>
                      <span className="diag-badge">{d.targets.length > 1 ? 'DUAL CODED' : 'SINGLE CODE'}</span>
                      {onRemoveDiagnosis && (
                        <button type="button" className="diag-remove-btn" onClick={()=> onRemoveDiagnosis(d.code)}>Remove</button>
                      )}
                    </div>
                    <div className="diag-targets">
                      {d.targets.map(t => (
                        <div key={t.code} className="diag-target">
                          <span className="t-code">{t.code}</span>
                          <span className="t-display">{t.display}</span>
                        </div>
                      ))}
                    </div>
                    <div className="diag-audit">Added by {d.addedBy} on {new Date(d.timestamp).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div style={{marginTop:50}}>
            <button className="update-report-btn" onClick={()=> goTo && goTo('ingest')}>Update Report</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientChart;
