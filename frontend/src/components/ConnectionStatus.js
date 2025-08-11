import React, { useState, useEffect } from 'react';
import ApiConfig from '../utils/apiConfig';

const ConnectionStatus = ({ children }) => {
  const [isConnected, setIsConnected] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      setError(null);
      const connected = await ApiConfig.testConnection();
      setIsConnected(connected);
      
      if (!connected) {
        setError('Backend server is not responding. Please ensure the server is running on port 5000.');
      }
    } catch (error) {
      setIsConnected(false);
      setError(error.message);
    }
  };

  const retryConnection = async () => {
    setIsRetrying(true);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
    await checkConnection();
    setIsRetrying(false);
  };

  if (isConnected === null) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#f7f7f7',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '20px' }}>🔄</div>
          <h3>Connecting to Server...</h3>
          <p style={{ color: '#666' }}>Please wait while we establish connection.</p>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#f7f7f7',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '500px'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '20px' }}>⚠️</div>
          <h3 style={{ color: '#d32f2f', marginBottom: '15px' }}>Connection Failed</h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            {error || 'Unable to connect to the backend server.'}
          </p>
          
          <div style={{
            backgroundColor: '#f5f5f5',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '20px',
            textAlign: 'left'
          }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>To fix this issue:</h4>
            <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '14px' }}>
              <li>Open a terminal in the backend folder</li>
              <li>Run: <code style={{ backgroundColor: '#e0e0e0', padding: '2px 4px' }}>node server.js</code></li>
              <li>Wait for "Server running on http://0.0.0.0:5000"</li>
              <li>Click "Retry Connection" below</li>
            </ol>
          </div>

          <button
            onClick={retryConnection}
            disabled={isRetrying}
            style={{
              padding: '12px 24px',
              backgroundColor: isRetrying ? '#ccc' : '#1976d2',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: isRetrying ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {isRetrying ? 'Retrying...' : 'Retry Connection'}
          </button>
        </div>
      </div>
    );
  }

  return children;
};

export default ConnectionStatus;