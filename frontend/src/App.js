import React, { useState, useEffect } from 'react';
import './App.css';
import InventoryOverview from './components/InventoryOverview';
import LoginScreen from './components/LoginScreen';
import SignUpScreen from './components/SignUpScreen';
import ForgotPasswordScreen from './components/ForgotPasswordScreen';
import { checkDatabaseStatus, logStartupInfo } from './services/dbStatusService';

function App() {
  const [screen, setScreen] = useState('login');

  useEffect(() => {
    // Log startup information and check database status
    logStartupInfo();
    
    // Check database status after a short delay to ensure backend is ready
    const checkDB = async () => {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      await checkDatabaseStatus();
    };
    
    checkDB();
  }, []);

  return (
    <div className="App">
      <main className="app-main">
        {screen === 'login' && (
          <LoginScreen
            onLogin={() => setScreen('inventory')}
            onForgotPassword={() => setScreen('forgot')}
            onSignUp={() => setScreen('signup')}
          />
        )}
        {screen === 'signup' && (
          <SignUpScreen
            onBack={() => setScreen('login')}
            onSignUp={(data) => {
              // Signup successful, redirect to login
              console.log('Signup successful:', data);
              setScreen('login');
            }}
          />
        )}
        {screen === 'forgot' && (
          <ForgotPasswordScreen
            onBack={() => setScreen('login')}
            onSendReset={(email) => alert('Reset link sent to: ' + email)}
          />
        )}
        {screen === 'inventory' && <InventoryOverview />}
      </main>
    </div>
  );
}

export default App;
