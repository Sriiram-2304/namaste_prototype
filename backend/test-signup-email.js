const axios = require('axios');

// Test signup and email sending
async function testSignupEmail() {
  const baseURL = 'http://localhost:5000';
  
  console.log('🧪 Testing Signup Email Process...\n');

  try {
    // Test signup with a real email (change this to your email)
    const testUser = {
      name: 'Test User',
      email: 'your-email@gmail.com', // CHANGE THIS TO YOUR ACTUAL EMAIL
      password: 'TestPass123!',
      confirmPassword: 'TestPass123!'
    };

    console.log('📝 Testing signup with:');
    console.log(`   Name: ${testUser.name}`);
    console.log(`   Email: ${testUser.email}`);
    console.log('');

    console.log('⏱️ Sending signup request...');
    const response = await axios.post(`${baseURL}/api/auth/signup`, testUser);

    console.log('✅ Signup request successful!');
    console.log(`   Success: ${response.data.success}`);
    console.log(`   Message: ${response.data.message}`);
    console.log(`   User ID: ${response.data.data.userId}`);
    console.log(`   Status: ${response.data.data.status}`);

    console.log('\n📧 Email should be sent to:', testUser.email);
    console.log('\n💡 Check your email inbox (and spam folder) for the verification email.');
    console.log('🔍 Also check the backend console for any email sending errors.');

  } catch (error) {
    console.error('❌ Signup test failed:', error.message);
    
    if (error.response) {
      console.log('\n📋 Error Details:');
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Error: ${error.response.data.error}`);
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure your backend server is running:');
      console.log('   cd backend && npm run dev');
    }
  }
}

console.log('🚨 IMPORTANT: Update the email address in this script to your real email before running!');
console.log('📝 Edit line 11 in this file to use your actual email address.\n');

testSignupEmail();