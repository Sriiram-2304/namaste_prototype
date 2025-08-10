const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const checkNetworkConnectivity = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    
    if (response.ok) {
      const result = await response.json();
      return {
        connected: true,
        status: result.status,
        message: 'Connected to backend'
      };
    } else {
      return {
        connected: false,
        status: 'error',
        message: `Backend returned ${response.status}`
      };
    }
  } catch (error) {
    console.error('Network check failed:', error);
    
    if (error.name === 'AbortError') {
      return {
        connected: false,
        status: 'timeout',
        message: 'Connection timeout - backend may be down'
      };
    }
    
    return {
      connected: false,
      status: 'error',
      message: `Cannot reach backend at ${API_BASE_URL}`
    };
  }
};

export const getNetworkInfo = () => {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  
  return {
    online: navigator.onLine,
    effectiveType: connection?.effectiveType || 'unknown',
    downlink: connection?.downlink || 'unknown',
    rtt: connection?.rtt || 'unknown'
  };
};