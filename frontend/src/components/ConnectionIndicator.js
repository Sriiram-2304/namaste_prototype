import React, { useState, useEffect, useRef } from 'react';
import { checkNetworkConnectivity } from '../utils/networkUtils';
import './ConnectionIndicator.css';

const ConnectionIndicator = () => {
  const [connectionStatus, setConnectionStatus] = useState({
    connected: null,
    status: null,
    message: 'Checking connection...'
  });
  const [showDetails, setShowDetails] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    // Check connection immediately when component mounts
    checkConnection();
    
    // Set up interval to check connection every 10 seconds
    intervalRef.current = setInterval(checkConnection, 10000);
    
    // Clean up interval on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const checkConnection = async () => {
    console.log('🔍 Checking API connection...');
    const status = await checkNetworkConnectivity();
    console.log('📡 Connection status:', status);
    setConnectionStatus(status);
  };

  const toggleDetails = () => {
    setShowDetails(prev => !prev);
  };

  // Don't render anything if we haven't checked the connection yet
  if (connectionStatus.connected === null) {
    return null;
  }

  return (
    <>
      <div 
        className={`connection-status ${connectionStatus.connected ? 'connected' : 'disconnected'}`}
        onClick={toggleDetails}
        style={{ cursor: 'pointer' }}
      >
        <div className="status-dot"></div>
        {connectionStatus.connected ? (
          <span>Backend Connected</span>
        ) : (
          <span>❌ Backend API is not reachable</span>
        )}
      </div>

      {showDetails && !connectionStatus.connected && (
        <div className="connection-details">
          <h3>Connection Troubleshooting</h3>
          <p>🔍 Checking API connection: http://localhost:5000/api</p>
          <p>❌ Backend API is not reachable</p>
          <p>💡 Make sure the backend server is running</p>
          <p>💡 Check if the IP address in .env is correct</p>
          
          <div className="troubleshooting-steps">
            <h4>To fix this issue:</h4>
            <ol>
              <li>Open a terminal in the backend folder</li>
              <li>Run: <code>node server.js</code></li>
              <li>Wait for "Server running on http://0.0.0.0:5000"</li>
              <li>The connection indicator will update automatically</li>
            </ol>
          </div>
          
          <button className="retry-button" onClick={checkConnection}>
            Retry Connection
          </button>
          
          <button className="close-button" onClick={toggleDetails}>
            Close
          </button>
        </div>
      )}
    </>
  );
};

export default ConnectionIndicator;