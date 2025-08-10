const axios = require('axios');

// Test the auth endpoints
async function testAuthConnection() {
  const baseURL = 'http://localhost:5000';
  
  console.log('🧪 Testing Auth System Connection...\n');

  try {
    // Test 1: Check if server is running
    console.log('1️⃣ Testing server connection...');
    const healthResponse = await axios.get(`${baseURL}/api/health`);
    console.log('✅ Server is running:', healthResponse.data.status);

    // Test 2: Test auth routes are connected
    console.log('\n2️⃣ Testing auth routes...');
    
    // Test signup endpoint (should return validation error)
    try {
      await axios.post(`${baseURL}/api/auth/signup`, {});
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Signup route connected (validation working)');
      } else {
        throw error;
      }
    }

    // Test signin endpoint (should return validation error)
    try {
      await axios.post(`${baseURL}/api/auth/signin`, {});
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Signin route connected (validation working)');
      } else {
        throw error;
      }
    }

    // Test verify-token endpoint (should return validation error)
    try {
      await axios.post(`${baseURL}/api/auth/verify-token`, {});
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Verify-token route connected (validation working)');
      } else {
        throw error;
      }
    }

    // Test status endpoint
    try {
      await axios.get(`${baseURL}/api/auth/status`);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Status route connected (auth required)');
      } else {
        throw error;
      }
    }

    // Test email test endpoint
    const emailTestResponse = await axios.get(`${baseURL}/api/auth/test-email?email=test@example.com`);
    if (emailTestResponse.data.success) {
      console.log('✅ Email system connected and working');
    } else {
      console.log('⚠️ Email system connected but may have issues');
    }

    console.log('\n🎉 All auth routes are properly connected!');
    console.log('\n📋 Available endpoints:');
    console.log('- POST /api/auth/signup - User registration');
    console.log('- POST /api/auth/signin - User login');
    console.log('- POST /api/auth/verify-token - Email verification (for hosted PHP)');
    console.log('- GET /api/auth/verify-email - Email verification redirect');
    console.log('- POST /api/auth/resend-verification - Resend verification email');
    console.log('- GET /api/auth/status - Check authentication status');
    console.log('- GET /api/auth/test-email - Test email configuration');

    console.log('\n🔧 Next steps:');
    console.log('1. Upload auth-simple.php to your hosting service');
    console.log('2. Update VERIFY_SUCCESS_URL in .env to point to your hosted PHP');
    console.log('3. Test the complete signup → email → verification → login flow');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure your backend server is running:');
      console.log('   cd backend && npm start');
    }
  }
}

// Run the test
testAuthConnection();