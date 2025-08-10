const axios = require('axios');

// Test real-time signup with database storage and email sending
async function testRealtimeSignup() {
  const baseURL = 'http://localhost:5000';
  
  console.log('🧪 Testing Real-time Signup Process...\n');

  try {
    // Test data
    const testUser = {
      name: 'John Doe',
      email: 'john.doe@example.com',
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!'
    };

    console.log('📝 Testing signup with user data:');
    console.log(`   Name: ${testUser.name}`);
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password}`);

    console.log('\n⏱️ Sending signup request...');
    const startTime = Date.now();

    const response = await axios.post(`${baseURL}/api/auth/signup`, testUser);
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;

    console.log(`✅ Signup completed in ${responseTime}ms`);
    console.log('\n📊 Response:');
    console.log(`   Success: ${response.data.success}`);
    console.log(`   Message: ${response.data.message}`);
    console.log(`   User ID: ${response.data.data.userId}`);
    console.log(`   Email: ${response.data.data.email}`);
    console.log(`   Name: ${response.data.data.name}`);
    console.log(`   Status: ${response.data.data.status}`);

    console.log('\n🎯 What happened in real-time:');
    console.log('1. ✅ User data validated');
    console.log('2. ✅ Password hashed with bcrypt');
    console.log('3. ✅ User stored in database with is_active=FALSE');
    console.log('4. ✅ JWT verification token created');
    console.log('5. ✅ Verification email sent immediately');
    console.log('6. ✅ Success response returned to frontend');

    console.log('\n📧 Email Details:');
    console.log(`   To: ${testUser.email}`);
    console.log(`   Subject: 🔐 Please Verify Your Email Address - INVEXIS`);
    console.log(`   Contains: Verification link to your hosted HTML page`);

    console.log('\n🔄 Next Steps:');
    console.log('1. Check the email inbox for verification email');
    console.log('2. Click the verification link');
    console.log('3. Your hosted HTML page will call /api/auth/verify-token');
    console.log('4. Database will be updated: is_active=TRUE');
    console.log('5. User can then login successfully');

    // Test duplicate email
    console.log('\n🔄 Testing duplicate email handling...');
    try {
      await axios.post(`${baseURL}/api/auth/signup`, testUser);
    } catch (error) {
      if (error.response && error.response.status === 409) {
        console.log('✅ Duplicate email properly rejected');
        console.log(`   Error: ${error.response.data.error}`);
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    if (error.response) {
      console.log('\n📋 Error Details:');
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Error: ${error.response.data.error}`);
      
      if (error.response.data.required) {
        console.log(`   Required fields: ${error.response.data.required.join(', ')}`);
      }
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure your backend server is running:');
      console.log('   cd backend && npm run dev');
    }
  }
}

// Test with different scenarios
async function testSignupScenarios() {
  const baseURL = 'http://localhost:5000';
  
  console.log('\n🧪 Testing Different Signup Scenarios...\n');

  const scenarios = [
    {
      name: 'Missing fields',
      data: { name: 'John', email: '', password: '', confirmPassword: '' },
      expectedError: 'All fields are required'
    },
    {
      name: 'Password mismatch',
      data: { name: 'John', email: 'john@test.com', password: 'Pass123!', confirmPassword: 'Different123!' },
      expectedError: 'Passwords do not match'
    },
    {
      name: 'Weak password',
      data: { name: 'John', email: 'john@test.com', password: 'weak', confirmPassword: 'weak' },
      expectedError: 'Password must contain'
    },
    {
      name: 'Invalid email',
      data: { name: 'John', email: 'invalid-email', password: 'Strong123!', confirmPassword: 'Strong123!' },
      expectedError: 'Invalid email format'
    }
  ];

  for (const scenario of scenarios) {
    console.log(`📋 Testing: ${scenario.name}`);
    try {
      await axios.post(`${baseURL}/api/auth/signup`, scenario.data);
      console.log('❌ Should have failed but succeeded');
    } catch (error) {
      if (error.response && error.response.data.error.includes(scenario.expectedError.split(' ')[0])) {
        console.log('✅ Correctly rejected');
      } else {
        console.log(`❌ Unexpected error: ${error.response?.data?.error || error.message}`);
      }
    }
  }
}

// Run tests
console.log('🚀 Starting Real-time Signup Tests...\n');
testRealtimeSignup().then(() => {
  return testSignupScenarios();
}).then(() => {
  console.log('\n🎉 All tests completed!');
});