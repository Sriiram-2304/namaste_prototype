import React, { useState, useEffect } from 'react';
import './App.css';
import InventoryOverview from './components/InventoryOverview';
import LoginScreen from './components/LoginScreen';
import SignUpScreen from './components/SignUpScreen';
import ForgotPasswordScreen from './components/ForgotPasswordScreen';
import { checkDatabaseStatus, logStartupInfo } from './services/dbStatusService';
import authService from './services/authService';

function App() {
  const [screen, setScreen] = useState('login');
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Log startup information and check database status
    logStartupInfo();
    
    // Clear any existing auth data on page refresh
    authService.logout();
    setUser(null);
    setIsAuthenticated(false);
    setScreen('login');
    
    // Check database status after a short delay to ensure backend is ready
    const checkDB = async () => {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      await checkDatabaseStatus();
    };
    
    checkDB();
  }, []);

  const handleLogin = (userData) => {
    console.log('Login successful:', userData);
    setUser(userData);
    setIsAuthenticated(true);
    setScreen('inventory');
  };



  return (
    <div className="App">
      <main className="app-main">
        {screen === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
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
        {screen === 'inventory' && (
          <InventoryOverview 
            user={user}
          />
        )}
      </main>
    </div>
  );
}

export default App;
