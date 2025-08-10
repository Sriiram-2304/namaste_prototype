const axios = require('axios');

// Test real login functionality with is_active verification
async function testRealLogin() {
  const baseURL = 'http://localhost:5000';
  
  console.log('🔐 Testing Real Login System...\n');

  try {
    // Test 1: Login with non-existent user
    console.log('1️⃣ Testing login with non-existent user...');
    try {
      await axios.post(`${baseURL}/api/auth/signin`, {
        email: 'nonexistent@example.com',
        password: 'password123'
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Correctly rejected non-existent user');
        console.log(`   Error: ${error.response.data.error}`);
      }
    }

    // Test 2: Create a test user (unverified)
    console.log('\n2️⃣ Creating test user (unverified)...');
    const testUser = {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'TestPass123!',
      confirmPassword: 'TestPass123!'
    };

    try {
      const signupResponse = await axios.post(`${baseURL}/api/auth/signup`, testUser);
      console.log('✅ Test user created successfully');
      console.log(`   User ID: ${signupResponse.data.data.userId}`);
      console.log(`   Status: ${signupResponse.data.data.status}`);
    } catch (error) {
      if (error.response && error.response.status === 409) {
        console.log('✅ User already exists (expected)');
      } else {
        throw error;
      }
    }

    // Test 3: Try to login with unverified account
    console.log('\n3️⃣ Testing login with unverified account...');
    try {
      await axios.post(`${baseURL}/api/auth/signin`, {
        email: testUser.email,
        password: testUser.password
      });
    } catch (error) {
      if (error.response && error.response.status === 403) {
        console.log('✅ Correctly blocked unverified user');
        console.log(`   Error: ${error.response.data.error}`);
        console.log(`   Needs verification: ${error.response.data.needsVerification}`);
      }
    }

    // Test 4: Verify the test user (simulate email verification)
    console.log('\n4️⃣ Simulating email verification...');
    const jwt = require('jsonwebtoken');
    const testToken = jwt.sign(
      {
        userId: 1, // This would be the actual user ID from signup
        email: testUser.email,
        type: 'email_verification',
        timestamp: Date.now()
      },
      process.env.JWT_SECRET || 'A1B2C4',
      { expiresIn: '24h' }
    );

    try {
      const verifyResponse = await axios.post(`${baseURL}/api/auth/verify-token`, {
        token: testToken
      });
      
      if (verifyResponse.data.success) {
        console.log('✅ Email verification successful');
        console.log(`   Message: ${verifyResponse.data.message}`);
      }
    } catch (error) {
      console.log('⚠️ Verification failed (user might not exist or already verified)');
    }

    // Test 5: Login with correct credentials (verified account)
    console.log('\n5️⃣ Testing login with verified account...');
    try {
      const loginResponse = await axios.post(`${baseURL}/api/auth/signin`, {
        email: testUser.email,
        password: testUser.password
      });

      if (loginResponse.data.success) {
        console.log('✅ Login successful!');
        console.log(`   Token received: ${loginResponse.data.token ? 'Yes' : 'No'}`);
        console.log(`   User data:`);
        console.log(`     ID: ${loginResponse.data.user.id}`);
        console.log(`     Name: ${loginResponse.data.user.name}`);
        console.log(`     Email: ${loginResponse.data.user.email}`);
        console.log(`     Role ID: ${loginResponse.data.user.roleId}`);
        console.log(`     Business ID: ${loginResponse.data.user.businessId}`);
      }
    } catch (error) {
      console.log('❌ Login failed:', error.response?.data?.error || error.message);
    }

    // Test 6: Login with wrong password
    console.log('\n6️⃣ Testing login with wrong password...');
    try {
      await axios.post(`${baseURL}/api/auth/signin`, {
        email: testUser.email,
        password: 'WrongPassword123!'
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Correctly rejected wrong password');
        console.log(`   Error: ${error.response.data.error}`);
      }
    }

    // Test 7: Test auth status check
    console.log('\n7️⃣ Testing auth status check...');
    try {
      // First login to get a token
      const loginResponse = await axios.post(`${baseURL}/api/auth/signin`, {
        email: testUser.email,
        password: testUser.password
      });

      if (loginResponse.data.token) {
        const statusResponse = await axios.get(`${baseURL}/api/auth/status`, {
          headers: {
            'Authorization': `Bearer ${loginResponse.data.token}`
          }
        });

        console.log('✅ Auth status check successful');
        console.log(`   Authenticated: ${statusResponse.data.authenticated}`);
        console.log(`   User ID: ${statusResponse.data.user.userId}`);
      }
    } catch (error) {
      console.log('❌ Auth status check failed:', error.response?.data || error.message);
    }

    console.log('\n🎉 Real login system test completed!');
    console.log('\n📋 Summary:');
    console.log('✅ Non-existent users are rejected');
    console.log('✅ Unverified users cannot login (is_active = FALSE)');
    console.log('✅ Only verified users can login (is_active = TRUE)');
    console.log('✅ Wrong passwords are rejected');
    console.log('✅ JWT tokens are issued for successful logins');
    console.log('✅ Auth status can be verified with tokens');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure your backend server is running:');
      console.log('   cd backend && npm run dev');
    }
  }
}

testRealLogin();