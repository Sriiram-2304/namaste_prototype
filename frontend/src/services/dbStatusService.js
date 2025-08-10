const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const checkDatabaseStatus = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health/db-status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success) {
      const dbType = data.isOnlineDB ? '🌐 ONLINE DATABASE' : '💻 LOCAL DATABASE';
      
      console.log(`%c🗄️ DATABASE CONNECTION STATUS`, 'color: #4CAF50; font-weight: bold; font-size: 14px;');
      console.log(`%c${dbType}`, `color: ${data.isOnlineDB ? '#2196F3' : '#FF9800'}; font-weight: bold; font-size: 12px;`);
      
      return data;
    }
  } catch (error) {
    // Silent failure - no error logs
    return null;
  }
};

export const logStartupInfo = () => {
  // No startup info - only database status will be shown
};