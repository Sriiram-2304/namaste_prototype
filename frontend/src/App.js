import React, { useState } from 'react';
import './App.css';
import MapStep1 from './components/map';
// Removed map1, map2, map3 legacy steps
import RecipeListScreen from './components/itemmap';
import Dashboard from './components/dashboard';
import Login from './components/login';
import DoctorDashboard from './components/doctor';
import PatientAccess from './components/patientAccess';
import PatientChart from './components/patientChart';
import Patients from './components/patients';
import PatientVerify from './components/patientVerify';
import PatientPortal from './components/patientPortal';
import IngestView from './components/IngestView';

function App() {
  // Default to dashboard view instead of legacy map step
  const [currentStep, setCurrentStep] = useState('dashboard');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientUser, setPatientUser] = useState(null); // authenticated patient user
  const [diagnoses, setDiagnoses] = useState([]); // {code, term, targets:[...], addedBy, timestamp}

  const addDiagnosis = (mapping) => {
    setDiagnoses(prev => {
      if(prev.some(d => d.code === mapping.code)) return prev; // avoid duplicates
      return [
        ...prev,
        {
          code: mapping.code,
            term: mapping.display,
            targets: mapping.target || [],
            addedBy: 'Doctor Aditi',
            timestamp: new Date().toISOString()
        }
      ];
    });
  };

  const removeDiagnosis = (code) => {
    setDiagnoses(prev => prev.filter(d => d.code !== code));
  };

  const goTo = (step) => {
    setCurrentStep(step);
  };

  return (
    <div className="App">
      <main className="app-main">
        {currentStep === 'map' && (<MapStep1 goTo={goTo} />)}
        {currentStep === 'dashboard' && (<Dashboard goTo={goTo} />)}
  {currentStep === 'login' && (<Login goTo={goTo} onAuthenticated={(u)=>{ if(u.role==='patient'){ setPatientUser({ name:'Rohan Verma', id:u.id }); } }} />)}
  {currentStep === 'doctor' && (<DoctorDashboard goTo={goTo} onSelectPatient={p => setSelectedPatient(p)} />)}
  {currentStep === 'patients' && (<Patients goTo={goTo} onSelect={p => setSelectedPatient(p)} />)}
  {currentStep === 'patientAccess' && (<PatientAccess goTo={goTo} patient={selectedPatient} />)}
  {currentStep === 'patientChart' && (<PatientChart goTo={goTo} patient={selectedPatient} diagnoses={diagnoses} onRemoveDiagnosis={removeDiagnosis} />)}
  {currentStep === 'ingest' && (<IngestView goTo={(step)=>{
    // alias 'chart' back to patientChart for convenience
    if(step === 'chart') return goTo('patientChart');
    goTo(step);
  }} patient={selectedPatient} onAddMapping={addDiagnosis} onRemoveMapping={removeDiagnosis} addedDiagnoses={diagnoses} />)}
  {currentStep === 'patientVerify' && (<PatientVerify goTo={goTo} patientUser={patientUser} />)}
  {currentStep === 'patientPortal' && (<PatientPortal goTo={goTo} patientUser={patientUser} diagnoses={diagnoses} />)}
      </main>
    </div>
  );
}

export default App;