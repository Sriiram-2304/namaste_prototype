// Simple connection test
const testConnection = async () => {
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  console.log('Testing connection to:', API_URL);
  
  try {
    // Test health endpoint
    const baseUrl = API_URL.replace('/api', '');
    const healthResponse = await fetch(`${baseUrl}/api/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health check:', healthData);
    
    // Test kitchen units endpoint
    const kitchenResponse = await fetch(`${API_URL}/unit-mapping/kitchen-units/1`);
    const kitchenData = await kitchenResponse.json();
    console.log('✅ Kitchen units:', kitchenData);
    
    return true;
  } catch (error) {
    console.error('❌ Connection failed:', error);
    return false;
  }
};

// Run test
testConnection().then(success => {
  console.log('Connection test result:', success ? 'SUCCESS' : 'FAILED');
});

export default testConnection;