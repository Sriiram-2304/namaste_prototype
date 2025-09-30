import React from 'react';
import './doctor.css';

/* Doctor Dashboard (Vaidya Link) - Placeholder UI inspired by provided screenshot */

const DoctorDashboard = ({ goTo, doctorName = 'Dr. Ananya Sharma', onSelectPatient }) => {
  const today = new Date();
  const formattedDate = today.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  const appointments = [
    { id: 1, name: 'Ms Geeta Patel', reason: 'Completed', status: 'done' },
    { id: 2, name: 'Mrs. Rohan Reddy', reason: 'Completed', status: 'done' },
    { id: 3, name: 'Mrs. Sunita Reddy', reason: 'Waiting', status: 'waiting' },
    { id: 4, name: 'Mr. Vikram Singh', reason: 'Waiting', status: 'waiting' }
  ];

  return (
    <div className="doctor-dashboard-root">
      <div className="doctor-topbar">
        <button className="back-btn" onClick={() => goTo && goTo('login')}>← Back</button>
        <div className="logo-badge" style={{background:'transparent', width:'auto', padding:0, boxShadow:'none'}}>
          <span className="brand-wordmark" style={{fontSize:24}}>vaidya_<span>link</span></span>
        </div>
        <div className="nav-links">
          <a className="active" href="#">Dashboard</a>
          <a href="#" onClick={(e)=>{e.preventDefault(); goTo && goTo('patients');}}>Patients</a>
          <a href="#">Calendar</a>
          <a href="#">Analytics</a>
          <a href="#">Messages</a>
          <a href="#">Settings</a>
        </div>
        <div className="search-box">
          <input placeholder="Search Patient by Name or ID..." />
        </div>
        <div className="user-chip">
          <img src="https://i.pravatar.cc/100?img=12" alt="Doctor" />
          <span className="name">{doctorName}</span>
        </div>
      </div>

      <div className="grid">
        <div className="widget large-card">
          <h3>Dashboard</h3>
          <div className="subtitle">Good Evening, {doctorName}. ({formattedDate})</div>
          <span className="badge-pill">UP NEXT (07:50 PM)</span>
          <div className="up-next-card">
            <div className="up-next-body">
              <div style={{fontWeight:600, fontSize:16}}>Mr. Rohan Verma, 42M</div>
              <div style={{fontSize:12, opacity:.85, marginTop:4}}>ABHA ID: 12345678012345</div>
              <div style={{fontSize:12, marginTop:10}}>Reason: Follow-up for Amavata</div>
              <div style={{fontSize:12, marginTop:4}}>Last Visit: 14 Sep 2025</div>
              <div className="upnext-actions">
                <button className="button-primary big-btn secondary">[ View Full Chart ]</button>
                <button className="button-primary big-btn" onClick={()=> goTo && goTo('patientAccess')}>Start Consultation →</button>
              </div>
            </div>
          </div>
        </div>

        <div className="widget large-card">
          <h3>Today's Appointments Queue</h3>
          <table className="table">
            <thead>
              <tr>
                <th style={{width:40}}>#</th>
                <th>Patient Name</th>
                <th>Reason For Visit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a,i) => (
                <tr key={a.id}>
                  <td>{i+1}</td>
                  <td>{a.name}</td>
                  <td>{a.reason}</td>
                  <td>{a.status === 'done' ? <span><span className="status-dot" />Completed</span> : <span><span className="status-dot wait" />Waiting</span>}</td>
                  <td className="inline-actions">
                    <button className="view-report-btn" onClick={()=>{ onSelectPatient && onSelectPatient({ name:a.name, id:'VLID'+String(100000+a.id) }); goTo && goTo('patientAccess'); }}>View Report →</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="footer-note">Demo doctor dashboard – replace with live data integration.</div>
    </div>
  );
};

export default DoctorDashboard;
