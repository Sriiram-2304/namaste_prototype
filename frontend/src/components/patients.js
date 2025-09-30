import React from 'react';
import './patients.css';

// Patients List Component (Black + Orange Theme)
// Props: goTo(step), onSelect(patient)
const samplePatients = Array.from({length:20}).map((_,i)=>({
  id: 'VLID' + String(100000 + i),
  name: ['Rohan Verma','Geeta Patel','Sunita Reddy','Vikram Singh','Ananya Sharma','Karan Mehta','Priya Nair','Arun Kumar','Meera Joshi','Rahul Iyer','Sonia Batra','Deepak Rao','Neha Kapoor','Ajay Sinha','Vidya Menon','Harish Patel','Latika Desai','Ritesh Jain','Pooja Shah','Sameer Bose'][i % 20] || `Patient ${i+1}`,
  age: 25 + (i%32),
  gender: (i%2===0?'M':'F'),
  reason: ['Follow-up','Diabetes','Hypertension','General','Arthritis','Dermatitis'][i%6],
  lastVisit: '14 Sep 2025'
}));

const Patients = ({ goTo, onSelect }) => {
  const handleView = (p) => {
    if(onSelect) onSelect(p);
    // Redirect to patientAccess (5-second authorization page) instead of direct chart
    if(goTo) goTo('patientAccess');
  };

  return (
    <div className="patients-root">
      <div className="patients-header">
        <h1>Patients</h1>
        <button className="back-btn" onClick={()=> goTo && goTo('doctor')}>← Back to Dashboard</button>
      </div>
      <table className="patients-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>ID</th>
            <th>Age / G</th>
            <th>Reason</th>
            <th>Last Visit</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {samplePatients.map((p,i)=>(
            <tr key={p.id}>
              <td>{i+1}</td>
              <td>{p.name}</td>
              <td>{p.id}</td>
              <td>{p.age} / {p.gender}</td>
              <td>{p.reason}</td>
              <td>{p.lastVisit}</td>
              <td><button className="view-btn" onClick={()=>handleView(p)}>View Report →</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="footer-note">Showing 20 demo patients – integrate API later.</div>
    </div>
  );
};

export default Patients;
