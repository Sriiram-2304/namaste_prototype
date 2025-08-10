import React, { useState, useEffect } from 'react';
import authService from '../services/authService';

export default function AuthTest() {
  const [authStatus, setAuthStatus] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    checkAuthStatus();
    setCurrentUser(authService.getCurrentUser());
  }, []);

  const checkAuthStatus = async () => {
    try {
      const status = await authService.checkAuthStatus();
      setAuthStatus(status);
    } catch (error) {
      console.error('Auth status check failed:', error);
      setAuthStatus({ authenticated: false });
    }
  };

  const handleLogout = () => {
    authService.logout();
    setAuthStatus({ authenticated: false });
    setCurrentUser(null);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>🔐 Auth System Test</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <h3>Authentication Status:</h3>
        <p>
          Status: {authStatus ? (authStatus.authenticated ? '✅ Authenticated' : '❌ Not Authenticated') : '⏳ Checking...'}
        </p>
        
        {currentUser && (
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f0f0f0', borderRadius: '5px' }}>
            <h4>Current User:</h4>
            <p><strong>Name:</strong> {currentUser.name}</p>
            <p><strong>Email:</strong> {currentUser.email}</p>
            <p><strong>ID:</strong> {currentUser.id}</p>
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Actions:</h3>
        <button 
          onClick={checkAuthStatus}
          style={{ 
            padding: '10px 15px', 
            marginRight: '10px', 
            backgroundColor: '#007bff', 
            color: 'white', 
            border: 'none', 
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Refresh Status
        </button>
        
        {authStatus?.authenticated && (
          <button 
            onClick={handleLogout}
            style={{ 
              padding: '10px 15px', 
              backgroundColor: '#dc3545', 
              color: 'white', 
              border: 'none', 
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            Logout
          </button>
        )}
      </div>

      <div style={{ fontSize: '12px', color: '#666' }}>
        <p><strong>API URL:</strong> {process.env.REACT_APP_API_URL || 'http://localhost:5000'}</p>
        <p><strong>Token:</strong> {authService.getToken() ? 'Present' : 'Not found'}</p>
      </div>
    </div>
  );
}