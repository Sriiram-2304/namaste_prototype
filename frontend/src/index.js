import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { checkNetworkConnectivity } from './utils/networkUtils';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

// Check backend connection on startup
const checkBackendOnStartup = async () => {
  console.log('🔍 Checking API connection on startup...');
  const status = await checkNetworkConnectivity();
  
  if (status.connected) {
    console.log('%c✅ Backend API is connected', 'color: green; font-weight: bold;');
  } else {
    console.log('%c❌ Backend API is not reachable', 'color: red; font-weight: bold;');
    console.log('%c💡 Make sure the backend server is running', 'color: orange;');
    console.log('%c💡 Check if the IP address in .env is correct', 'color: orange;');
  }
};

checkBackendOnStartup();
